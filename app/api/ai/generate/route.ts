
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      topic = "",
      companyName = "Our Company",
      industry = "Business",
      platform = "instagram",
      tone = "engaging",
    } = body;

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      return NextResponse.json(
      { error: "Gemini is not configured. Add GEMINI_API_KEY to the environment." },
      { status: 503 }
      );
    }

    const promptText = `You are an elite social media copywriter and growth marketer.

Write a high-converting, engaging social media post for "${companyName}" operating in the "${industry}" industry.

Topic/Goal: ${topic || "Promote our latest services, products, and customer value"
      }

Target Platform: ${platform}
Tone: ${tone}

Return only valid JSON in this exact structure:

{
  "caption": "Complete primary caption for the selected platform",
  "hashtags": "Complete hashtag line",
  "customCaptions": {
    "instagram": "Complete Instagram caption",
    "facebook": "Complete Facebook caption",
    "whatsapp": "Complete WhatsApp broadcast",
    "linkedin": "Complete LinkedIn caption",
    "tiktok": "Complete TikTok caption"
  }
}`;

    const modelNames = [
      "gemini-flash-lite-latest",
      "gemini-flash-latest",
      "gemini-3.8-flash",
      "gemini-3.5-flash",
    ];

    let geminiRes: Response | null = null;
    let lastProviderMessage = "Gemini is currently unavailable.";

    for (const modelName of modelNames) {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 15_000);

      try {
        const response = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-goog-api-key": apiKey,
            },
            signal: controller.signal,
            body: JSON.stringify({
              contents: [{ parts: [{ text: promptText }] }],
              generationConfig: {
                responseMimeType: "application/json",
                temperature: 0.8,
              },
            }),
          }
        );

        if (response.ok) {
          geminiRes = response;
          break;
        }

        const errorData = await response.json().catch(() => null);
        lastProviderMessage =
          errorData?.error?.message ||
          `Gemini request failed with status ${response.status}`;
        console.warn(`Gemini model ${modelName} failed:`, lastProviderMessage);
      } catch (error) {
        lastProviderMessage =
          error instanceof Error ? error.message : "Gemini request timed out.";
        console.warn(`Gemini model ${modelName} failed:`, lastProviderMessage);
      } finally {
        clearTimeout(timeout);
      }
    }

    if (!geminiRes) {
      return NextResponse.json(
      { error: lastProviderMessage },
      { status: 502 }
      );
    }

    const geminiData = await geminiRes.json();
    const rawText =
      geminiData?.candidates?.[0]?.content?.parts
      ?.map((part: { text?: string }) => part.text || "")
      .join("") || "";

    if (!rawText) {
      return NextResponse.json(
      { error: "Gemini returned an empty response. Please try again." },
      { status: 502 }
      );
    }

    let parsed: {
      caption?: string;
      hashtags?: string;
      customCaptions?: Record<string, string>;
    };
    try {
      parsed = JSON.parse(
      rawText.replace(/^```(?:json)?/i, "").replace(/```$/, "").trim()
      );
    } catch {
      return NextResponse.json(
      { error: "Gemini returned malformed content. Please try again." },
      { status: 502 }
      );
    }

    if (!parsed.caption?.trim() || !parsed.hashtags?.trim()) {
      return NextResponse.json(
      { error: "Gemini did not return a complete caption and hashtags." },
      { status: 502 }
      );
    }

    return NextResponse.json({
      ...parsed,
      source: "Gemini",
    });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Internal server error";

    return NextResponse.json(
      { error: message },
      { status: 500 }
    );
  }
}
