"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Building2,
  Share2,
  CalendarDays,
  CheckCircle2,
  ListTodo,
  Plus,
  X,
  Loader2,
  Globe,
  Send,
  Sparkles,
  User as UserIcon,
  AlertCircle,
  Circle,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import ConnectSocialModal from "@/components/ConnectSocialModal";
import ToolsIntegrationsSection from "@/components/ToolsIntegrationsSection";

interface SocialAccountItem {
  id: number;
  platform: string;
  accountName: string;
  connected: boolean;
}

interface CompanyItem {
  id: number;
  name: string;
  industry: string;
  initials: string;
  website?: string | null;
  socialAccounts: SocialAccountItem[];
  _count: { posts: number; tasks: number };
}

interface PostItem {
  id: number;
  caption: string;
  platforms: string[];
  status: string;
  scheduledAt?: string | null;
  company: { id: number; name: string; initials: string };
}

interface TaskItem {
  id: number;
  title: string;
  priority: string;
  dueDate: string;
  completed: boolean;
  company: { id: number; name: string; initials: string };
}

interface UserDashboardData {
  user: {
    id: number;
    name: string;
    email: string;
    role: string;
  };
  stats: {
    myCompanies: number;
    connectedAccounts: number;
    scheduledPosts: number;
    publishedPosts: number;
    draftPosts: number;
    pendingTasks: number;
  };
  companies: CompanyItem[];
  posts: PostItem[];
  tasks: TaskItem[];
}

export default function UserDashboardPage() {
  const [data, setData] = useState<UserDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [actionMsg, setActionMsg] = useState("");

  // Create Company Modal
  const [isAddCompanyOpen, setIsAddCompanyOpen] = useState(false);
  const [newCompanyName, setNewCompanyName] = useState("");
  const [newCompanyIndustry, setNewCompanyIndustry] = useState("Technology");
  const [newCompanyWebsite, setNewCompanyWebsite] = useState("");
  const [creatingCompany, setCreatingCompany] = useState(false);

  // Connect Social Modal
  const [socialModalCompany, setSocialModalCompany] = useState<CompanyItem | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Collapsible section states
  const [showAllCompanies, setShowAllCompanies] = useState(false);
  const [showAllPosts, setShowAllPosts] = useState(false);

  const loadData = async () => {
    try {
      setLoading(true);
      setErrorMsg("");
      const res = await fetch("/api/user/dashboard");
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error || "Failed to load user dashboard.");
        return;
      }
      setData(json);
    } catch {
      setErrorMsg("Network error loading your dashboard.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const showToast = (msg: string) => {
    setActionMsg(msg);
    setTimeout(() => setActionMsg(""), 3500);
  };

  const handleCreateCompany = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCompanyName.trim()) return;
    const words = newCompanyName.trim().split(" ");
    const initials =
      words.length >= 2
        ? `${words[0][0]}${words[1][0]}`.toUpperCase()
        : newCompanyName.slice(0, 2).toUpperCase();

    try {
      setCreatingCompany(true);
      const res = await fetch("/api/companies", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newCompanyName.trim(),
          industry: newCompanyIndustry,
          initials,
          website: newCompanyWebsite.trim() || null,
        }),
      });
      if (res.ok) {
        setNewCompanyName("");
        setNewCompanyWebsite("");
        setIsAddCompanyOpen(false);
        showToast("Your new company workspace is ready!");
        await loadData();
      } else {
        const json = await res.json();
        setErrorMsg(json.error || "Could not create company.");
      }
    } finally {
      setCreatingCompany(false);
    }
  };

  const handlePublishPost = async (postId: number) => {
    try {
      setBusyId(`pub-${postId}`);
      const res = await fetch("/api/posts/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ postId }),
      });
      const json = await res.json();
      showToast(json.message || "Post published.");
      await loadData();
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleTask = async (task: TaskItem) => {
    try {
      setBusyId(`task-${task.id}`);
      const res = await fetch("/api/tasks", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: task.id, completed: !task.completed }),
      });
      if (res.ok) {
        await loadData();
      }
    } finally {
      setBusyId(null);
    }
  };

  if (loading && !data) {
    return (
      <main className="flex h-[70vh] items-center justify-center">
        <Loader2 className="animate-spin text-green-700 dark:text-green-400" size={32} />
      </main>
    );
  }

  return (
    <main className="space-y-3 p-3 sm:space-y-8 sm:p-6 lg:p-8">
      {/* User Welcome Banner */}
      <section className="flex items-center justify-between gap-3 rounded-2xl border border-blue-200 bg-gradient-to-r from-slate-900 via-blue-950 to-indigo-950 p-4 text-white shadow-sm sm:p-6 dark:border-blue-900/60">
        <div>
          <div className="mb-1.5 inline-flex max-w-full items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1 text-[10px] font-semibold">
            <UserIcon size={13} />
            <span className="truncate">User Workspace · {data?.user.email}</span>
          </div>
          <h1 className="text-xl font-bold sm:text-2xl">
            Welcome, {data?.user.name || "User"}
          </h1>
          <p className="mt-1 hidden text-sm text-blue-100 sm:block">
            Manage your own companies, connected social media accounts, posts, and tasks.
          </p>
        </div>

        <div className="flex shrink-0 flex-col items-stretch gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
          <button
            onClick={() => setIsAddCompanyOpen(true)}
            className="flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-white px-3 py-2 text-[11px] font-bold text-slate-900 shadow-xs transition hover:bg-blue-50 sm:px-4"
          >
            <Plus size={16} />
            <span>New Company</span>
          </button>
          <Link
            href="/create"
            className="flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-green-600 px-3 py-2 text-[11px] font-bold text-white shadow-xs transition hover:bg-green-700 sm:px-4"
          >
            <Sparkles size={15} />
            <span>Create & Publish Post</span>
          </Link>
        </div>
      </section>

      {errorMsg && (
        <div className="flex items-center gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-400">
          <AlertCircle size={17} className="shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}
      {actionMsg && (
        <div className="flex items-center gap-2.5 rounded-xl border border-green-200 bg-green-50 p-3.5 text-sm text-green-800 dark:border-green-900/60 dark:bg-green-950/40 dark:text-green-300">
          <CheckCircle2 size={17} className="shrink-0" />
          <span>{actionMsg}</span>
        </div>
      )}

      {/* User Stats */}
      {data && (
        <section className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-4">
          {[
            {
              title: "My Companies",
              value: data.stats.myCompanies,
              sub: "Your active workspaces",
              icon: Building2,
              color: "text-blue-700 bg-blue-50 dark:text-blue-400 dark:bg-blue-950/50",
            },
            {
              title: "Connected Accounts",
              value: data.stats.connectedAccounts,
              sub: "Social media profiles linked",
              icon: Share2,
              color: "text-green-700 bg-green-50 dark:text-green-400 dark:bg-green-950/50",
            },
            {
              title: "Scheduled / Drafts",
              value: `${data.stats.scheduledPosts} / ${data.stats.draftPosts}`,
              sub: `${data.stats.publishedPosts} published`,
              icon: CalendarDays,
              color: "text-amber-700 bg-amber-50 dark:text-amber-400 dark:bg-amber-950/50",
            },
            {
              title: "Pending Tasks",
              value: data.stats.pendingTasks,
              sub: "Your action items",
              icon: ListTodo,
              color: "text-purple-700 bg-purple-50 dark:text-purple-400 dark:bg-purple-950/50",
            },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.title}
                className="rounded-2xl border border-gray-200 bg-white p-3 shadow-xs sm:p-5 dark:border-gray-800 dark:bg-gray-900"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-semibold text-gray-500 sm:text-xs dark:text-gray-400">
                    {card.title}
                  </span>
                  <div className={`rounded-lg p-1.5 sm:rounded-xl sm:p-2 ${card.color}`}>
                    <Icon size={15} className="sm:h-[17px] sm:w-[17px]" />
                  </div>
                </div>
                <p className="mt-2 text-xl font-bold text-gray-900 sm:mt-3 sm:text-2xl dark:text-white">{card.value}</p>
                <p className="mt-1 hidden text-[11px] text-gray-500 sm:block dark:text-gray-400">{card.sub}</p>
              </div>
            );
          })}
        </section>
      )}

      {/* Main Content + Right Integrated Tools Sidebar */}
      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-12">
        <div className="space-y-8 xl:col-span-8">
      {/* My Companies & Connected Social Media Accounts */}
      <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-xs dark:border-gray-800 dark:bg-gray-900">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">
              My Companies & Social Media Accounts
            </h2>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Connect Instagram, WhatsApp, Facebook, LinkedIn, or TikTok to your workspaces.
            </p>
          </div>
          <button
            onClick={() => setIsAddCompanyOpen(true)}
            className="flex items-center gap-1.5 rounded-xl border border-gray-200 px-3.5 py-2 text-xs font-semibold text-gray-700 transition hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
          >
            <Plus size={14} />
            <span>Add Company</span>
          </button>
        </div>

        {data?.companies.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-gray-300 p-8 text-center dark:border-gray-700">
            <Building2 size={30} className="mx-auto text-gray-400" />
            <h3 className="mt-3 text-sm font-bold text-gray-900 dark:text-white">
              No company workspace assigned yet
            </h3>
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              Create your own company workspace to connect social media accounts and publish posts, or ask an Admin to assign one to you.
            </p>
            <button
              onClick={() => setIsAddCompanyOpen(true)}
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-green-700 px-4 py-2 text-xs font-bold text-white hover:bg-green-800"
            >
              <Plus size={14} />
              <span>Create My First Company</span>
            </button>
          </div>
        ) : (
          <>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {(data?.companies ?? []).slice(0, showAllCompanies ? undefined : 3).map((c) => {
              const connected = c.socialAccounts.filter((a) => a.connected);
              return (
                <div
                  key={c.id}
                  className="flex flex-col justify-between rounded-2xl border border-gray-200 p-5 dark:border-gray-800 dark:bg-gray-950/30"
                >
                  <div>
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100 text-xs font-bold text-blue-800 dark:bg-blue-950 dark:text-blue-300">
                        {c.initials}
                      </div>
                      <div>
                        <h3 className="font-bold text-gray-900 dark:text-white">{c.name}</h3>
                        <p className="text-xs text-gray-500 dark:text-gray-400">{c.industry}</p>
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {connected.length === 0 ? (
                        <span className="rounded-full bg-gray-100 px-2.5 py-1 text-[11px] font-medium text-gray-500 dark:bg-gray-800 dark:text-gray-400">
                          No social accounts connected
                        </span>
                      ) : (
                        connected.map((acc) => (
                          <span
                            key={acc.id}
                            className="inline-flex items-center gap-1 rounded-full bg-green-50 px-2.5 py-1 text-[11px] font-semibold text-green-800 dark:bg-green-950/50 dark:text-green-300"
                          >
                            <Globe size={11} />
                            {acc.platform}: {acc.accountName}
                          </span>
                        ))
                      )}
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-gray-100 pt-3 dark:border-gray-800">
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                      {c._count.posts} posts · {c._count.tasks} tasks
                    </span>
                    <button
                      onClick={() => setSocialModalCompany(c)}
                      className="rounded-xl bg-green-700 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-green-800"
                    >
                      Connect Socials
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
          {(data?.companies.length ?? 0) > 3 && (
            <div className="mt-4 flex justify-center border-t border-gray-100 pt-3 dark:border-gray-800">
              <button
                type="button"
                onClick={() => setShowAllCompanies((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-gray-50 px-4 py-2 text-xs font-semibold text-gray-700 transition hover:bg-gray-100 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
              >
                <span>
                  {showAllCompanies
                    ? "Show Less Companies"
                    : `Show All ${data?.companies.length} Companies (${(data?.companies.length ?? 0) - 3} more)`}
                </span>
                {showAllCompanies ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
              </button>
            </div>
          )}
          </>
        )}
      </section>

      {/* Two-Column Grid: My Posts & My Tasks */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* My Posts */}
        <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-xs dark:border-gray-800 dark:bg-gray-900">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold text-gray-900 dark:text-white">My Recent Posts</h2>
            <Link
              href="/posts"
              className="text-xs font-semibold text-green-700 hover:underline dark:text-green-400"
            >
              View All →
            </Link>
          </div>

          <div className="space-y-3">
            {data?.posts.length === 0 ? (
              <p className="py-6 text-center text-xs text-gray-400">
                No posts yet. Click &ldquo;Create &amp; Publish Post&rdquo; to get started!
              </p>
            ) : (
              (data?.posts ?? []).slice(0, showAllPosts ? undefined : 3).map((post) => (
                <div
                  key={post.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-gray-200 p-3.5 dark:border-gray-800 dark:bg-gray-950/30"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-bold text-gray-700 dark:text-gray-300">
                        {post.company.name}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          post.status === "PUBLISHED"
                            ? "bg-green-100 text-green-800 dark:bg-green-950/60 dark:text-green-300"
                            : post.status === "SCHEDULED"
                            ? "bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300"
                            : "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300"
                        }`}
                      >
                        {post.status}
                      </span>
                    </div>
                    <p className="mt-1 truncate text-xs text-gray-600 dark:text-gray-300">
                      {post.caption}
                    </p>
                  </div>

                  {post.status !== "PUBLISHED" && (
                    <button
                      onClick={() => handlePublishPost(post.id)}
                      disabled={busyId === `pub-${post.id}`}
                      className="flex shrink-0 items-center gap-1 rounded-lg bg-green-700 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-green-800 disabled:opacity-50"
                    >
                      <Send size={11} />
                      <span>Publish</span>
                    </button>
                  )}
                </div>
              ))
            )}
          </div>

          {(data?.posts.length ?? 0) > 3 && (
            <div className="mt-4 flex justify-center border-t border-gray-100 pt-3 dark:border-gray-800">
              <button
                type="button"
                onClick={() => setShowAllPosts((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-gray-50 px-4 py-2 text-xs font-semibold text-gray-700 transition hover:bg-gray-100 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
              >
                <span>
                  {showAllPosts
                    ? "Show Less Posts"
                    : `Show All ${data?.posts.length} Posts (${(data?.posts.length ?? 0) - 3} more)`}
                </span>
                {showAllPosts ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
              </button>
            </div>
          )}
        </div>

        {/* My Tasks */}
        <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-xs dark:border-gray-800 dark:bg-gray-900">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold text-gray-900 dark:text-white">My Tasks</h2>
            <Link
              href="/tasks"
              className="text-xs font-semibold text-green-700 hover:underline dark:text-green-400"
            >
              Manage Tasks →
            </Link>
          </div>

          <div className="space-y-3">
            {data?.tasks.length === 0 ? (
              <p className="py-6 text-center text-xs text-gray-400">
                No tasks assigned to your workspaces yet.
              </p>
            ) : (
              data?.tasks.map((task) => (
                <button
                  key={task.id}
                  onClick={() => handleToggleTask(task)}
                  disabled={busyId === `task-${task.id}`}
                  className="flex w-full items-center justify-between gap-3 rounded-xl border border-gray-200 p-3.5 text-left transition hover:bg-gray-50 dark:border-gray-800 dark:bg-gray-950/30 dark:hover:bg-gray-800/50"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {task.completed ? (
                      <CheckCircle2 size={17} className="shrink-0 text-green-600" />
                    ) : (
                      <Circle size={17} className="shrink-0 text-gray-400" />
                    )}
                    <div className="min-w-0">
                      <p
                        className={`truncate text-xs font-semibold ${
                          task.completed
                            ? "line-through text-gray-400"
                            : "text-gray-900 dark:text-white"
                        }`}
                      >
                        {task.title}
                      </p>
                      <p className="text-[11px] text-gray-500 dark:text-gray-400">
                        {task.company.name} · {task.priority}
                      </p>
                    </div>
                  </div>
                </button>
              ))
            )}
          </div>

          {(data?.posts.length ?? 0) > 3 && (
            <div className="mt-4 flex justify-center border-t border-gray-100 pt-3 dark:border-gray-800">
              <button
                type="button"
                onClick={() => setShowAllPosts((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-gray-50 px-4 py-2 text-xs font-semibold text-gray-700 transition hover:bg-gray-100 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
              >
                <span>
                  {showAllPosts
                    ? "Show Less Posts"
                    : `Show All ${data?.posts.length} Posts (${(data?.posts.length ?? 0) - 3} more)`}
                </span>
                {showAllPosts ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
              </button>
            </div>
          )}
        </div>
      </section>
        </div>

        {/* Right Section: Integrated Tools */}
        <aside className="xl:col-span-4">
          <ToolsIntegrationsSection variant="sidebar" />
        </aside>
      </div>

      {/* Add Company Modal */}
      {isAddCompanyOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 shadow-2xl dark:border-gray-800 dark:bg-gray-900">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                Create Company Workspace
              </h3>
              <button
                onClick={() => setIsAddCompanyOpen(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleCreateCompany} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-700 dark:text-gray-300">
                  Company Name
                </label>
                <input
                  type="text"
                  required
                  value={newCompanyName}
                  onChange={(e) => setNewCompanyName(e.target.value)}
                  placeholder="My Brand Studio"
                  className="w-full rounded-xl border border-gray-200 bg-white p-3 text-sm outline-none focus:border-green-600 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-700 dark:text-gray-300">
                  Industry
                </label>
                <input
                  type="text"
                  required
                  value={newCompanyIndustry}
                  onChange={(e) => setNewCompanyIndustry(e.target.value)}
                  className="w-full rounded-xl border border-gray-200 bg-white p-3 text-sm outline-none focus:border-green-600 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-700 dark:text-gray-300">
                  Website (optional)
                </label>
                <input
                  type="text"
                  value={newCompanyWebsite}
                  onChange={(e) => setNewCompanyWebsite(e.target.value)}
                  placeholder="https://mybrand.com"
                  className="w-full rounded-xl border border-gray-200 bg-white p-3 text-sm outline-none focus:border-green-600 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddCompanyOpen(false)}
                  className="rounded-xl border border-gray-200 px-4 py-2 text-xs font-semibold text-gray-600 dark:border-gray-700 dark:text-gray-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creatingCompany}
                  className="rounded-xl bg-green-700 px-5 py-2 text-xs font-bold text-white hover:bg-green-800 disabled:opacity-50"
                >
                  {creatingCompany ? "Creating..." : "Create Company"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Connect Social Modal */}
      {socialModalCompany && (
        <ConnectSocialModal
          company={socialModalCompany}
          isOpen={Boolean(socialModalCompany)}
          onClose={() => setSocialModalCompany(null)}
          onUpdated={loadData}
        />
      )}
    </main>
  );
}

