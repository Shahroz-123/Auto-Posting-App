"use client";

import { useEffect, useRef, useState } from "react";

import {
  ImagePlus,
  CalendarDays,
  Send,
  Save,
  Sparkles,
  Camera,
  Globe,
  BriefcaseBusiness,
  Video,
  MessageCircle,
  X,
  Clock3,
  MonitorPlay,
  Wand2,
  Loader2,
} from "lucide-react";
import BackButton from "@/components/BackButton";
import ConnectSocialModal, { SocialAccountItem } from "@/components/ConnectSocialModal";
import AIGeneratorModal from "@/components/AIGeneratorModal";

import {
  socialPlatforms,
  SocialPlatform,
} from "@/lib/data";

type PublishMode = "now" | "schedule" | "draft";

type PlatformCaptions = Partial<
  Record<SocialPlatform, string>
>;

export default function CreatePostForm() {

  const [companyId, setCompanyId] = useState("1");
  const [companiesList, setCompaniesList] = useState<{ id: number; name: string; industry: string; initials?: string | null }[]>([]);
  const [socialAccounts, setSocialAccounts] = useState<SocialAccountItem[]>([]);
  const [isConnectModalOpen, setIsConnectModalOpen] = useState(false);
  const [isAIModalOpen, setIsAIModalOpen] = useState(false);
  const [quickPrompt, setQuickPrompt] = useState("");
  const [generatingQuick, setGeneratingQuick] = useState(false);
  const livePreviewRef = useRef<HTMLElement>(null);
  const [aiGenerated, setAiGenerated] = useState(false);
  const [aiSource, setAiSource] = useState("");
  const [aiDraft, setAiDraft] = useState<{
    caption: string;
    hashtags: string;
  } | null>(null);

  const handleQuickGenerate = async () => {
    try {
      setGeneratingQuick(true);
      setMessage("");
      const res = await fetch("/api/ai/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic: quickPrompt || "Announcing special offerings and client solutions",
          companyName: selectedCompany?.name || "Our Company",
          industry: selectedCompany?.industry || "Business",
          platform: activePlatform,
          tone: "engaging",
        }),
      });

      if (res.ok) {
        const data = await res.json();
        if (!data?.caption?.trim() || !data?.hashtags?.trim()) {
          throw new Error("Gemini returned an incomplete draft.");
        }
        setCaption(data.caption);
        setHashtags(data.hashtags);
        if (data.customCaptions) {
          setCustomCaptions(data.customCaptions as any);
        }
        setAiGenerated(true);
        setAiSource(data.source || "AI");
        setAiDraft({
          caption: data.caption,
          hashtags: data.hashtags,
        });
        setPublishMode("draft");
        setMessage("✨ AI draft generated. Review it in the Live Preview, then choose Publish, Schedule, or Save Draft.");
        requestAnimationFrame(() => {
          livePreviewRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
        });
      } else {
        const data = await res.json().catch(() => null);
        setMessage(data?.error || "AI generation failed. Please try again.");
      }
    } catch (err: any) {
      setMessage(`Generation error: ${err.message}`);
    } finally {
      setGeneratingQuick(false);
    }
  };

  const loadSocialAccounts = () => {
    fetch("/api/social-accounts")
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) {
          setSocialAccounts(data);
        } else if (Array.isArray(data?.accounts)) {
          setSocialAccounts(data.accounts);
        }
      })
      .catch((err) => console.error("Failed to load social accounts:", err));
  };

  useEffect(() => {
    loadSocialAccounts();
  }, [companyId]);

  useEffect(() => {
    fetch("/api/companies")
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) {
          setCompaniesList(data);
          setCompanyId(data[0].id.toString());
        }
      })
      .catch((err) => console.error("Failed to load companies in form:", err));
  }, []);

  const [selectedPlatforms, setSelectedPlatforms] =
    useState<SocialPlatform[]>(["instagram", "facebook"]);

  const [caption, setCaption] = useState("");

  const [hashtags, setHashtags] = useState(
    "#Marketing #Business"
  );

  const [media, setMedia] = useState<File | null>(null);
  const [selectedLibraryMedia, setSelectedLibraryMedia] = useState<{
    id: number;
    fileName: string;
    fileUrl: string;
    fileType: string;
  } | null>(null);
  const [isLibraryModalOpen, setIsLibraryModalOpen] = useState(false);
  const [libraryAssets, setLibraryAssets] = useState<
    { id: number; fileName: string; fileUrl: string; fileType: string; companyId: number }[]
  >([]);
  const [loadingLibrary, setLoadingLibrary] = useState(false);

  const [previewUrl, setPreviewUrl] = useState("");

  const [publishMode, setPublishMode] =
    useState<PublishMode>("draft");

  const [scheduledDate, setScheduledDate] = useState("");

  const [scheduledTime, setScheduledTime] = useState("10:00");

  const [minDate, setMinDate] = useState("");

  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setMinDate(new Date().toLocaleDateString("en-CA"));
  }, []);

  const applySchedulePreset = (preset: "1h" | "today6pm" | "tomorrow10am" | "nextMon9am") => {
    const now = new Date();
    const target = new Date(now);
    if (preset === "1h") {
      target.setHours(now.getHours() + 1, Math.ceil(now.getMinutes() / 5) * 5, 0, 0);
    } else if (preset === "today6pm") {
      target.setHours(18, 0, 0, 0);
      if (target.getTime() <= now.getTime()) {
        target.setDate(target.getDate() + 1);
      }
    } else if (preset === "tomorrow10am") {
      target.setDate(now.getDate() + 1);
      target.setHours(10, 0, 0, 0);
    } else if (preset === "nextMon9am") {
      const daysUntilMon = (8 - now.getDay()) % 7 || 7;
      target.setDate(now.getDate() + daysUntilMon);
      target.setHours(9, 0, 0, 0);
    }
    setPublishMode("schedule");
    setScheduledDate(target.toLocaleDateString("en-CA"));
    setScheduledTime(
      `${String(target.getHours()).padStart(2, "0")}:${String(target.getMinutes()).padStart(2, "0")}`
    );
  };

  const [activePlatform, setActivePlatform] =
    useState<SocialPlatform>("instagram");

  const [customCaptions, setCustomCaptions] =
    useState<PlatformCaptions>({});

  const [message, setMessage] = useState("");

    function togglePlatform(platform: SocialPlatform) {

    setSelectedPlatforms((previous) => {

      if (previous.includes(platform)) {

        return previous.filter(
          (item) => item !== platform
        );

      }

      return [...previous, platform];

    });

  }

  function updateCustomCaption(
    platform: SocialPlatform,
    value: string
  ) {

    setCustomCaptions((previous) => ({
      ...previous,
      [platform]: value,
    }));
    setAiGenerated(false);
    setAiDraft(null);

  }

    useEffect(() => {

    if (media) {
      const url = URL.createObjectURL(media);
      setPreviewUrl(url);
      return () => {
        URL.revokeObjectURL(url);
      };
    }

    if (selectedLibraryMedia) {
      setPreviewUrl(selectedLibraryMedia.fileUrl);
      return;
    }

    setPreviewUrl("");

  }, [media, selectedLibraryMedia]);

  async function openLibraryModal() {
    setIsLibraryModalOpen(true);
    try {
      setLoadingLibrary(true);
      const res = await fetch("/api/media");
      if (res.ok) {
        const data = await res.json();
        setLibraryAssets(Array.isArray(data) ? data : []);
      }
    } catch (err) {
      console.error("Failed to load media library:", err);
    } finally {
      setLoadingLibrary(false);
    }
  }


  function handleMediaUpload(
    event: React.ChangeEvent<HTMLInputElement>
  ) {

    const file = event.target.files?.[0];

    if (!file) return;

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
      "video/mp4",
      "video/quicktime",
    ];

    if (!allowedTypes.includes(file.type)) {
      setMessage("Please upload a supported image or video.");
      event.target.value = "";
      return;
    }

    if (file.size > 50 * 1024 * 1024) {
      setMessage("Maximum upload size is 50 MB.");
      event.target.value = "";
      return;
    }

    setMessage("");
    setSelectedLibraryMedia(null);
    setMedia(file);

  }

    async function handleSubmit(mode: PublishMode) {

    if (!caption.trim()) {
      setMessage("Please enter a caption.");
      return;
    }

    if (selectedPlatforms.length === 0) {
      setMessage("Please select at least one platform.");
      return;
    }

    if (
      mode === "schedule" &&
      (!scheduledDate || !scheduledTime)
    ) {
      setMessage("Please select a date and time.");
      return;
    }

    if (mode === "schedule") {

      const scheduledAt = new Date(
        `${scheduledDate}T${scheduledTime}:00`
      );

      if (
        Number.isNaN(scheduledAt.getTime()) ||
        scheduledAt.getTime() <= Date.now()
      ) {
        setMessage("Please select a future publishing time.");
        return;
      }

    }

    const postPayload = {

      companyId: Number(companyId),

      caption,

      hashtags,

      mediaName: media?.name ?? null,

      platforms: selectedPlatforms.map((platform) => ({

        platform,

        caption:
          customCaptions[platform]?.trim() || caption,

      })),

      status: mode === "now"
        ? "publishing"
        : mode === "schedule"
          ? "scheduled"
          : "draft",

      scheduledAt:
        mode === "schedule"
          ? new Date(
              `${scheduledDate}T${scheduledTime}:00`
            ).toISOString()
          : null,

    };

    try {
      setSubmitting(true);
      let finalMediaUrl: string | null = selectedLibraryMedia?.fileUrl || null;
      if (media) {
        const formData = new FormData();
        formData.append("file", media);
        formData.append("companyId", companyId);
        const uploadRes = await fetch("/api/upload", {
          method: "POST",
          body: formData,
        });
        if (!uploadRes.ok) {
          const uploadErr = await uploadRes.json().catch(() => ({}));
          throw new Error(uploadErr.error || "Failed to upload media file.");
        }
        const uploadJson = await uploadRes.json();
        finalMediaUrl = uploadJson.url;
      }

      const res = await fetch("/api/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companyId: Number(companyId),
          caption,
          hashtags,
          platforms: selectedPlatforms,
          status: mode === "now" ? "publishing" : mode === "schedule" ? "scheduled" : "draft",
          scheduledAt: mode === "schedule" ? new Date(`${scheduledDate}T${scheduledTime}:00`).toISOString() : null,
          mediaUrl: finalMediaUrl,
        }),
      });

      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.error || "Failed to save post in database.");
      }

      const createdPost = await res.json();

      let publishNotice = "";
      if (mode === "now" && createdPost?.id) {
        const pubRes = await fetch("/api/posts/publish", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ postId: createdPost.id }),
        });
        const pubJson = await pubRes.json().catch(() => ({}));
        if (!pubRes.ok || !pubJson.success) {
          throw new Error(
            pubJson.message ||
              pubJson.error ||
              "Post saved, but publishing to connected social accounts failed."
          );
        }
        publishNotice = pubJson.message;
      }

      setMessage(
        mode === "now"
          ? `✅ ${publishNotice || "Post published to connected channels!"}`
          : mode === "schedule"
            ? "✅ Post generated & scheduled in Neon DB!"
            : "✅ Post generated & saved as Draft in Neon DB!"
      );
    } catch (err: any) {
      console.error(err);
      setMessage(`Database save notice: ${err.message}`);
    } finally {
      setSubmitting(false);
    }

  }

    const selectedCompany = companiesList.find(
    (company) => company.id === Number(companyId)
  );

  const currentCaption =
    customCaptions[activePlatform]?.trim() || caption;

  const platformIcons = {
    instagram: Camera,
    facebook: Globe,
    linkedin: BriefcaseBusiness,
    tiktok: MonitorPlay,
    whatsapp: MessageCircle,
  };

  const activePlatformName = socialPlatforms.find(
    (platform) => platform.id === activePlatform
  )?.name;

  return (

    <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6">

      {/* Back Button */}
      <BackButton href="/" label="Back to Dashboard" />

      {/* Page Heading */}

      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
          Create & Publish
        </h1>

        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          Create content once and manage publishing
          across multiple social media platforms.
        </p>
      </div>


      {/* Main Layout */}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">

        {/* LEFT: CONTENT EDITOR */}

        <div className="space-y-6 xl:col-span-2">

          {/* Quick AI Post Generator by Description */}
          <section className="rounded-2xl border-2 border-purple-200 bg-gradient-to-br from-purple-50/80 via-white to-green-50/50 p-6 shadow-sm dark:border-purple-800/60 dark:from-purple-950/40 dark:via-gray-900 dark:to-green-950/30">
            <div className="flex items-center gap-2.5 mb-2">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-purple-600 text-white shadow-xs">
                <Sparkles size={18} />
              </div>
              <div>
                <h2 className="text-base font-bold text-gray-900 dark:text-white">
                  Generate Complete Post from Description
                </h2>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Type your post idea below. AI will instantly generate caption, trending hashtags, and social channel variations.
                </p>
              </div>
            </div>

            <div className="mt-4 space-y-3">
              <textarea
                value={quickPrompt}
                onChange={(e) => setQuickPrompt(e.target.value)}
                placeholder="e.g. Announce a limited-time 25% discount on all services for next weekend with free booking consultation."
                rows={2}
                className="w-full rounded-xl border border-gray-300 bg-white p-3 text-sm text-gray-900 outline-none focus:border-purple-600 focus:ring-1 focus:ring-purple-600 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
              />

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <p className="text-xs text-gray-600 dark:text-gray-400">
                  Active Client: <strong className="text-purple-900 dark:text-purple-300">{selectedCompany?.name || "Selected Company"}</strong> ({selectedCompany?.industry})
                </p>

                <button
                  type="button"
                  onClick={handleQuickGenerate}
                  disabled={generatingQuick}
                  className="flex items-center gap-2 rounded-xl bg-purple-600 px-5 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-purple-700 transition disabled:opacity-50"
                >
                  {generatingQuick ? (
                    <Loader2 size={15} className="animate-spin" />
                  ) : (
                    <Wand2 size={15} />
                  )}
                  <span>{generatingQuick ? "Crafting Post..." : "✨ Generate Post with AI"}</span>
                </button>
              </div>
            </div>
          </section>

          {aiDraft && (
            <section className="rounded-xl border border-purple-200 bg-purple-50/40 p-5 dark:border-purple-900/60 dark:bg-purple-950/20">
              <div className="mb-4 flex items-center justify-between gap-3">
                <div>
                  <h2 className="flex items-center gap-2 font-semibold text-purple-900 dark:text-purple-200">
                    <Sparkles size={17} />
                    Gemini Generated Draft
                  </h2>
                  <p className="mt-1 text-xs text-purple-700/80 dark:text-purple-300/80">
                    This is the exact AI-generated content, ready for review before posting.
                  </p>
                </div>
                <span className="rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-purple-700 shadow-sm dark:bg-gray-900 dark:text-purple-300">
                  {aiSource}
                </span>
              </div>

              <div className="space-y-3">
                <div className="rounded-xl border border-purple-100 bg-white p-4 dark:border-purple-900/50 dark:bg-gray-900">
                  <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-purple-700 dark:text-purple-300">
                    Caption
                  </p>
                  <p className="whitespace-pre-wrap text-sm leading-6 text-gray-900 dark:text-gray-100">
                    {aiDraft.caption}
                  </p>
                </div>

                <div className="rounded-xl border border-purple-100 bg-white p-3 dark:border-purple-900/50 dark:bg-gray-900">
                  <p className="mb-1 text-[11px] font-bold uppercase tracking-wide text-green-700 dark:text-green-400">
                    Hashtags
                  </p>
                  <p className="whitespace-pre-wrap text-sm text-green-700 dark:text-green-400">
                    {aiDraft.hashtags}
                  </p>
                </div>
              </div>
            </section>
          )}

          {/* Company Selection */}

          <section className="rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">

            <h2 className="mb-4 font-semibold text-gray-900 dark:text-white">
              1. Select Company
            </h2>

            <select
              value={companyId}
              onChange={(e) => setCompanyId(e.target.value)}
              className="w-full rounded-lg border border-gray-200 bg-white p-3 text-gray-900 outline-none focus:ring-2 focus:ring-green-500 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
            >

              {companiesList.map((company) => (

                <option
                  key={company.id}
                  value={company.id}
                >
                  {company.name} - {company.industry}
                </option>

              ))}

            </select>

            <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
              Selected workspace: {selectedCompany?.name}
            </p>

          </section>


          {/* Platform Selection */}

          <section className="rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">

            <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
              <h2 className="font-semibold text-gray-900 dark:text-white">
                2. Select Platforms
              </h2>

              <button
                type="button"
                onClick={() => setIsConnectModalOpen(true)}
                className="text-xs font-semibold text-green-700 hover:text-green-800 flex items-center gap-1.5 rounded-lg bg-green-50 px-2.5 py-1 border border-green-200 dark:bg-green-950/60 dark:text-green-300 dark:border-green-800"
              >
                <span>⚡ Connect / Manage Accounts</span>
              </button>
            </div>

            <p className="mb-4 text-xs text-gray-500 dark:text-gray-400">
              Accounts configured for <span className="font-medium text-gray-800 dark:text-gray-200">{selectedCompany?.name || "Selected Company"}</span>.
            </p>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">

              {socialPlatforms.map((platform) => {

                const Icon =
                  platformIcons[platform.id];

                const isSelected =
                  selectedPlatforms.includes(platform.id);

                const connectedAcc = socialAccounts.find(
                  (a) => a.platform.toLowerCase() === platform.id.toLowerCase() && a.connected
                );

                return (

                  <button
                    type="button"
                    key={platform.id}
                    onClick={() =>
                      togglePlatform(platform.id)
                    }
                    className={`rounded-xl border p-4 text-left transition ${
                      isSelected
                        ? "border-green-600 bg-green-50/70 dark:bg-green-950/40 dark:border-green-500"
                        : "border-gray-200 hover:bg-gray-50 dark:border-gray-800 dark:hover:bg-gray-800/70"
                    }`}
                  >

                    <div className="flex items-center justify-between text-gray-800 dark:text-gray-200">

                      <Icon size={23} />

                      <input
                        type="checkbox"
                        checked={isSelected}
                        readOnly
                        className="accent-green-600"
                      />

                    </div>

                    <p className="mt-3 text-sm font-semibold text-gray-900 dark:text-white">
                      {platform.name}
                    </p>

                    <div className="mt-1">
                      {connectedAcc ? (
                        <span className="inline-block rounded-md bg-green-100/80 px-1.5 py-0.5 text-[10px] font-semibold text-green-800 truncate max-w-full dark:bg-green-950 dark:text-green-300">
                          ✓ {connectedAcc.accountName}
                        </span>
                      ) : (
                        <span className="inline-block rounded-md bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
                          Not connected
                        </span>
                      )}
                    </div>

                  </button>

                );

              })}

            </div>

            <p className="mt-3 text-xs text-gray-500 dark:text-gray-400">
              {selectedPlatforms.length} platforms selected
            </p>

          </section>


          {/* Caption Editor */}

          <section className="rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">

            <div className="mb-4 flex items-center justify-between">

              <div>
                <h2 className="font-semibold text-gray-900 dark:text-white">
                  3. Write Your Content
                </h2>

                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  Create your main caption.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setIsAIModalOpen(true)}
                className="flex items-center gap-2 rounded-lg bg-purple-50 px-3 py-2 text-sm font-semibold text-purple-700 hover:bg-purple-100 transition border border-purple-200 dark:bg-purple-950/50 dark:text-purple-300 dark:border-purple-800 dark:hover:bg-purple-950"
              >
                <Sparkles size={16} />
                <span>AI Generate</span>
              </button>

            </div>

            <textarea
              value={caption}
              onChange={(e) => {
                setCaption(e.target.value);
                setAiGenerated(false);
                setAiDraft(null);
              }}
              placeholder="Write something interesting about your company or product..."
              rows={7}
              maxLength={5000}
              className="w-full resize-y rounded-lg border border-gray-200 bg-white p-4 text-sm text-gray-900 outline-none focus:ring-2 focus:ring-green-500 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
            />

            <div className="mt-2 flex justify-between text-xs text-gray-500 dark:text-gray-400">

              <span>
                Main caption
              </span>

              <span>
                {caption.length}/5000
              </span>

            </div>


            {/* Hashtags */}

            <div className="mt-5">

              <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                Hashtags
              </label>

              <input
                value={hashtags}
                onChange={(e) => {
                  setHashtags(e.target.value);
                  setAiGenerated(false);
                  setAiDraft(null);
                }}
                placeholder="#Marketing #Business"
                className="w-full rounded-lg border border-gray-200 bg-white p-3 text-sm text-gray-900 outline-none focus:ring-2 focus:ring-green-500 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
              />

            </div>

          </section>


          {/* Platform-specific captions */}

          <section className="rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">

            <h2 className="font-semibold text-gray-900 dark:text-white">
              4. Customize For Each Platform
            </h2>

            <p className="mb-4 mt-1 text-sm text-gray-500 dark:text-gray-400">
              Optionally write different captions for each platform.
              Empty custom captions use your main caption.
            </p>

            <div className="flex flex-wrap gap-2">

              {selectedPlatforms.map((platform) => {

                const Icon = platformIcons[platform];

                return (

                  <button
                    type="button"
                    key={platform}
                    onClick={() => setActivePlatform(platform)}
                    className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm capitalize ${
                      activePlatform === platform
                        ? "border-green-600 bg-green-50 text-green-800 dark:bg-green-950/60 dark:text-green-300"
                        : "border-gray-200 text-gray-700 dark:border-gray-700 dark:text-gray-300"
                    }`}
                  >

                    <Icon size={16} />

                    {platform}

                  </button>

                );

              })}

            </div>

            {selectedPlatforms.includes(activePlatform) && (

              <div className="mt-4">

                <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                  {activePlatformName} Caption
                </label>

                <textarea
                  rows={4}
                  value={customCaptions[activePlatform] ?? ""}
                  onChange={(e) =>
                    updateCustomCaption(
                      activePlatform,
                      e.target.value
                    )
                  }
                  placeholder={`Custom caption for ${activePlatformName}. Leave empty to use the main caption.`}
                  className="w-full rounded-lg border border-gray-200 bg-white p-3 text-sm text-gray-900 outline-none focus:ring-2 focus:ring-green-500 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
                />

              </div>

            )}

          </section>


          {/* Media Upload */}

          <section className="rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">

            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-semibold text-gray-900 dark:text-white">
                5. Upload Media
              </h2>

              <button
                type="button"
                onClick={openLibraryModal}
                className="flex items-center gap-1.5 rounded-lg border border-green-200 bg-green-50 px-3 py-1.5 text-xs font-semibold text-green-700 hover:bg-green-100 transition dark:border-green-800 dark:bg-green-950/50 dark:text-green-300 dark:hover:bg-green-900/50"
              >
                <ImagePlus size={14} />
                <span>Choose from Media Library</span>
              </button>
            </div>

            <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-gray-300 p-8 transition hover:border-green-600 hover:bg-green-50 dark:border-gray-700 dark:hover:border-green-500 dark:hover:bg-green-950/30">

              <ImagePlus
                size={35}
                className="text-green-700 dark:text-green-400"
              />

              <p className="mt-3 text-sm font-medium text-gray-800 dark:text-gray-200">
                Click to upload an image or video
              </p>

              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                PNG, JPG, WEBP or MP4. Maximum 50 MB.
              </p>

              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,video/mp4,video/quicktime"
                className="hidden"
                onChange={handleMediaUpload}
              />

            </label>

            {selectedLibraryMedia && !media && (

              <div className="mt-4 flex items-center justify-between rounded-lg border border-green-200 bg-green-50/50 p-3">

                <div className="flex items-center gap-3">

                  <ImagePlus size={20} className="text-green-700" />

                  <div>
                    <p className="text-sm font-medium">
                      {selectedLibraryMedia.fileName}
                    </p>

                    <p className="text-xs text-gray-500 uppercase">
                      From Media Library · {selectedLibraryMedia.fileType}
                    </p>
                  </div>

                </div>

                <button
                  type="button"
                  onClick={() => setSelectedLibraryMedia(null)}
                  className="text-red-500"
                >
                  <X size={19} />
                </button>

              </div>

            )}

            {media && (

              <div className="mt-4 flex items-center justify-between rounded-lg border border-gray-200 p-3 dark:border-gray-700">

                <div className="flex items-center gap-3 text-gray-800 dark:text-gray-200">

                  <ImagePlus size={20} />

                  <div>
                    <p className="text-sm font-medium">
                      {media.name}
                    </p>

                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {(media.size / 1024 / 1024).toFixed(2)} MB
                    </p>
                  </div>

                </div>

                <button
                  type="button"
                  onClick={() => setMedia(null)}
                  className="text-red-500"
                >
                  <X size={19} />
                </button>

              </div>

            )}

          </section>

        </div>

                {/* RIGHT: PREVIEW AND PUBLISHING */}

        <div className="space-y-6">

          {/* Live Preview */}

          <section
            ref={livePreviewRef}
            className="scroll-mt-6 rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900"
          >

            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="font-semibold text-gray-900 dark:text-white">
                Live Preview
              </h2>
              {aiGenerated && (
                <span className="inline-flex items-center gap-1 rounded-full bg-purple-100 px-2.5 py-1 text-[11px] font-bold text-purple-800 dark:bg-purple-950/60 dark:text-purple-300">
                  <Sparkles size={12} />
                  AI Draft - {aiSource}
                </span>
              )}
            </div>

            {aiGenerated && (
              <div className="mb-4 rounded-lg border border-purple-200 bg-purple-50 px-3 py-2 text-xs text-purple-800 dark:border-purple-900/60 dark:bg-purple-950/30 dark:text-purple-300">
                Review this generated draft before publishing. You can edit the caption or hashtags below.
              </div>
            )}

            {/* Preview Platform Selector */}

            <div className="mb-4 flex flex-wrap gap-2">

              {selectedPlatforms.map((platform) => {

                const Icon = platformIcons[platform];

                return (

                  <button
                    type="button"
                    key={platform}
                    onClick={() => setActivePlatform(platform)}
                    className={`rounded-lg border p-2 ${
                      activePlatform === platform
                        ? "border-green-600 bg-green-50 text-green-800 dark:bg-green-950/60 dark:text-green-300"
                        : "border-gray-200 text-gray-700 dark:border-gray-700 dark:text-gray-300"
                    }`}
                    title={platform}
                  >
                    <Icon size={19} />
                  </button>

                );

              })}

            </div>

            {/* Social Post Preview */}

            <div className="overflow-hidden rounded-xl border border-gray-200 dark:border-gray-800 dark:bg-gray-950">

              {/* Account Header */}

              <div className="flex items-center gap-3 p-3">

                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-green-100 font-bold text-green-800 dark:bg-green-950 dark:text-green-300">
                  {selectedCompany?.initials || selectedCompany?.name?.slice(0, 2).toUpperCase() || "MH"}
                </div>

                <div>
                  <p className="text-sm font-semibold text-gray-900 dark:text-white">
                    {selectedCompany?.name}
                  </p>

                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {activePlatformName}
                    {publishMode === "schedule" && scheduledDate && (
                      <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                        <Clock3 size={10} />
                        {scheduledDate} {scheduledTime}
                      </span>
                    )}
                  </p>
                </div>

              </div>

              {/* Media Preview */}

              {previewUrl && (

                <div className="bg-gray-100 dark:bg-gray-800">

                  {media?.type.startsWith("video/") || selectedLibraryMedia?.fileType === "video" ? (

                    <video
                      src={previewUrl}
                      controls
                      className="max-h-80 w-full"
                    />

                  ) : (

                    <img
                      src={previewUrl}
                      alt="Post preview"
                      className="max-h-80 w-full object-contain"
                    />

                  )}

                </div>

              )}

              {!previewUrl && (

                <div className="flex h-48 flex-col items-center justify-center bg-gray-50 text-gray-400 dark:bg-gray-900 dark:text-gray-500">

                  <ImagePlus size={35} />

                  <p className="mt-2 text-xs">
                    Media preview will appear here
                  </p>

                </div>

              )}

              {/* Caption Preview */}

              <div className="space-y-3 p-4">

                <p className="whitespace-pre-wrap text-sm text-gray-800 dark:text-gray-200">
                  {currentCaption ||
                    "Your caption will appear here..."}
                </p>

                <p className="whitespace-pre-wrap text-sm text-blue-600 dark:text-blue-400">
                  {hashtags}
                </p>

              </div>

            </div>

          </section>


          {/* Publishing Options */}

          <section className="rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">

            <h2 className="mb-4 font-semibold text-gray-900 dark:text-white">
              Publishing Options
            </h2>

            {/* Publish Now */}

            <button
              type="button"
              onClick={() => setPublishMode("now")}
              className={`mb-3 flex w-full items-center gap-3 rounded-lg border p-3 text-left transition ${
                publishMode === "now"
                  ? "border-green-600 bg-green-50 dark:bg-green-950/40 dark:border-green-500"
                  : "border-gray-200 dark:border-gray-800 dark:hover:bg-gray-800/60"
              }`}
            >

              <Send size={19} className="text-gray-700 dark:text-gray-300" />

              <div>
                <p className="text-sm font-semibold text-gray-900 dark:text-white">
                  Publish Now
                </p>

                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Prepare immediate publishing
                </p>
              </div>

            </button>


            {/* Schedule */}

            <button
              type="button"
              onClick={() => {
                setPublishMode("schedule");
                if (!scheduledDate) {
                  const tomorrow = new Date();
                  tomorrow.setDate(tomorrow.getDate() + 1);
                  setScheduledDate(tomorrow.toLocaleDateString("en-CA"));
                }
              }}
              className={`mb-3 flex w-full items-center gap-3 rounded-lg border p-3 text-left transition ${
                publishMode === "schedule"
                  ? "border-green-600 bg-green-50 dark:bg-green-950/40 dark:border-green-500"
                  : "border-gray-200 dark:border-gray-800 dark:hover:bg-gray-800/60"
              }`}
            >

              <CalendarDays size={19} className="text-gray-700 dark:text-gray-300" />

              <div>
                <p className="text-sm font-semibold text-gray-900 dark:text-white">
                  Schedule Post
                </p>

                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Choose a future publishing date
                </p>
              </div>

            </button>


            {/* Draft */}

            <button
              type="button"
              onClick={() => setPublishMode("draft")}
              className={`flex w-full items-center gap-3 rounded-lg border p-3 text-left transition ${
                publishMode === "draft"
                  ? "border-green-600 bg-green-50 dark:bg-green-950/40 dark:border-green-500"
                  : "border-gray-200 dark:border-gray-800 dark:hover:bg-gray-800/60"
              }`}
            >

              <Save size={19} className="text-gray-700 dark:text-gray-300" />

              <div>
                <p className="text-sm font-semibold text-gray-900 dark:text-white">
                  Save as Draft
                </p>

                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Save content without publishing
                </p>
              </div>

            </button>


            {/* Date and Time */}

            {publishMode === "schedule" && (

              <div className="mt-5 space-y-3 rounded-xl border border-green-200 bg-green-50/40 p-4 dark:border-green-900/50 dark:bg-green-950/20">

                <div>
                  <p className="mb-2 text-xs font-bold uppercase tracking-wider text-green-800 dark:text-green-300">
                    Quick Schedule Presets
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { id: "1h", label: "In 1 Hour" },
                      { id: "today6pm", label: "Today 6:00 PM" },
                      { id: "tomorrow10am", label: "Tomorrow 10 AM" },
                      { id: "nextMon9am", label: "Next Mon 9 AM" },
                    ].map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => applySchedulePreset(preset.id as any)}
                        className="rounded-lg border border-green-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-green-800 transition hover:bg-green-100 dark:border-green-800 dark:bg-gray-900 dark:text-green-300 dark:hover:bg-green-950/60"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-gray-700 dark:text-gray-300">
                    Publishing Date
                  </label>

                  <input
                    type="date"
                    value={scheduledDate}
                    min={minDate}
                    onChange={(e) =>
                      setScheduledDate(e.target.value)
                    }
                    className="w-full rounded-lg border border-gray-200 bg-white p-2.5 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-gray-700 dark:text-gray-300">
                    Publishing Time
                  </label>

                  <input
                    type="time"
                    value={scheduledTime}
                    onChange={(e) =>
                      setScheduledTime(e.target.value)
                    }
                    className="w-full rounded-lg border border-gray-200 bg-white p-2.5 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
                  />
                </div>

                {scheduledDate && scheduledTime && (
                  <div className="rounded-lg bg-white p-2.5 text-xs font-medium text-gray-700 border border-gray-200 dark:bg-gray-900 dark:border-gray-800 dark:text-gray-300">
                    Scheduled for:{" "}
                    <strong className="text-green-700 dark:text-green-400">
                      {new Date(`${scheduledDate}T${scheduledTime}:00`).toLocaleString([], {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </strong>
                  </div>
                )}

                <p className="text-[11px] text-gray-500 dark:text-gray-400">
                  Time uses your browser&apos;s local timezone. Scheduled posts auto-publish via the scheduler.
                </p>

              </div>

            )}


            {/* Selected Platforms Summary */}

            <div className="mt-5 border-t border-gray-200 pt-4 dark:border-gray-800">

              <div className="flex justify-between text-sm">
                <span className="text-gray-500 dark:text-gray-400">
                  Selected platforms
                </span>

                <span className="font-semibold text-gray-900 dark:text-white">
                  {selectedPlatforms.length}
                </span>
              </div>

              <div className="mt-2 flex flex-wrap gap-2">

                {selectedPlatforms.map((platform) => (

                  <span
                    key={platform}
                    className="rounded-full bg-gray-100 px-3 py-1 text-xs capitalize text-gray-700 dark:bg-gray-800 dark:text-gray-300"
                  >
                    {platform}
                  </span>

                ))}

              </div>

            </div>


            {/* Submit Button */}

            <button
              type="button"
              disabled={submitting}
              onClick={() => handleSubmit(publishMode)}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-lg bg-green-700 py-3 font-semibold text-white transition hover:bg-green-800 disabled:opacity-60"
            >
              {submitting && <Loader2 size={16} className="animate-spin" />}

              {publishMode === "now" && (
                <>
                  <Send size={17} />
                  Publish Now
                </>
              )}

              {publishMode === "schedule" && (
                <>
                  <Clock3 size={17} />
                  Schedule Post
                </>
              )}

              {publishMode === "draft" && (
                <>
                  <Save size={17} />
                  Save Draft
                </>
              )}

            </button>


            {/* Feedback Message */}

            {message && (

              <div
                role={/generation|gemini|failed|error|incomplete|configured/i.test(message) ? "alert" : "status"}
                className={`mt-4 rounded-lg p-3 text-sm ${
                  /generation|gemini|failed|error|incomplete|configured/i.test(message)
                    ? "bg-red-50 text-red-800 dark:bg-red-950/50 dark:text-red-300"
                    : "bg-green-50 text-green-800 dark:bg-green-950/50 dark:text-green-300"
                }`}
              >
                {message}
              </div>

            )}

          </section>

        </div>

      </div>

      {/* Connect Social Accounts Modal */}
      {isConnectModalOpen && selectedCompany && (
        <ConnectSocialModal
          company={{
            id: selectedCompany.id,
            name: selectedCompany.name,
            industry: selectedCompany.industry,
            initials: selectedCompany.initials || "MH",
          }}
          isOpen={isConnectModalOpen}
          onClose={() => setIsConnectModalOpen(false)}
          onUpdated={() => loadSocialAccounts()}
        />
      )}

      {/* AI Content & Hashtag Generator Modal */}
      {isAIModalOpen && selectedCompany && (
        <AIGeneratorModal
          isOpen={isAIModalOpen}
          onClose={() => setIsAIModalOpen(false)}
          companyName={selectedCompany.name}
          industry={selectedCompany.industry}
          onApply={(data) => {
            setCaption(data.caption);
            setHashtags(data.hashtags);
            if (data.customCaptions) {
              setCustomCaptions(data.customCaptions as any);
            }
            setAiGenerated(true);
            setAiSource("Gemini");
            setAiDraft({
              caption: data.caption,
              hashtags: data.hashtags,
            });
            setPublishMode("draft");
            setMessage("✨ AI draft applied. Review it in the Live Preview before publishing.");
            requestAnimationFrame(() => {
              livePreviewRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
            });
          }}
        />
      )}

      {/* Media Library Picker Modal */}
      {isLibraryModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <h3 className="font-bold text-gray-900">Select from Media & Asset Library</h3>
              <button
                type="button"
                onClick={() => setIsLibraryModalOpen(false)}
                className="rounded-lg p-1 text-gray-400 hover:bg-gray-100"
              >
                <X size={18} />
              </button>
            </div>

            {loadingLibrary ? (
              <div className="flex h-48 items-center justify-center">
                <Loader2 size={28} className="animate-spin text-green-700" />
              </div>
            ) : libraryAssets.length === 0 ? (
              <div className="py-12 text-center text-sm text-gray-500">
                No assets in your Media Library yet. Upload an image in Media Library first.
              </div>
            ) : (
              <div className="mt-4 grid max-h-96 grid-cols-2 gap-3 overflow-y-auto sm:grid-cols-3">
                {libraryAssets.map((asset) => (
                  <button
                    type="button"
                    key={asset.id}
                    onClick={() => {
                      setMedia(null);
                      setSelectedLibraryMedia(asset);
                      setIsLibraryModalOpen(false);
                    }}
                    className="group overflow-hidden rounded-xl border border-gray-200 text-left transition hover:border-green-600 hover:shadow-sm"
                  >
                    <div className="flex h-28 items-center justify-center bg-gray-100 overflow-hidden">
                      {asset.fileType === "video" ? (
                        <video src={asset.fileUrl} muted className="h-full w-full object-cover" />
                      ) : (
                        <img
                          src={asset.fileUrl}
                          alt={asset.fileName}
                          className="h-full w-full object-cover group-hover:scale-105 transition"
                        />
                      )}
                    </div>
                    <div className="p-2">
                      <p className="truncate text-xs font-semibold text-gray-800">{asset.fileName}</p>
                      <p className="text-[10px] uppercase text-gray-400">{asset.fileType}</p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

    </div>

  );

}