"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  AtSign,
  BriefcaseBusiness,
  Camera,
  CheckCircle2,
  ExternalLink,
  Globe,
  Link2,
  Loader2,
  PlaySquare,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Video,
  Clock,
} from "lucide-react";
import BackButton from "@/components/BackButton";

interface ConnectedAccount {
  id: number;
  platform: "FACEBOOK" | "INSTAGRAM" | "LINKEDIN" | "YOUTUBE" | "TIKTOK" | "X" | "WHATSAPP";
  platformAccountId: string | null;
  accountName: string;
  avatarUrl: string | null;
  profileUrl: string | null;
  connected: boolean;
  tokenExpiresAt: string | null;
  scope: string | null;
  hasRefreshToken: boolean;
  isExpired: boolean;
  isExpiringSoon: boolean;
  company?: { id: number; name: string; initials: string } | null;
}

interface ProviderMeta {
  key: "facebook" | "instagram" | "linkedin" | "youtube" | "tiktok" | "x";
  enumName: "FACEBOOK" | "INSTAGRAM" | "LINKEDIN" | "YOUTUBE" | "TIKTOK" | "X";
  displayName: string;
  scopes: string[];
  usesPKCE: boolean;
  supportsRefresh: boolean;
  supportsRevoke: boolean;
  portalName: string;
  approvalNote: string;
  configured: boolean;
}

const PLATFORM_STYLES: Record<
  ProviderMeta["key"],
  {
    icon: React.ElementType;
    accent: string;
    badgeBg: string;
    description: string;
  }
> = {
  facebook: {
    icon: Globe,
    accent: "text-blue-600 dark:text-blue-400",
    badgeBg: "bg-blue-50 border-blue-200 dark:bg-blue-950/40 dark:border-blue-900/50",
    description: "Publish posts and photos directly to your Facebook Pages via Meta Graph API.",
  },
  instagram: {
    icon: Camera,
    accent: "text-pink-600 dark:text-pink-400",
    badgeBg: "bg-pink-50 border-pink-200 dark:bg-pink-950/40 dark:border-pink-900/50",
    description: "Publish images and Reels to Instagram Business & Creator accounts.",
  },
  linkedin: {
    icon: BriefcaseBusiness,
    accent: "text-sky-700 dark:text-sky-400",
    badgeBg: "bg-sky-50 border-sky-200 dark:bg-sky-950/40 dark:border-sky-900/50",
    description: "Share company updates and articles via LinkedIn Official UGC/Posts API.",
  },
  youtube: {
    icon: PlaySquare,
    accent: "text-red-600 dark:text-red-400",
    badgeBg: "bg-red-50 border-red-200 dark:bg-red-950/40 dark:border-red-900/50",
    description: "Connect YouTube channels via Google OAuth 2.0 for video uploads and metadata.",
  },
  tiktok: {
    icon: Video,
    accent: "text-gray-900 dark:text-gray-100",
    badgeBg: "bg-gray-100 border-gray-300 dark:bg-gray-800 dark:border-gray-700",
    description: "Publish short-form videos via TikTok Login Kit & Content Posting API.",
  },
  x: {
    icon: AtSign,
    accent: "text-slate-900 dark:text-slate-100",
    badgeBg: "bg-slate-100 border-slate-300 dark:bg-slate-800 dark:border-slate-700",
    description: "Post tweets and threads via X API v2 with OAuth 2.0 PKCE.",
  },
};

function SocialAccountsContent() {
  const searchParams = useSearchParams();
  const [accounts, setAccounts] = useState<ConnectedAccount[]>([]);
  const [providers, setProviders] = useState<ProviderMeta[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [banner, setBanner] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  const loadAccounts = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/social-accounts");
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to load social accounts.");
      }
      setAccounts(data.accounts ?? []);
      setProviders(data.providers ?? []);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to load social accounts.";
      setBanner({ type: "error", text: msg });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAccounts();
  }, [loadAccounts]);

  useEffect(() => {
    const connected = searchParams.get("connected");
    const account = searchParams.get("account");
    const error = searchParams.get("error");
    if (error) {
      setBanner({ type: "error", text: error });
    } else if (connected) {
      setBanner({
        type: "success",
        text: `Connected ${connected.toUpperCase()} account${account ? ` (${account})` : ""} via official OAuth 2.0.`,
      });
    }
  }, [searchParams]);

  const handleConnect = (provider: ProviderMeta) => {
    if (!provider.configured) {
      setBanner({
        type: "error",
        text: `${provider.displayName} OAuth credentials are not configured yet. Add the required variables in .env (see .env.example for ${provider.portalName}).`,
      });
      return;
    }
    window.location.href = `/api/oauth/${provider.key}/connect`;
  };

  const handleDisconnect = async (account: ConnectedAccount) => {
    try {
      setBusyId(account.id);
      setBanner(null);
      const res = await fetch(`/api/social-accounts?id=${account.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to disconnect account.");
      }
      setAccounts((prev) =>
        prev.map((a) =>
          a.id === account.id ? { ...a, connected: false, tokenExpiresAt: null } : a
        )
      );
      setBanner({
        type: "success",
        text: `Disconnected ${account.accountName} (${account.platform}) and invalidated stored tokens.`,
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to disconnect account.";
      setBanner({ type: "error", text: msg });
    } finally {
      setBusyId(null);
    }
  };

  const handleRefresh = async (account: ConnectedAccount) => {
    try {
      setBusyId(account.id);
      setBanner(null);
      const res = await fetch(`/api/social-accounts/${account.id}/refresh`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Token refresh failed.");
      }
      setAccounts((prev) =>
        prev.map((a) =>
          a.id === account.id
            ? {
                ...a,
                tokenExpiresAt: data.tokenExpiresAt,
                isExpired: false,
                isExpiringSoon: false,
              }
            : a
        )
      );
      setBanner({
        type: "success",
        text: `Refreshed access token for ${account.accountName}.`,
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to refresh token.";
      setBanner({ type: "error", text: msg });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6 p-4 sm:space-y-8 sm:p-6 lg:p-8">
      <BackButton href="/" label="Back to Dashboard" />

      {/* Header */}
      <section className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Social Media Accounts
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Connect and manage your official social media accounts via OAuth 2.0. Tokens are encrypted with AES-256-GCM.
          </p>
        </div>

        <button
          onClick={loadAccounts}
          disabled={loading}
          className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:hover:bg-gray-800"
        >
          <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
          <span>Refresh Status</span>
        </button>
      </section>

      {/* Status Banner */}
      {banner && (
        <div
          className={`flex items-start gap-3 rounded-2xl border p-4 text-sm ${
            banner.type === "error"
              ? "border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
              : "border-green-200 bg-green-50 text-green-800 dark:border-green-900/60 dark:bg-green-950/40 dark:text-green-300"
          }`}
        >
          {banner.type === "error" ? (
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
          ) : (
            <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
          )}
          <span className="font-medium">{banner.text}</span>
        </div>
      )}

      {/* Security Notice */}
      <div className="flex items-center gap-3 rounded-2xl border border-green-200 bg-green-50/70 p-4 text-xs text-green-900 dark:border-green-900/50 dark:bg-green-950/30 dark:text-green-300">
        <ShieldCheck size={18} className="shrink-0 text-green-700 dark:text-green-400" />
        <span>
          <strong>Official OAuth 2.0 Security:</strong> MarketHub never asks for or stores your social media passwords. You authorize directly on each platform&apos;s official consent screen.
        </span>
      </div>

      {/* Platforms Grid */}
      {loading ? (
        <div className="flex h-56 items-center justify-center rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
          <Loader2 size={28} className="animate-spin text-green-700 dark:text-green-400" />
        </div>
      ) : (
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {providers.map((provider) => {
            const style = PLATFORM_STYLES[provider.key];
            const Icon = style.icon;
            const platformAccounts = accounts.filter(
              (a) => a.platform === provider.enumName
            );
            const activeAccounts = platformAccounts.filter((a) => a.connected);

            return (
              <div
                key={provider.key}
                className="flex flex-col justify-between rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900"
              >
                <div>
                  {/* Platform Header */}
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-3.5">
                      <div
                        className={`flex h-12 w-12 items-center justify-center rounded-xl border ${style.badgeBg}`}
                      >
                        <Icon size={24} className={style.accent} />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                            {provider.displayName}
                          </h2>
                          {provider.configured ? (
                            <span className="rounded-full bg-green-100 px-2 py-0.5 text-[10px] font-bold text-green-800 dark:bg-green-950 dark:text-green-300">
                              OAuth Ready
                            </span>
                          ) : (
                            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                              Env Vars Needed
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                          {style.description}
                        </p>
                      </div>
                    </div>

                    <button
                      onClick={() => handleConnect(provider)}
                      className="flex shrink-0 items-center gap-1.5 rounded-xl bg-green-700 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-green-800"
                    >
                      <Plus size={14} />
                      <span>
                        {activeAccounts.length > 0 ? "Add Account" : "Connect"}
                      </span>
                    </button>
                  </div>

                  {/* Connected Accounts List */}
                  <div className="mt-5 space-y-2.5">
                    {platformAccounts.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-gray-200 bg-gray-50/70 p-4 text-center text-xs text-gray-500 dark:border-gray-800 dark:bg-gray-800/40 dark:text-gray-400">
                        No {provider.displayName} accounts connected yet.
                      </div>
                    ) : (
                      platformAccounts.map((acc) => (
                        <div
                          key={acc.id}
                          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-200 bg-gray-50/60 p-3.5 dark:border-gray-800 dark:bg-gray-800/50"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            {acc.avatarUrl ? (
                              <img
                                src={acc.avatarUrl}
                                alt={acc.accountName}
                                className="h-9 w-9 rounded-full object-cover border border-gray-200 dark:border-gray-700"
                              />
                            ) : (
                              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-green-100 text-xs font-bold text-green-800 dark:bg-green-950 dark:text-green-300">
                                {acc.accountName.slice(0, 2).toUpperCase()}
                              </div>
                            )}

                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <p className="truncate text-sm font-semibold text-gray-900 dark:text-white">
                                  {acc.accountName}
                                </p>
                                {acc.profileUrl && (
                                  <a
                                    href={acc.profileUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="text-gray-400 hover:text-green-700 dark:hover:text-green-400"
                                  >
                                    <ExternalLink size={12} />
                                  </a>
                                )}
                              </div>

                              <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px]">
                                {acc.connected ? (
                                  acc.isExpired ? (
                                    <span className="inline-flex items-center gap-1 font-semibold text-red-600 dark:text-red-400">
                                      <Clock size={11} /> Token Expired
                                    </span>
                                  ) : acc.isExpiringSoon ? (
                                    <span className="inline-flex items-center gap-1 font-semibold text-amber-600 dark:text-amber-400">
                                      <Clock size={11} /> Expiring Soon
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center gap-1 font-semibold text-green-700 dark:text-green-400">
                                      <Link2 size={11} /> Connected
                                    </span>
                                  )
                                ) : (
                                  <span className="font-semibold text-gray-400">
                                    Disconnected
                                  </span>
                                )}

                                {acc.tokenExpiresAt && acc.connected && (
                                  <span className="text-gray-400 dark:text-gray-500">
                                    • Expires{" "}
                                    {new Date(acc.tokenExpiresAt).toLocaleDateString()}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          {/* Account Actions */}
                          <div className="flex items-center gap-1.5">
                            {acc.connected &&
                              provider.supportsRefresh &&
                              acc.hasRefreshToken && (
                                <button
                                  onClick={() => handleRefresh(acc)}
                                  disabled={busyId === acc.id}
                                  title="Refresh Access Token"
                                  className="rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-gray-700 hover:bg-gray-100 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:hover:bg-gray-800"
                                >
                                  <RefreshCw
                                    size={12}
                                    className={
                                      busyId === acc.id ? "animate-spin" : ""
                                    }
                                  />
                                </button>
                              )}

                            {(!acc.connected || acc.isExpired) && (
                              <button
                                onClick={() => handleConnect(provider)}
                                className="rounded-lg bg-green-700 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-green-800"
                              >
                                Reconnect
                              </button>
                            )}

                            {acc.connected && (
                              <button
                                onClick={() => handleDisconnect(acc)}
                                disabled={busyId === acc.id}
                                title="Disconnect & Revoke Token"
                                className="flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-[11px] font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-400 dark:hover:bg-red-950"
                              >
                                <Trash2 size={12} />
                                <span>Disconnect</span>
                              </button>
                            )}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* Portal / Scopes Footer */}
                <div className="mt-5 border-t border-gray-100 pt-3 text-[11px] text-gray-500 dark:border-gray-800 dark:text-gray-400">
                  <p>
                    <strong className="text-gray-700 dark:text-gray-300">
                      {provider.portalName}:
                    </strong>{" "}
                    {provider.approvalNote}
                  </p>
                </div>
              </div>
            );
          })}
        </section>
      )}
    </div>
  );
}

export default function SocialAccountsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-64 items-center justify-center p-8">
          <Loader2 size={28} className="animate-spin text-green-700" />
        </div>
      }
    >
      <SocialAccountsContent />
    </Suspense>
  );
}
