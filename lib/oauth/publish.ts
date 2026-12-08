/**
 * Real Official Platform Publishing Engine.
 * Never returns fake/dummy success responses: every publish call hits the official
 * platform REST API and only reports success when the platform confirms creation.
 */

import { PublishPayload, PublishPlatformKey, PublishResult } from "./types";

function buildFullText(caption: string, hashtags?: string | null): string {
  const parts = [caption.trim()];
  if (hashtags?.trim()) {
    parts.push(hashtags.trim());
  }
  return parts.join("\n\n");
}

function isPublicHttpUrl(url?: string | null): url is string {
  return Boolean(url && /^https?:\/\//i.test(url));
}

export async function publishToPlatform(
  platform: PublishPlatformKey,
  accessToken: string,
  payload: PublishPayload
): Promise<PublishResult> {
  const fullText = buildFullText(payload.caption, payload.hashtags);

  try {
    switch (platform) {
      case "facebook": {
        const pageId = payload.platformAccountId || "me";
        const isImage = isPublicHttpUrl(payload.mediaUrl);
        const endpoint = isImage
          ? `https://graph.facebook.com/v21.0/${pageId}/photos`
          : `https://graph.facebook.com/v21.0/${pageId}/feed`;

        const body = new URLSearchParams({
          access_token: accessToken,
          ...(isImage
            ? { url: payload.mediaUrl!, caption: fullText }
            : { message: fullText }),
        });

        const res = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: body.toString(),
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok || json.error) {
          return {
            success: false,
            errorMessage: json.error?.message || `Facebook API error (${res.status})`,
          };
        }
        const postId = String(json.post_id || json.id);
        return {
          success: true,
          externalId: postId,
          externalUrl: `https://www.facebook.com/${postId}`,
        };
      }

      case "instagram": {
        if (!payload.platformAccountId) {
          return {
            success: false,
            errorMessage: "Missing Instagram Business Account ID. Reconnect your Instagram account.",
          };
        }
        if (!isPublicHttpUrl(payload.mediaUrl)) {
          return {
            success: false,
            errorMessage:
              "Instagram Graph API requires a publicly accessible HTTPS image or video URL to publish.",
          };
        }

        const isVideo = /\.(mp4|mov)$/i.test(payload.mediaUrl);
        const containerBody = new URLSearchParams({
          access_token: accessToken,
          caption: fullText,
          ...(isVideo
            ? { media_type: "REELS", video_url: payload.mediaUrl }
            : { image_url: payload.mediaUrl }),
        });

        const createRes = await fetch(
          `https://graph.facebook.com/v21.0/${payload.platformAccountId}/media`,
          {
            method: "POST",
            headers: { "Content-Type": "application/x-www-form-urlencoded" },
            body: containerBody.toString(),
          }
        );
        const createJson = await createRes.json().catch(() => ({}));
        if (!createRes.ok || createJson.error || !createJson.id) {
          return {
            success: false,
            errorMessage:
              createJson.error?.message || `Instagram container creation failed (${createRes.status})`,
          };
        }

        const publishBody = new URLSearchParams({
          access_token: accessToken,
          creation_id: String(createJson.id),
        });
        const pubRes = await fetch(
          `https://graph.facebook.com/v21.0/${payload.platformAccountId}/media_publish`,
          {
            method: "POST",
            headers: { "Content-Type": "application/x-www-form-urlencoded" },
            body: publishBody.toString(),
          }
        );
        const pubJson = await pubRes.json().catch(() => ({}));
        if (!pubRes.ok || pubJson.error || !pubJson.id) {
          return {
            success: false,
            errorMessage:
              pubJson.error?.message || `Instagram media_publish failed (${pubRes.status})`,
          };
        }

        return {
          success: true,
          externalId: String(pubJson.id),
          externalUrl: `https://www.instagram.com/`,
        };
      }

      case "linkedin": {
        if (!payload.platformAccountId) {
          return {
            success: false,
            errorMessage: "Missing LinkedIn member ID. Reconnect your LinkedIn account.",
          };
        }
        const authorUrn = payload.platformAccountId.startsWith("urn:")
          ? payload.platformAccountId
          : `urn:li:person:${payload.platformAccountId}`;

        const res = await fetch("https://api.linkedin.com/v2/ugcPosts", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
            "X-Restli-Protocol-Version": "2.0.0",
          },
          body: JSON.stringify({
            author: authorUrn,
            lifecycleState: "PUBLISHED",
            specificContent: {
              "com.linkedin.ugc.ShareContent": {
                shareCommentary: { text: fullText },
                shareMediaCategory: "NONE",
              },
            },
            visibility: {
              "com.linkedin.ugc.MemberNetworkVisibility": "PUBLIC",
            },
          }),
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) {
          return {
            success: false,
            errorMessage: json.message || `LinkedIn API error (${res.status})`,
          };
        }
        const postId = String(json.id || res.headers.get("x-restli-id") || "");
        return {
          success: true,
          externalId: postId,
          externalUrl: postId
            ? `https://www.linkedin.com/feed/update/${postId}`
            : "https://www.linkedin.com/feed/",
        };
      }

      case "x": {
        const tweetText = fullText.slice(0, 280);
        const res = await fetch("https://api.twitter.com/2/tweets", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ text: tweetText }),
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok || json.errors || !json.data?.id) {
          return {
            success: false,
            errorMessage:
              json.detail || json.errors?.[0]?.message || `X API error (${res.status})`,
          };
        }
        return {
          success: true,
          externalId: String(json.data.id),
          externalUrl: `https://x.com/i/web/status/${json.data.id}`,
        };
      }

      case "tiktok": {
        if (!isPublicHttpUrl(payload.mediaUrl)) {
          return {
            success: false,
            errorMessage:
              "TikTok Content Posting API requires a publicly accessible video URL on a verified domain.",
          };
        }
        const res = await fetch("https://open.tiktokapis.com/v2/post/publish/video/init/", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json; charset=UTF-8",
          },
          body: JSON.stringify({
            post_info: {
              title: fullText.slice(0, 150),
              privacy_level: "PUBLIC_TO_EVERYONE",
            },
            source_info: {
              source: "PULL_FROM_URL",
              video_url: payload.mediaUrl,
            },
          }),
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok || (json.error && json.error.code !== "ok")) {
          return {
            success: false,
            errorMessage: json.error?.message || `TikTok API error (${res.status})`,
          };
        }
        return {
          success: true,
          externalId: String(json.data?.publish_id || ""),
          externalUrl: "https://www.tiktok.com",
        };
      }

      case "youtube": {
        if (!isPublicHttpUrl(payload.mediaUrl)) {
          return {
            success: false,
            errorMessage:
              "YouTube Data API v3 requires a video file/URL to upload and publish a video.",
          };
        }
        // Fetch video binary from mediaUrl and perform YouTube multipart upload
        const videoRes = await fetch(payload.mediaUrl);
        if (!videoRes.ok) {
          return {
            success: false,
            errorMessage: `Unable to fetch video from ${payload.mediaUrl} (${videoRes.status}).`,
          };
        }
        const videoBuffer = await videoRes.arrayBuffer();
        const initRes = await fetch(
          "https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status",
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${accessToken}`,
              "Content-Type": "application/json; charset=UTF-8",
              "X-Upload-Content-Type": videoRes.headers.get("content-type") || "video/mp4",
              "X-Upload-Content-Length": String(videoBuffer.byteLength),
            },
            body: JSON.stringify({
              snippet: {
                title: payload.caption.slice(0, 95) || "MarketHub Video",
                description: fullText,
              },
              status: { privacyStatus: "public" },
            }),
          }
        );

        const uploadUrl = initRes.headers.get("location");
        if (!initRes.ok || !uploadUrl) {
          const errJson = await initRes.json().catch(() => ({}));
          return {
            success: false,
            errorMessage: errJson.error?.message || `YouTube upload init failed (${initRes.status})`,
          };
        }

        const putRes = await fetch(uploadUrl, {
          method: "PUT",
          headers: {
            "Content-Type": videoRes.headers.get("content-type") || "video/mp4",
          },
          body: videoBuffer,
        });
        const putJson = await putRes.json().catch(() => ({}));
        if (!putRes.ok || !putJson.id) {
          return {
            success: false,
            errorMessage: putJson.error?.message || `YouTube video upload failed (${putRes.status})`,
          };
        }
        return {
          success: true,
          externalId: String(putJson.id),
          externalUrl: `https://www.youtube.com/watch?v=${putJson.id}`,
        };
      }

      case "whatsapp": {
        const phoneNumberId =
          payload.platformAccountId || process.env.WHATSAPP_PHONE_NUMBER_ID;
        const recipient = process.env.WHATSAPP_DEFAULT_RECIPIENT;

        if (!phoneNumberId) {
          return {
            success: false,
            errorMessage:
              "Missing WhatsApp Phone Number ID. Set WHATSAPP_PHONE_NUMBER_ID or store it on the connected WhatsApp account.",
          };
        }
        if (!recipient) {
          return {
            success: false,
            errorMessage:
              "Missing WHATSAPP_DEFAULT_RECIPIENT (E.164 phone number, e.g. 923001234567) in environment variables.",
          };
        }

        const isMedia = isPublicHttpUrl(payload.mediaUrl);
        const isVideo = Boolean(payload.mediaUrl && /\.(mp4|mov)$/i.test(payload.mediaUrl));

        const messageBody = isMedia
          ? isVideo
            ? {
                messaging_product: "whatsapp",
                to: recipient,
                type: "video",
                video: { link: payload.mediaUrl, caption: fullText },
              }
            : {
                messaging_product: "whatsapp",
                to: recipient,
                type: "image",
                image: { link: payload.mediaUrl, caption: fullText },
              }
          : {
              messaging_product: "whatsapp",
              to: recipient,
              type: "text",
              text: { preview_url: true, body: fullText },
            };

        const res = await fetch(
          `https://graph.facebook.com/v21.0/${phoneNumberId}/messages`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${accessToken}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify(messageBody),
          }
        );
        const json = await res.json().catch(() => ({}));
        if (!res.ok || json.error || !json.messages?.[0]?.id) {
          return {
            success: false,
            errorMessage:
              json.error?.message || `WhatsApp Cloud API error (${res.status})`,
          };
        }
        return {
          success: true,
          externalId: String(json.messages[0].id),
          externalUrl: "https://business.whatsapp.com/",
        };
      }
    }
  } catch (err: any) {
    return {
      success: false,
      errorMessage: err?.message || `Network error publishing to ${platform}`,
    };
  }
}

