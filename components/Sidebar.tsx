"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Building2,
  CalendarDays,
  FileText,
  Images,
  CheckSquare,
  Users,
  Settings,
  Share2,
  ShieldCheck,
  User as UserIcon,
  LogOut,
  Link2,
} from "lucide-react";
import { useUserRole } from "@/components/UserRoleContext";
import { useAuth } from "@/components/AuthContext";
import { X } from "lucide-react";

export default function Sidebar({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const pathname = usePathname();
  const { isAdmin } = useUserRole();
  const { user, logout } = useAuth();

  const dashboardHref = isAdmin ? "/admin/dashboard" : "/user/dashboard";

  const menuItems = [
    {
      name: isAdmin ? "Admin Dashboard" : "My Dashboard",
      icon: LayoutDashboard,
      href: dashboardHref,
      adminOnly: false,
    },
    {
      name: "Create & Publish",
      icon: Share2,
      href: "/create",
      adminOnly: false,
    },
    {
      name: "Social Accounts",
      icon: Link2,
      href: "/social-accounts",
      adminOnly: false,
    },
    {
      name: isAdmin ? "All Companies" : "My Companies",
      icon: Building2,
      href: "/companies",
      adminOnly: false,
    },
    {
      name: "Content Planner",
      icon: CalendarDays,
      href: "/planner",
      adminOnly: false,
    },
    {
      name: "Posts",
      icon: FileText,
      href: "/posts",
      adminOnly: false,
    },
    {
      name: "Media Library",
      icon: Images,
      href: "/media",
      adminOnly: false,
    },
    {
      name: "Tasks",
      icon: CheckSquare,
      href: "/tasks",
      adminOnly: false,
    },
    {
      name: "Team & Users",
      icon: Users,
      href: "/team",
      adminOnly: true,
    },
    {
      name: "Settings",
      icon: Settings,
      href: "/settings",
      adminOnly: true,
    },
  ].filter((item) => !item.adminOnly || isAdmin);

  return (
    <aside
      className={`fixed inset-y-0 left-0 z-50 flex h-dvh w-[85vw] max-w-72 shrink-0 flex-col overflow-y-auto border-r border-gray-200 bg-white p-4 pb-[max(1rem,env(safe-area-inset-bottom))] transition-transform duration-200 lg:sticky lg:z-auto lg:h-screen lg:w-64 lg:max-w-none lg:p-5 lg:translate-x-0 lg:shadow-xs dark:border-gray-800 dark:bg-gray-900 ${
        open ? "translate-x-0 shadow-xl" : "-translate-x-full"
      }`}
    >
      {/* Logo */}
      <div className="mb-8 flex items-start justify-between">
      <Link href={dashboardHref} onClick={onClose} className="group block transition">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-green-700 text-lg font-bold text-white shadow-sm transition group-hover:bg-green-800">
            M
          </div>
          <div>
            <h1 className="text-xl font-bold leading-tight text-gray-900 transition group-hover:text-green-700 dark:text-white dark:group-hover:text-green-400">
              MarketHub
            </h1>
            <p className="text-[11px] font-medium text-gray-500 dark:text-gray-400">
              {isAdmin ? "Admin Control Portal" : "User Workspace"}
            </p>
          </div>
        </div>
      </Link>
        <button
          type="button"
          aria-label="Close navigation"
          onClick={onClose}
          className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 lg:hidden dark:text-gray-400 dark:hover:bg-gray-800"
        >
          <X size={20} />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1.5">
        <p className="px-3 pb-2 text-[11px] font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500">
          {isAdmin ? "Admin Navigation" : "User Navigation"}
        </p>

        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive =
            item.href === dashboardHref
              ? pathname === dashboardHref || pathname === "/" || pathname === "/dashboard"
              : pathname === item.href || pathname.startsWith(`${item.href}/`);

          return (
            <Link
              key={item.name}
              href={item.href}
              onClick={onClose}
              className={`flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                isActive
                  ? "bg-green-50 font-semibold text-green-800 shadow-xs dark:bg-green-950/60 dark:text-green-300"
                  : "text-gray-600 hover:bg-gray-100/80 hover:text-gray-900 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-gray-100"
              }`}
            >
              <div className="flex items-center gap-3">
                <Icon
                  size={19}
                  className={isActive ? "text-green-700 dark:text-green-400" : "text-gray-500 dark:text-gray-400"}
                />
                <span>{item.name}</span>
              </div>

              {isActive && (
                <span className="h-1.5 w-1.5 rounded-full bg-green-700 dark:bg-green-400" />
              )}
            </Link>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="mt-4 space-y-2 border-t border-gray-100 pt-4 dark:border-gray-800">
        <div className="flex items-center gap-3 rounded-xl bg-gray-50 p-2.5 dark:bg-gray-800/70">
          <div
            className={`flex h-9 w-9 items-center justify-center rounded-lg text-xs font-bold ${
              isAdmin
                ? "bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300"
                : "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300"
            }`}
          >
            {isAdmin ? <ShieldCheck size={17} /> : <UserIcon size={17} />}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-gray-900 dark:text-white">
              {user?.name || (isAdmin ? "Admin" : "User")}
            </p>
            <p className="truncate text-[11px] text-gray-500 dark:text-gray-400">
              {isAdmin ? "Administrator" : "Standard User"}
            </p>
          </div>
        </div>

        <button
          onClick={logout}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-gray-200 py-2 text-xs font-semibold text-gray-600 transition hover:bg-red-50 hover:text-red-600 dark:border-gray-800 dark:text-gray-400 dark:hover:bg-red-950/30 dark:hover:text-red-400"
        >
          <LogOut size={14} />
          <span>Sign Out</span>
        </button>
      </div>
    </aside>
  );
}
