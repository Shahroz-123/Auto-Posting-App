import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Create Account | MarketHub",
  description: "Create a new MarketHub workspace account.",
};

export default function SignupLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}

