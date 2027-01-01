import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Reset Password | MarketHub",
  description: "Set a new password for your MarketHub account.",
};

export default function ResetPasswordLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
