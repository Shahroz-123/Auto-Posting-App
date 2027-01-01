import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Forgot Password | MarketHub",
  description: "Verify your email and reset your MarketHub password.",
};

export default function ForgotPasswordLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
