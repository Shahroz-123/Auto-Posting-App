"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Bell,
  Search,
  ChevronDown,
  ShieldCheck,
  User as UserIcon,
  Sun,
  Moon,
  LogOut,
  LayoutDashboard,
  Menu,
} from "lucide-react";
import { useUserRole } from "@/components/UserRoleContext";
import { useTheme } from "@/components/ThemeContext";
import { useAuth } from "@/components/AuthContext";

export default function Header({ onMenuClick }: { onMenuClick: () => void }) {
  const { role, isAdmin } = useUserRole();
  const { user, logout } = useAuth();
  const { resolvedTheme, toggleTheme } = useTheme();
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const dashboardHref = isAdmin ? "/admin/dashboard" : "/user/dashboard";
  const displayName = user?.name || (isAdmin ? "Admin" : "User");
  const initials = displayName
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-gray-200 bg-white px-3 pt-[env(safe-area-inset-top)] transition-colors sm:h-20 sm:px-6 lg:px-8 dark:border-gray-800 dark:bg-gray-900">
      <button
        type="button"
        aria-label="Open navigation"
        onClick={onMenuClick}
        className="mr-2 rounded-lg p-2 text-gray-600 hover:bg-gray-100 lg:hidden dark:text-gray-300 dark:hover:bg-gray-800"
      >
        <Menu size={22} />
      </button>

      {/* Search */}
      <div className="hidden min-w-0 items-center gap-3 rounded-xl border border-gray-200 bg-gray-50 px-4 py-2 md:flex dark:border-gray-700 dark:bg-gray-800">
        <Search size={17} className="text-gray-400" />
        <input
          type="text"
          placeholder="Search campaigns, companies, posts..."
          className="w-40 bg-transparent text-sm text-gray-900 outline-none placeholder:text-gray-400 lg:w-64 dark:text-gray-100 dark:placeholder:text-gray-500"
        />
      </div>

      {/* Right Side: Role Badge, Theme Toggle & User Profile */}
      <div className="ml-auto flex items-center gap-1 sm:gap-2 lg:gap-4">
        <div className="hidden sm:flex items-center gap-1.5 rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold text-gray-700 dark:bg-gray-800 dark:text-gray-300">
          <span className={`h-2 w-2 rounded-full ${isAdmin ? "bg-green-600" : "bg-blue-600"}`} />
          <span>
            Role: <strong className="text-gray-900 dark:text-white">{role}</strong>
          </span>
        </div>

        <button
          type="button"
          onClick={toggleTheme}
          aria-label={resolvedTheme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
          title={resolvedTheme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
          className="rounded-lg p-2 text-gray-500 transition hover:bg-gray-100 hover:text-gray-800 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-gray-100"
        >
          {resolvedTheme === "dark" ? <Sun size={20} className="text-amber-400" /> : <Moon size={20} />}
        </button>

        <button
          aria-label="Notifications"
          className="relative hidden rounded-lg p-2 text-gray-500 transition hover:bg-gray-100 hover:text-gray-800 sm:block dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-gray-100"
        >
          <Bell size={20} />
          <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-red-500 ring-2 ring-white dark:ring-gray-900" />
        </button>

        {/* User Profile Dropdown */}
        <div className="relative">
          <button
            onClick={() => setDropdownOpen(!dropdownOpen)}
            className="flex items-center gap-2 rounded-xl border border-gray-200 p-1.5 transition hover:bg-gray-50 sm:gap-3 sm:pr-3 dark:border-gray-700 dark:hover:bg-gray-800"
          >
            <div
              className={`flex h-9 w-9 items-center justify-center rounded-lg text-sm font-bold text-white ${
                isAdmin ? "bg-green-700" : "bg-blue-600"
              }`}
            >
              {initials || "U"}
            </div>

            <div className="hidden text-left sm:block">
              <p className="text-xs font-bold leading-tight text-gray-900 dark:text-white">
                {displayName}
              </p>
              <p className="text-[10px] font-medium text-gray-500 dark:text-gray-400">
                {isAdmin ? "Admin Access" : "User Access"}
              </p>
            </div>

            <ChevronDown size={15} className="ml-1 text-gray-400" />
          </button>

          {dropdownOpen && (
            <div className="absolute right-0 z-50 mt-2 w-[calc(100vw-1.5rem)] max-w-64 rounded-2xl border border-gray-100 bg-white p-2 shadow-xl animate-in fade-in zoom-in-95 duration-100 dark:border-gray-800 dark:bg-gray-900">
              <div className="border-b border-gray-100 px-3 py-2.5 dark:border-gray-800">
                <p className="text-xs font-bold text-gray-900 dark:text-white">{displayName}</p>
                <p className="truncate text-[11px] text-gray-500 dark:text-gray-400">
                  {user?.email || "Signed in"}
                </p>
                <span
                  className={`mt-1.5 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                    isAdmin
                      ? "bg-green-100 text-green-800 dark:bg-green-950/60 dark:text-green-300"
                      : "bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300"
                  }`}
                >
                  {isAdmin ? <ShieldCheck size={11} /> : <UserIcon size={11} />}
                  {role}
                </span>
              </div>

              <div className="mt-1.5 space-y-1">
                <Link
                  href={dashboardHref}
                  onClick={() => setDropdownOpen(false)}
                  className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-gray-700 transition hover:bg-gray-50 dark:text-gray-200 dark:hover:bg-gray-800"
                >
                  <LayoutDashboard size={15} className="text-green-700 dark:text-green-400" />
                  <span>{isAdmin ? "Admin Dashboard" : "My Dashboard"}</span>
                </Link>

                <button
                  onClick={() => {
                    setDropdownOpen(false);
                    logout();
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold text-red-600 transition hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
                >
                  <LogOut size={15} />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
