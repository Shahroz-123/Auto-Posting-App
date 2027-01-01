"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Users,
  Building2,
  Share2,
  CalendarDays,
  CheckCircle2,
  ShieldCheck,
  UserPlus,
  Trash2,
  Plus,
  X,
  Loader2,
  Search,
  Globe,
  Send,
  AlertCircle,
  ArrowUpRight,
  KeyRound,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import ConnectSocialModal from "@/components/ConnectSocialModal";
import ToolsIntegrationsSection from "@/components/ToolsIntegrationsSection";
import { useAuth } from "@/components/AuthContext";

interface CompanySummary {
  id: number;
  name: string;
  industry: string;
  initials: string;
  website?: string | null;
  socialAccounts: {
    id: number;
    platform: string;
    accountName: string;
    connected: boolean;
  }[];
  members: {
    user: { id: number; name: string; email: string; role: string };
  }[];
  _count: { posts: number; tasks: number; socialAccounts: number };
}

interface UserSummary {
  id: number;
  name: string;
  email: string;
  role: "ADMIN" | "USER";
  createdAt: string;
  companyMembers: {
    company: { id: number; name: string; initials: string };
  }[];
  _count: { authoredPosts: number; assignedTasks: number };
}

interface PostSummary {
  id: number;
  caption: string;
  platforms: string[];
  status: string;
  scheduledAt?: string | null;
  createdAt: string;
  company: { id: number; name: string; initials: string };
  author?: { id: number; name: string; email: string } | null;
}

interface AdminDashboardData {
  stats: {
    totalUsers: number;
    adminCount: number;
    userCount: number;
    totalCompanies: number;
    connectedSocialAccounts: number;
    totalPosts: number;
    scheduledPosts: number;
    publishedPosts: number;
    draftPosts: number;
    completedTasks: number;
    pendingTasks: number;
  };
  users: UserSummary[];
  companies: CompanySummary[];
  recentPosts: PostSummary[];
}

export default function AdminDashboardPage() {
  const { user: currentUser, refresh: refreshAuth } = useAuth();
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [actionMsg, setActionMsg] = useState("");

  // Filters
  const [userSearch, setUserSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<"ALL" | "ADMIN" | "USER">("ALL");

  // Modals
  const [isAddUserOpen, setIsAddUserOpen] = useState(false);
  const [newUserName, setNewUserName] = useState("");
  const [newUserEmail, setNewUserEmail] = useState("");
  const [newUserPassword, setNewUserPassword] = useState("");
  const [newUserRole, setNewUserRole] = useState<"USER" | "ADMIN">("USER");
  const [savingUser, setSavingUser] = useState(false);

  const [isAddCompanyOpen, setIsAddCompanyOpen] = useState(false);
  const [newCompanyName, setNewCompanyName] = useState("");
  const [newCompanyIndustry, setNewCompanyIndustry] = useState("Technology");
  const [newCompanyWebsite, setNewCompanyWebsite] = useState("");
  const [savingCompany, setSavingCompany] = useState(false);

  const [socialModalCompany, setSocialModalCompany] = useState<CompanySummary | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Collapsible section states
  const [showAllUsers, setShowAllUsers] = useState(false);
  const [showAllCompanies, setShowAllCompanies] = useState(false);
  const [showAllPosts, setShowAllPosts] = useState(false);

  // Admin Credentials Modal
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [profileEmail, setProfileEmail] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [profileError, setProfileError] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  const loadData = async () => {
    try {
      setLoading(true);
      setErrorMsg("");
      const res = await fetch("/api/admin/dashboard");
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error || "Failed to load admin dashboard.");
        return;
      }
      setData(json);
    } catch {
      setErrorMsg("Network error loading admin dashboard.");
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

  const openProfileModal = () => {
    setProfileEmail(currentUser?.email || "");
    setCurrentPassword("");
    setNewPassword("");
    setConfirmNewPassword("");
    setProfileError("");
    setIsProfileModalOpen(true);
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError("");

    if (newPassword && newPassword !== confirmNewPassword) {
      setProfileError("New passwords do not match.");
      return;
    }

    try {
      setSavingProfile(true);
      const res = await fetch("/api/admin/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword,
          newEmail: profileEmail,
          newPassword,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setProfileError(json.error || "Failed to update admin credentials.");
        return;
      }
      setIsProfileModalOpen(false);
      showToast("Admin email / password updated successfully.");
      await Promise.all([refreshAuth(), loadData()]);
    } catch {
      setProfileError("Network error while updating credentials.");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUserName.trim() || !newUserEmail.trim() || newUserPassword.length < 8) {
      setErrorMsg("Name, valid email, and password (min 8 chars) are required.");
      return;
    }
    try {
      setSavingUser(true);
      setErrorMsg("");
      const res = await fetch("/api/team", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newUserName.trim(),
          email: newUserEmail.trim(),
          password: newUserPassword,
          role: newUserRole,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error || "Could not create user.");
        return;
      }
      setNewUserName("");
      setNewUserEmail("");
      setNewUserPassword("");
      setNewUserRole("USER");
      setIsAddUserOpen(false);
      showToast(`User "${json.name}" created with ${json.role} role.`);
      await loadData();
    } finally {
      setSavingUser(false);
    }
  };

  const handleToggleRole = async (u: UserSummary) => {
    const nextRole = u.role === "ADMIN" ? "USER" : "ADMIN";
    try {
      setBusyId(`role-${u.id}`);
      setErrorMsg("");
      const res = await fetch("/api/team", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: u.id, role: nextRole }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error || "Failed to update user role.");
        return;
      }
      showToast(`${u.name} is now ${nextRole}.`);
      await loadData();
    } finally {
      setBusyId(null);
    }
  };

  const handleAssignCompany = async (userId: number, companyId: string) => {
    if (!companyId) return;
    try {
      setBusyId(`assign-${userId}`);
      const res = await fetch("/api/team", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, assignCompanyId: Number(companyId) }),
      });
      if (res.ok) {
        showToast("Company assigned to user.");
        await loadData();
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleRemoveCompany = async (userId: number, companyId: number) => {
    try {
      setBusyId(`unassign-${userId}-${companyId}`);
      const res = await fetch("/api/team", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, removeCompanyId: companyId }),
      });
      if (res.ok) {
        showToast("Company access removed from user.");
        await loadData();
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteUser = async (u: UserSummary) => {
    if (!confirm(`Delete user "${u.name}" (${u.email}) permanently?`)) return;
    try {
      setBusyId(`del-user-${u.id}`);
      setErrorMsg("");
      const res = await fetch(`/api/team?id=${u.id}`, { method: "DELETE" });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error || "Failed to delete user.");
        return;
      }
      showToast(`Deleted user ${u.name}.`);
      await loadData();
    } finally {
      setBusyId(null);
    }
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
      setSavingCompany(true);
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
        showToast("Company workspace created.");
        await loadData();
      }
    } finally {
      setSavingCompany(false);
    }
  };

  const handleDeleteCompany = async (c: CompanySummary) => {
    if (!confirm(`Delete company "${c.name}" and all its social accounts, posts, and tasks?`)) return;
    try {
      setBusyId(`del-comp-${c.id}`);
      const res = await fetch(`/api/companies?id=${c.id}`, { method: "DELETE" });
      if (res.ok) {
        showToast(`Deleted company "${c.name}".`);
        await loadData();
      }
    } finally {
      setBusyId(null);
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
      showToast(json.message || "Publish executed.");
      await loadData();
    } finally {
      setBusyId(null);
    }
  };

  const handleDeletePost = async (postId: number) => {
    if (!confirm("Delete this post?")) return;
    try {
      setBusyId(`del-post-${postId}`);
      const res = await fetch(`/api/posts?id=${postId}`, { method: "DELETE" });
      if (res.ok) {
        showToast("Post deleted.");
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

  const filteredUsers =
    data?.users.filter((u) => {
      const matchesRole = roleFilter === "ALL" || u.role === roleFilter;
      const q = userSearch.toLowerCase();
      const matchesSearch =
        u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
      return matchesRole && matchesSearch;
    }) || [];

  return (
    <main className="space-y-6 p-4 sm:space-y-8 sm:p-6 lg:p-8">
      {/* Header Banner */}
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-green-200 bg-gradient-to-r from-green-900 via-green-800 to-emerald-800 p-6 text-white shadow-sm dark:border-green-900">
        <div>
          <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
            <ShieldCheck size={14} />
            <span>Admin Control Center</span>
          </div>
          <h1 className="text-2xl font-bold">Admin Dashboard</h1>
          <p className="mt-1 text-sm text-green-100">
            Manage all user accounts, roles, company workspaces, social media connections, and scheduled posts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => setIsAddUserOpen(true)}
            className="flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-green-900 shadow-xs transition hover:bg-green-50"
          >
            <UserPlus size={16} />
            <span>Add User</span>
          </button>
          <button
            onClick={() => setIsAddCompanyOpen(true)}
            className="flex items-center gap-2 rounded-xl bg-green-700/80 border border-white/25 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-green-700"
          >
            <Plus size={16} />
            <span>Add Company</span>
          </button>
          <button
            onClick={openProfileModal}
            className="flex items-center gap-2 rounded-xl bg-green-700/80 border border-white/25 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-green-700"
          >
            <KeyRound size={16} />
            <span>Admin Email & Password</span>
          </button>
          <Link
            href="/create"
            className="flex items-center gap-1.5 rounded-xl bg-black/25 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-black/40"
          >
            <span>Create Post</span>
            <ArrowUpRight size={14} />
          </Link>
        </div>
      </section>

      {/* Notifications */}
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

      {/* KPI Cards */}
      {data && (
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {[
            {
              title: "Total Users",
              value: data.stats.totalUsers,
              sub: `${data.stats.adminCount} Admin · ${data.stats.userCount} User`,
              icon: Users,
              color: "text-indigo-700 bg-indigo-50 dark:text-indigo-400 dark:bg-indigo-950/50",
            },
            {
              title: "Companies",
              value: data.stats.totalCompanies,
              sub: "All client workspaces",
              icon: Building2,
              color: "text-green-700 bg-green-50 dark:text-green-400 dark:bg-green-950/50",
            },
            {
              title: "Connected Socials",
              value: data.stats.connectedSocialAccounts,
              sub: "Active channel links",
              icon: Share2,
              color: "text-blue-700 bg-blue-50 dark:text-blue-400 dark:bg-blue-950/50",
            },
            {
              title: "Scheduled Posts",
              value: data.stats.scheduledPosts,
              sub: `${data.stats.draftPosts} drafts pending`,
              icon: CalendarDays,
              color: "text-amber-700 bg-amber-50 dark:text-amber-400 dark:bg-amber-950/50",
            },
            {
              title: "Published Posts",
              value: data.stats.publishedPosts,
              sub: `${data.stats.completedTasks} tasks done`,
              icon: CheckCircle2,
              color: "text-emerald-700 bg-emerald-50 dark:text-emerald-400 dark:bg-emerald-950/50",
            },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.title}
                className="rounded-2xl border border-gray-200 bg-white p-5 shadow-xs dark:border-gray-800 dark:bg-gray-900"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">
                    {card.title}
                  </span>
                  <div className={`rounded-xl p-2 ${card.color}`}>
                    <Icon size={17} />
                  </div>
                </div>
                <p className="mt-3 text-2xl font-bold text-gray-900 dark:text-white">{card.value}</p>
                <p className="mt-1 text-[11px] text-gray-500 dark:text-gray-400">{card.sub}</p>
              </div>
            );
          })}
        </section>
      )}

      {/* Main Content + Right Integrated Tools Sidebar */}
      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-12">
        <div className="space-y-8 xl:col-span-8">
      {/* User Accounts Management */}
      <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-xs dark:border-gray-800 dark:bg-gray-900">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">
              All User Accounts & Role Management
            </h2>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Assign company workspaces, promote/demote roles, or remove user accounts.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-2 rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 dark:border-gray-700 dark:bg-gray-800">
              <Search size={15} className="text-gray-400" />
              <input
                type="text"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Search user name or email..."
                className="bg-transparent text-xs text-gray-900 outline-none placeholder:text-gray-400 dark:text-gray-100"
              />
            </div>

            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value as any)}
              className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-700 outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
            >
              <option value="ALL">All Roles</option>
              <option value="ADMIN">Admin Only</option>
              <option value="USER">User Only</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-gray-200 text-xs font-semibold text-gray-500 dark:border-gray-800 dark:text-gray-400">
                <th className="pb-3 pr-4">User</th>
                <th className="pb-3 pr-4">Role</th>
                <th className="pb-3 pr-4">Assigned Companies</th>
                <th className="pb-3 pr-4">Activity</th>
                <th className="pb-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {filteredUsers.slice(0, showAllUsers ? undefined : 4).map((u) => {
                const unassignedCompanies =
                  data?.companies.filter(
                    (c) => !u.companyMembers.some((m) => m.company.id === c.id)
                  ) || [];

                return (
                  <tr key={u.id} className="align-top">
                    <td className="py-4 pr-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-green-100 text-xs font-bold text-green-800 dark:bg-green-950 dark:text-green-300">
                          {u.name.slice(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <p className="font-semibold text-gray-900 dark:text-white">{u.name}</p>
                          <p className="text-xs text-gray-500 dark:text-gray-400">{u.email}</p>
                        </div>
                      </div>
                    </td>

                    <td className="py-4 pr-4">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-bold ${
                          u.role === "ADMIN"
                            ? "bg-green-100 text-green-800 dark:bg-green-950/60 dark:text-green-300"
                            : "bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300"
                        }`}
                      >
                        {u.role}
                      </span>
                    </td>

                    <td className="py-4 pr-4">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {u.companyMembers.length === 0 ? (
                          <span className="text-xs text-gray-400">No company assigned</span>
                        ) : (
                          u.companyMembers.map((m) => (
                            <span
                              key={m.company.id}
                              className="inline-flex items-center gap-1 rounded-lg bg-gray-100 px-2 py-1 text-xs font-medium text-gray-700 dark:bg-gray-800 dark:text-gray-200"
                            >
                              {m.company.name}
                              <button
                                onClick={() => handleRemoveCompany(u.id, m.company.id)}
                                disabled={busyId === `unassign-${u.id}-${m.company.id}`}
                                className="text-gray-400 hover:text-red-600"
                                title="Remove company access"
                              >
                                <X size={12} />
                              </button>
                            </span>
                          ))
                        )}

                        {unassignedCompanies.length > 0 && (
                          <select
                            value=""
                            onChange={(e) => handleAssignCompany(u.id, e.target.value)}
                            disabled={busyId === `assign-${u.id}`}
                            className="rounded-lg border border-dashed border-gray-300 bg-white px-2 py-1 text-[11px] font-medium text-gray-600 outline-none hover:border-green-600 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300"
                          >
                            <option value="">+ Assign company</option>
                            {unassignedCompanies.map((c) => (
                              <option key={c.id} value={c.id}>
                                {c.name}
                              </option>
                            ))}
                          </select>
                        )}
                      </div>
                    </td>

                    <td className="py-4 pr-4 text-xs text-gray-500 dark:text-gray-400">
                      <p>{u._count.authoredPosts} posts</p>
                      <p>{u._count.assignedTasks} tasks</p>
                    </td>

                    <td className="py-4 text-right">
                      {u.id === currentUser?.userId ? (
                        <span className="inline-flex items-center rounded-lg bg-green-50 px-3 py-1.5 text-xs font-semibold text-green-700 dark:bg-green-950/60 dark:text-green-300">
                          You (Admin)
                        </span>
                      ) : (
                        <div className="inline-flex items-center gap-2">
                          <button
                            onClick={() => handleToggleRole(u)}
                            disabled={busyId === `role-${u.id}`}
                            className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
                          >
                            {u.role === "ADMIN" ? "Make User" : "Make Admin"}
                          </button>
                          <button
                            onClick={() => handleDeleteUser(u)}
                            disabled={busyId === `del-user-${u.id}`}
                            className="rounded-lg border border-red-200 p-1.5 text-red-600 transition hover:bg-red-50 disabled:opacity-50 dark:border-red-900/50 dark:text-red-400 dark:hover:bg-red-950/40"
                            title="Delete user"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {filteredUsers.length > 4 && (
          <div className="mt-4 flex justify-center border-t border-gray-100 pt-3 dark:border-gray-800">
            <button
              type="button"
              onClick={() => setShowAllUsers((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-gray-50 px-4 py-2 text-xs font-semibold text-gray-700 transition hover:bg-gray-100 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
            >
              <span>
                {showAllUsers
                  ? "Show Less Users"
                  : `Show All ${filteredUsers.length} Users (${filteredUsers.length - 4} more)`}
              </span>
              {showAllUsers ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
            </button>
          </div>
        )}
      </section>

      {/* All Companies & Social Accounts */}
      <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-xs dark:border-gray-800 dark:bg-gray-900">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">
              All Companies & Social Media Connections
            </h2>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Connect, inspect, or disconnect social accounts for every workspace.
            </p>
          </div>
          <Link
            href="/companies"
            className="text-xs font-semibold text-green-700 hover:underline dark:text-green-400"
          >
            Open Companies Directory →
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {(data?.companies ?? []).slice(0, showAllCompanies ? undefined : 3).map((c) => {
            const connected = c.socialAccounts.filter((a) => a.connected);
            return (
              <div
                key={c.id}
                className="flex flex-col justify-between rounded-2xl border border-gray-200 p-5 dark:border-gray-800 dark:bg-gray-950/30"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-green-100 text-xs font-bold text-green-800 dark:bg-green-950 dark:text-green-300">
                        {c.initials}
                      </div>
                      <div>
                        <h3 className="font-bold text-gray-900 dark:text-white">{c.name}</h3>
                        <p className="text-xs text-gray-500 dark:text-gray-400">{c.industry}</p>
                      </div>
                    </div>

                    <button
                      onClick={() => handleDeleteCompany(c)}
                      disabled={busyId === `del-comp-${c.id}`}
                      className="rounded-lg p-1.5 text-gray-400 transition hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
                      title="Delete company"
                    >
                      <Trash2 size={15} />
                    </button>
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
                    Manage Socials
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
      </section>

      {/* Recent Posts Across All Accounts */}
      <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-xs dark:border-gray-800 dark:bg-gray-900">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                Recent Posts Across All Accounts
              </h2>
              {data && data.recentPosts.length > 0 && (
                <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-[11px] font-bold text-gray-700 dark:bg-gray-800 dark:text-gray-300">
                  {data.recentPosts.length}
                </span>
              )}
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Publish, monitor, or delete posts created by any user.
            </p>
          </div>
          <Link
            href="/posts"
            className="text-xs font-semibold text-green-700 hover:underline dark:text-green-400"
          >
            View All Posts →
          </Link>
        </div>

        <div className="space-y-3">
          {data?.recentPosts.length === 0 ? (
            <p className="py-6 text-center text-sm text-gray-400">No posts created yet.</p>
          ) : (
            (data?.recentPosts ?? []).slice(0, showAllPosts ? undefined : 3).map((post) => (
              <div
                key={post.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-gray-200 bg-gray-50/40 p-4 transition hover:border-green-300 hover:bg-white dark:border-gray-800 dark:bg-gray-950/30 dark:hover:border-green-800 dark:hover:bg-gray-900"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-gray-100 px-2 py-0.5 text-[11px] font-bold text-gray-700 dark:bg-gray-800 dark:text-gray-300">
                      {post.company.name}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        post.status === "PUBLISHED"
                          ? "bg-green-100 text-green-800 dark:bg-green-950/60 dark:text-green-300"
                          : post.status === "SCHEDULED"
                          ? "bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300"
                          : post.status === "FAILED"
                          ? "bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300"
                          : "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300"
                      }`}
                    >
                      {post.status}
                    </span>
                    <span className="text-[11px] text-gray-500 dark:text-gray-400">
                      {post.platforms.join(", ")}
                    </span>
                    {post.author && (
                      <span className="text-[11px] text-gray-400">by {post.author.name}</span>
                    )}
                  </div>
                  <p className="mt-1.5 truncate text-sm text-gray-800 dark:text-gray-200">
                    {post.caption}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {post.status !== "PUBLISHED" && (
                    <button
                      onClick={() => handlePublishPost(post.id)}
                      disabled={busyId === `pub-${post.id}`}
                      className="flex items-center gap-1.5 rounded-lg bg-green-700 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-green-800 disabled:opacity-50"
                    >
                      <Send size={13} />
                      <span>Publish</span>
                    </button>
                  )}
                  <button
                    onClick={() => handleDeletePost(post.id)}
                    disabled={busyId === `del-post-${post.id}`}
                    className="rounded-lg border border-red-200 p-1.5 text-red-600 transition hover:bg-red-50 dark:border-red-900/50 dark:text-red-400 dark:hover:bg-red-950/40"
                    title="Delete post"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {(data?.recentPosts.length ?? 0) > 3 && (
          <div className="mt-4 flex justify-center border-t border-gray-100 pt-3 dark:border-gray-800">
            <button
              type="button"
              onClick={() => setShowAllPosts((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-gray-50 px-4 py-2 text-xs font-semibold text-gray-700 transition hover:bg-gray-100 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
            >
              <span>
                {showAllPosts
                  ? "Show Less Posts"
                  : `Show All ${data?.recentPosts.length} Recent Posts (${(data?.recentPosts.length ?? 0) - 3} more)`}
              </span>
              {showAllPosts ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
            </button>
          </div>
        )}
      </section>
        </div>

        {/* Right Section: Integrated Tools */}
        <aside className="xl:col-span-4">
          <ToolsIntegrationsSection variant="sidebar" />
        </aside>
      </div>

      {/* Add User Modal */}
      {isAddUserOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 shadow-2xl dark:border-gray-800 dark:bg-gray-900">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white">Create User Account</h3>
              <button onClick={() => setIsAddUserOpen(false)} className="text-gray-400 hover:text-gray-600">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleCreateUser} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-700 dark:text-gray-300">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={newUserName}
                  onChange={(e) => setNewUserName(e.target.value)}
                  placeholder="Ayesha Khan"
                  className="w-full rounded-xl border border-gray-200 bg-white p-3 text-sm outline-none focus:border-green-600 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-700 dark:text-gray-300">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={newUserEmail}
                  onChange={(e) => setNewUserEmail(e.target.value)}
                  placeholder="ayesha@company.com"
                  className="w-full rounded-xl border border-gray-200 bg-white p-3 text-sm outline-none focus:border-green-600 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-700 dark:text-gray-300">
                  Password (min 8 characters)
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={newUserPassword}
                  onChange={(e) => setNewUserPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-gray-200 bg-white p-3 text-sm outline-none focus:border-green-600 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-700 dark:text-gray-300">
                  Role
                </label>
                <select
                  value={newUserRole}
                  onChange={(e) => setNewUserRole(e.target.value as "USER" | "ADMIN")}
                  className="w-full rounded-xl border border-gray-200 bg-white p-3 text-sm outline-none focus:border-green-600 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                >
                  <option value="USER">User</option>
                  <option value="ADMIN">Admin</option>
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddUserOpen(false)}
                  className="rounded-xl border border-gray-200 px-4 py-2 text-xs font-semibold text-gray-600 dark:border-gray-700 dark:text-gray-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingUser}
                  className="rounded-xl bg-green-700 px-5 py-2 text-xs font-bold text-white hover:bg-green-800 disabled:opacity-50"
                >
                  {savingUser ? "Creating..." : "Create User"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Company Modal */}
      {isAddCompanyOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 shadow-2xl dark:border-gray-800 dark:bg-gray-900">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white">Add Company Workspace</h3>
              <button onClick={() => setIsAddCompanyOpen(false)} className="text-gray-400 hover:text-gray-600">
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
                  placeholder="Acme Digital"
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
                  placeholder="https://acme.com"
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
                  disabled={savingCompany}
                  className="rounded-xl bg-green-700 px-5 py-2 text-xs font-bold text-white hover:bg-green-800 disabled:opacity-50"
                >
                  {savingCompany ? "Saving..." : "Create Company"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Connect Social Accounts Modal */}
      {socialModalCompany && (
        <ConnectSocialModal
          company={socialModalCompany}
          isOpen={Boolean(socialModalCompany)}
          onClose={() => setSocialModalCompany(null)}
          onUpdated={loadData}
        />
      )}

      {/* Admin Email & Password Modal */}
      {isProfileModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 shadow-xl dark:border-gray-800 dark:bg-gray-900">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <KeyRound size={18} className="text-green-700 dark:text-green-400" />
                <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                  Update Admin Email & Password
                </h3>
              </div>
              <button
                onClick={() => setIsProfileModalOpen(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X size={20} />
              </button>
            </div>

            {profileError && (
              <div className="mb-4 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-400">
                <AlertCircle size={15} className="shrink-0" />
                <span>{profileError}</span>
              </div>
            )}

            <form onSubmit={handleUpdateProfile} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-700 dark:text-gray-300">
                  Admin Email
                </label>
                <input
                  type="email"
                  required
                  value={profileEmail}
                  onChange={(e) => setProfileEmail(e.target.value)}
                  placeholder="admin@company.com"
                  className="w-full rounded-xl border border-gray-200 bg-white p-3 text-sm outline-none focus:border-green-600 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                />
              </div>
              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300">
                    Current Password
                  </label>
                  <Link
                    href="/forgot-password"
                    className="text-[11px] font-semibold text-green-700 hover:underline dark:text-green-400"
                  >
                    Forgot password? Reset via email
                  </Link>
                </div>
                <input
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Enter current password"
                  className="w-full rounded-xl border border-gray-200 bg-white p-3 text-sm outline-none focus:border-green-600 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-700 dark:text-gray-300">
                  New Password (optional — leave blank to keep current)
                </label>
                <input
                  type="password"
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className="w-full rounded-xl border border-gray-200 bg-white p-3 text-sm outline-none focus:border-green-600 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                />
              </div>
              {newPassword && (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-gray-700 dark:text-gray-300">
                    Confirm New Password
                  </label>
                  <input
                    type="password"
                    minLength={8}
                    required
                    value={confirmNewPassword}
                    onChange={(e) => setConfirmNewPassword(e.target.value)}
                    placeholder="Re-enter new password"
                    className="w-full rounded-xl border border-gray-200 bg-white p-3 text-sm outline-none focus:border-green-600 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                  />
                </div>
              )}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsProfileModalOpen(false)}
                  className="rounded-xl border border-gray-200 px-4 py-2 text-xs font-semibold text-gray-600 dark:border-gray-700 dark:text-gray-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="rounded-xl bg-green-700 px-5 py-2 text-xs font-bold text-white hover:bg-green-800 disabled:opacity-50"
                >
                  {savingProfile ? "Updating..." : "Save Credentials"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}

