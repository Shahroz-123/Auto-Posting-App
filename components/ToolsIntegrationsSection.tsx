"use client";

import { useEffect, useState } from "react";
import {
  Video,
  Palette,
  Bot,
  HardDrive,
  Kanban,
  Link2,
  ExternalLink,
  Maximize2,
  Minimize2,
  RotateCw,
  X,
  CheckCircle2,
  Sparkles,
  Unlink,
} from "lucide-react";

type ToolId = "capcut" | "canva" | "chatgpt" | "google-drive" | "trello";

interface ToolConfig {
  id: ToolId;
  name: string;
  category: string;
  description: string;
  defaultUrl: string;
  embedHint: string;
  placeholder: string;
  icon: typeof Video;
  accentBg: string;
  accentText: string;
}

const TOOLS: ToolConfig[] = [
  {
    id: "capcut",
    name: "CapCut",
    category: "Video Editing",
    description: "Edit reels, shorts, and promo videos or attach your CapCut web project.",
    defaultUrl: "https://www.capcut.com/editor",
    embedHint: "Paste a CapCut project/share URL to attach it to your workspace.",
    placeholder: "https://www.capcut.com/...",
    icon: Video,
    accentBg: "bg-zinc-900 dark:bg-zinc-800",
    accentText: "text-white",
  },
  {
    id: "canva",
    name: "Canva",
    category: "Graphic Design",
    description: "Design social posts, carousels, and thumbnails directly via Canva embed.",
    defaultUrl: "https://www.canva.com/",
    embedHint: "For best iframe results, use Canva Share → More → Embed link (?embed).",
    placeholder: "https://www.canva.com/design/.../view?embed",
    icon: Palette,
    accentBg: "bg-cyan-600",
    accentText: "text-white",
  },
  {
    id: "chatgpt",
    name: "ChatGPT",
    category: "AI Assistant",
    description: "Brainstorm hooks, scripts, and campaign ideas alongside your post workflow.",
    defaultUrl: "https://chatgpt.com/",
    embedHint: "Attach your ChatGPT workspace or custom GPT URL (or open in new tab).",
    placeholder: "https://chatgpt.com/...",
    icon: Bot,
    accentBg: "bg-emerald-600",
    accentText: "text-white",
  },
  {
    id: "google-drive",
    name: "Google Drive",
    category: "Cloud Assets",
    description: "Browse client media folders, briefs, and raw assets in your workspace.",
    defaultUrl: "https://drive.google.com/",
    embedHint: "Tip: Use https://drive.google.com/embeddedfolderview?id=FOLDER_ID#grid for iframe.",
    placeholder: "https://drive.google.com/embeddedfolderview?id=...",
    icon: HardDrive,
    accentBg: "bg-amber-500",
    accentText: "text-white",
  },
  {
    id: "trello",
    name: "Trello",
    category: "Task Boards",
    description: "Track content calendars, approvals, and creative sprints with Trello.",
    defaultUrl: "https://trello.com/",
    embedHint: "Paste your Trello board URL (e.g. https://trello.com/b/BOARD_ID/name).",
    placeholder: "https://trello.com/b/...",
    icon: Kanban,
    accentBg: "bg-blue-600",
    accentText: "text-white",
  },
];

const STORAGE_KEY = "markethub_tool_embeds_v1";

function isSafeHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export default function ToolsIntegrationsSection({
  variant = "full",
}: {
  variant?: "full" | "sidebar";
}) {
  const [attachedUrls, setAttachedUrls] = useState<Partial<Record<ToolId, string>>>({});
  const [activeToolId, setActiveToolId] = useState<ToolId | null>(null);
  const [editingTool, setEditingTool] = useState<ToolConfig | null>(null);
  const [draftUrl, setDraftUrl] = useState("");
  const [urlError, setUrlError] = useState("");
  const [isExpanded, setIsExpanded] = useState(false);
  const [iframeKey, setIframeKey] = useState(0);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          setAttachedUrls(parsed);
        }
      }
    } catch {
      // Ignore malformed localStorage
    }
  }, []);

  const persistUrls = (next: Partial<Record<ToolId, string>>) => {
    setAttachedUrls(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  };

  const openAttachModal = (tool: ToolConfig) => {
    setEditingTool(tool);
    setDraftUrl(attachedUrls[tool.id] || "");
    setUrlError("");
  };

  const handleSaveUrl = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTool) return;

    const trimmed = draftUrl.trim();
    if (!trimmed) {
      const next = { ...attachedUrls };
      delete next[editingTool.id];
      persistUrls(next);
      setEditingTool(null);
      return;
    }

    if (!isSafeHttpUrl(trimmed)) {
      setUrlError("Please enter a valid http:// or https:// URL.");
      return;
    }

    const next = { ...attachedUrls, [editingTool.id]: trimmed };
    persistUrls(next);
    setActiveToolId(editingTool.id);
    setIframeKey((k) => k + 1);
    setEditingTool(null);
  };

  const handleDetach = (id: ToolId) => {
    const next = { ...attachedUrls };
    delete next[id];
    persistUrls(next);
    if (activeToolId === id) {
      setActiveToolId(null);
    }
  };

  const activeTool = TOOLS.find((t) => t.id === activeToolId) || null;
  const activeUrl = activeTool
    ? attachedUrls[activeTool.id] || activeTool.defaultUrl
    : "";
  const linkedCount = TOOLS.filter((t) => Boolean(attachedUrls[t.id])).length;
  const isSidebar = variant === "sidebar";

  return (
    <section
      className={
        isSidebar
          ? "rounded-2xl border border-gray-200 bg-white shadow-xs overflow-hidden xl:sticky xl:top-6 dark:border-gray-800 dark:bg-gray-900"
          : "rounded-2xl border border-gray-200 bg-white p-6 shadow-xs dark:border-gray-800 dark:bg-gray-900"
      }
    >
      {isSidebar ? (
        <div className="border-b border-gray-100 bg-gradient-to-br from-emerald-950 via-green-900 to-teal-900 p-5 text-white dark:border-gray-800">
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold backdrop-blur-xs">
              <Sparkles size={12} />
              <span>Integrated Tools</span>
            </div>
            <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-bold">
              {linkedCount}/{TOOLS.length} Linked
            </span>
          </div>
          <h2 className="mt-2.5 text-base font-bold">Creative &amp; AI Suite</h2>
          <p className="mt-0.5 text-xs text-emerald-100/90">
            Launch or attach CapCut, Canva, ChatGPT, Google Drive &amp; Trello right from your dashboard.
          </p>
        </div>
      ) : (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="mb-1 inline-flex items-center gap-1.5 rounded-full bg-green-50 px-2.5 py-0.5 text-[11px] font-semibold text-green-700 dark:bg-green-950/60 dark:text-green-300">
              <Sparkles size={12} />
              <span>Creative &amp; Productivity Integrations</span>
            </div>
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">
              Connected Workspace Tools (iframe)
            </h2>
            <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
              Attach your CapCut, Canva, ChatGPT, Google Drive, or Trello links and open them directly inside an embedded iframe.
            </p>
          </div>
        </div>
      )}

      {/* 5 Tool Cards */}
      <div
        className={
          isSidebar
            ? "space-y-3 p-4"
            : "grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5"
        }
      >
        {TOOLS.map((tool) => {
          const Icon = tool.icon;
          const customUrl = attachedUrls[tool.id];
          const isAttached = Boolean(customUrl);
          const isOpen = activeToolId === tool.id;

          return (
            <div
              key={tool.id}
              className={`flex flex-col justify-between rounded-xl border p-4 transition ${
                isOpen
                  ? "border-green-600 bg-green-50/40 dark:border-green-500 dark:bg-green-950/20"
                  : "border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-950/40"
              }`}
            >
              <div>
                <div className="mb-3 flex items-center justify-between gap-2">
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-xl ${tool.accentBg} ${tool.accentText}`}
                  >
                    <Icon size={20} />
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      isAttached
                        ? "bg-green-100 text-green-800 dark:bg-green-950/70 dark:text-green-300"
                        : "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400"
                    }`}
                  >
                    {isAttached && <CheckCircle2 size={10} />}
                    {isAttached ? "Attached" : tool.category}
                  </span>
                </div>

                <h3 className="text-sm font-bold text-gray-900 dark:text-white">
                  {tool.name}
                </h3>
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400 line-clamp-2">
                  {tool.description}
                </p>
              </div>

              <div className="mt-4 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setActiveToolId(isOpen ? null : tool.id);
                    setIframeKey((k) => k + 1);
                  }}
                  className={`w-full rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    isOpen
                      ? "bg-green-700 text-white hover:bg-green-800"
                      : "bg-gray-900 text-white hover:bg-gray-800 dark:bg-gray-800 dark:hover:bg-gray-700"
                  }`}
                >
                  {isOpen ? "Close iframe" : "Open in iframe"}
                </button>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => openAttachModal(tool)}
                    className="flex flex-1 items-center justify-center gap-1 rounded-lg border border-gray-200 px-2.5 py-1.5 text-[11px] font-semibold text-gray-700 transition hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
                  >
                    <Link2 size={12} />
                    <span>{isAttached ? "Edit Link" : "Attach URL"}</span>
                  </button>

                  {isAttached && (
                    <button
                      type="button"
                      onClick={() => handleDetach(tool.id)}
                      title="Detach custom URL"
                      className="rounded-lg border border-red-200 p-1.5 text-red-600 transition hover:bg-red-50 dark:border-red-900/50 dark:text-red-400 dark:hover:bg-red-950/40"
                    >
                      <Unlink size={12} />
                    </button>
                  )}

                  <a
                    href={customUrl || tool.defaultUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={`Open ${tool.name} in new tab`}
                    className="rounded-lg border border-gray-200 p-1.5 text-gray-600 transition hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
                  >
                    <ExternalLink size={12} />
                  </a>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Embedded iframe Workspace (Modal in sidebar mode, inline in full mode) */}
      {activeTool && (
        <div
          className={
            isSidebar
              ? "fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
              : "mt-6 overflow-hidden rounded-2xl border border-gray-200 bg-gray-50 dark:border-gray-700 dark:bg-gray-950"
          }
        >
          <div
            className={
              isSidebar
                ? "w-full max-w-5xl overflow-hidden rounded-2xl border border-gray-200 bg-gray-50 shadow-2xl dark:border-gray-700 dark:bg-gray-950"
                : ""
            }
          >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 bg-white px-4 py-3 dark:border-gray-800 dark:bg-gray-900">
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${activeTool.accentBg} ${activeTool.accentText}`}
              >
                <activeTool.icon size={15} />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-gray-900 dark:text-white">
                  {activeTool.name} Workspace
                </p>
                <p className="truncate text-[11px] text-gray-500 dark:text-gray-400 max-w-md">
                  {activeUrl}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => openAttachModal(activeTool)}
                className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-2.5 py-1 text-xs font-semibold text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
              >
                <Link2 size={12} />
                <span>Change URL</span>
              </button>
              <button
                type="button"
                onClick={() => setIframeKey((k) => k + 1)}
                title="Reload iframe"
                className="rounded-lg border border-gray-200 p-1.5 text-gray-600 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
              >
                <RotateCw size={13} />
              </button>
              <button
                type="button"
                onClick={() => setIsExpanded((v) => !v)}
                title={isExpanded ? "Collapse height" : "Expand height"}
                className="rounded-lg border border-gray-200 p-1.5 text-gray-600 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
              >
                {isExpanded ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
              </button>
              <a
                href={activeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-lg bg-green-700 px-2.5 py-1 text-xs font-semibold text-white hover:bg-green-800"
              >
                <span>Open Tab</span>
                <ExternalLink size={12} />
              </a>
              <button
                type="button"
                onClick={() => setActiveToolId(null)}
                title="Close iframe"
                className="rounded-lg border border-gray-200 p-1.5 text-gray-500 hover:bg-gray-100 dark:border-gray-700 dark:text-gray-400 dark:hover:bg-gray-800"
              >
                <X size={13} />
              </button>
            </div>
          </div>

          <div className="border-b border-amber-200/70 bg-amber-50/70 px-4 py-2 text-[11px] text-amber-800 dark:border-amber-900/40 dark:bg-amber-950/30 dark:text-amber-300">
            Note: {activeTool.embedHint} If a site blocks iframe embedding (X-Frame-Options), use{" "}
            <strong>Open Tab</strong> above.
          </div>

          <iframe
            key={`${activeTool.id}-${iframeKey}`}
            src={activeUrl}
            title={`${activeTool.name} Embedded Workspace`}
            className={`w-full border-0 bg-white transition-all ${
              isExpanded ? "h-[760px]" : isSidebar ? "h-[600px]" : "h-[520px]"
            }`}
            allow="clipboard-read; clipboard-write; fullscreen; microphone; camera"
            referrerPolicy="no-referrer-when-downgrade"
          />
          </div>
        </div>
      )}

      {/* Attach / Edit Embed URL Modal */}
      {editingTool && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 shadow-xl dark:border-gray-800 dark:bg-gray-900">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div
                  className={`flex h-8 w-8 items-center justify-center rounded-lg ${editingTool.accentBg} ${editingTool.accentText}`}
                >
                  <editingTool.icon size={16} />
                </div>
                <h3 className="text-base font-bold text-gray-900 dark:text-white">
                  Attach {editingTool.name} URL
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingTool(null)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveUrl} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-700 dark:text-gray-300">
                  Embed / Workspace URL
                </label>
                <input
                  type="url"
                  value={draftUrl}
                  onChange={(e) => {
                    setDraftUrl(e.target.value);
                    setUrlError("");
                  }}
                  placeholder={editingTool.placeholder}
                  className="w-full rounded-xl border border-gray-200 bg-white p-3 text-sm outline-none focus:border-green-600 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                />
                <p className="mt-1.5 text-[11px] text-gray-500 dark:text-gray-400">
                  {editingTool.embedHint}
                </p>
                {urlError && (
                  <p className="mt-1.5 text-xs text-red-600 dark:text-red-400">
                    {urlError}
                  </p>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingTool(null)}
                  className="rounded-xl border border-gray-200 px-4 py-2 text-xs font-semibold text-gray-600 dark:border-gray-700 dark:text-gray-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-green-700 px-5 py-2 text-xs font-bold text-white hover:bg-green-800"
                >
                  Save &amp; Open in iframe
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
