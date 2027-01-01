import type { Metadata, Viewport } from "next";
import Script from "next/script";
import AppShell from "@/components/AppShell";
import { UserRoleProvider } from "@/components/UserRoleContext";
import { ThemeProvider } from "@/components/ThemeContext";
import { AuthProvider } from "@/components/AuthContext";
import "./globals.css";

export const metadata: Metadata = {
  title: "MarketHub | Digital Marketing Portal",
  description:
    "Centralized digital marketing management for multiple companies.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

const themeInitScript = `
(function() {
  try {
    var mode = localStorage.getItem("markethub_theme") || "light";
    var isDark = mode === "dark" || (mode === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
    if (isDark) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen bg-gray-50 text-gray-900 antialiased transition-colors duration-200 dark:bg-gray-950 dark:text-gray-100" suppressHydrationWarning>
        <Script id="markethub-theme-init" strategy="beforeInteractive">
          {themeInitScript}
        </Script>
        <ThemeProvider>
          <AuthProvider>
            <UserRoleProvider>
              <AppShell>{children}</AppShell>
            </UserRoleProvider>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
