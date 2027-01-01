"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { LayoutDashboard, Share2, CalendarDays, FileText, Menu } from "lucide-react";
import Sidebar from "@/components/Sidebar";
import Header from "@/components/Header";
import { useUserRole } from "@/components/UserRoleContext";

const AUTH_PATHS = ["/login", "/signup", "/forgot-password", "/reset-password"];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { isAdmin } = useUserRole();
  const isAuthPage = AUTH_PATHS.some((p) => pathname.startsWith(p));
  const bottomItems = [
    { label: "Home", href: isAdmin ? "/admin/dashboard" : "/user/dashboard", icon: LayoutDashboard },
    { label: "Create", href: "/create", icon: Share2 },
    { label: "Planner", href: "/planner", icon: CalendarDays },
    { label: "Posts", href: "/posts", icon: FileText },
  ];

  useEffect(() => {
    if (!sidebarOpen) return;

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSidebarOpen(false);
    };

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleEscape);

    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", handleEscape);
    };
  }, [sidebarOpen]);

  if (isAuthPage) {
    return <div className="min-h-screen">{children}</div>;
  }

  return (
    <div className="flex min-h-screen overflow-x-hidden">
      {sidebarOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-gray-950/40 backdrop-blur-[1px] lg:hidden"
        />
      )}
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Header onMenuClick={() => setSidebarOpen(true)} />
        <main className="min-w-0 flex-1 pb-20 lg:pb-0">{children}</main>
      </div>
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-3 bottom-3 z-40 grid h-[64px] grid-cols-5 items-center rounded-2xl border border-white/70 bg-white/95 px-1 shadow-[0_10px_35px_rgba(15,23,42,.18)] backdrop-blur-xl lg:hidden dark:border-gray-700/80 dark:bg-gray-900/95"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        {bottomItems.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.label}
              href={item.href}
              className={`flex min-h-[52px] flex-col items-center justify-center gap-1 rounded-xl text-[10px] font-bold transition ${
                active
                  ? "bg-green-50 text-green-700 dark:bg-green-950/60 dark:text-green-300"
                  : "text-gray-500 dark:text-gray-400"
              }`}
            >
              <Icon size={18} strokeWidth={active ? 2.5 : 2} />
              <span>{item.label}</span>
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => setSidebarOpen(true)}
          className="flex min-h-[52px] flex-col items-center justify-center gap-1 rounded-xl text-[10px] font-bold text-gray-500 dark:text-gray-400"
        >
          <Menu size={18} />
          <span>More</span>
        </button>
      </nav>
    </div>
  );
}

