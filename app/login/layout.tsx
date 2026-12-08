import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Sign In | MarketHub",
  description: "Sign in or create a MarketHub account.",
};

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  // No sidebar / header for auth pages
  return <>{children}</>;
}

