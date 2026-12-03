"use client";

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Eye, EyeOff, Mail, Lock, User, Shield, AlertCircle, CheckCircle2 } from "lucide-react";
import { useAuth } from "@/components/AuthContext";

type FieldError = {
  name?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
};

const ROLES = [
  { value: "USER", label: "User", description: "Access your company workspace and posts" },
  { value: "ADMIN", label: "Admin", description: "Full access to all features & settings" },
];

function validate(
  name: string,
  email: string,
  password: string,
  confirmPassword: string
): FieldError {
  const errs: FieldError = {};
  if (!name.trim()) errs.name = "Full name is required.";
  else if (name.trim().length < 2) errs.name = "Name must be at least 2 characters.";
  if (!email.trim()) errs.email = "Email is required.";
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errs.email = "Enter a valid email address.";
  if (!password) errs.password = "Password is required.";
  else if (password.length < 8) errs.password = "Password must be at least 8 characters.";
  else if (!/[A-Z]/.test(password)) errs.password = "Must contain at least one uppercase letter.";
  else if (!/[0-9]/.test(password)) errs.password = "Must contain at least one number.";
  if (!confirmPassword) errs.confirmPassword = "Please confirm your password.";
  else if (password !== confirmPassword) errs.confirmPassword = "Passwords do not match.";
  return errs;
}

function PasswordStrength({ password }: { password: string }) {
  const checks = [
    { label: "8+ characters", ok: password.length >= 8 },
    { label: "Uppercase letter", ok: /[A-Z]/.test(password) },
    { label: "Number", ok: /[0-9]/.test(password) },
    { label: "Special character", ok: /[^A-Za-z0-9]/.test(password) },
  ];
  const score = checks.filter((c) => c.ok).length;
  const colors = ["bg-red-500", "bg-orange-400", "bg-yellow-400", "bg-green-500", "bg-green-600"];
  const labels = ["Very weak", "Weak", "Fair", "Good", "Strong"];

  if (!password) return null;

  return (
    <div className="mt-2 space-y-1.5">
      <div className="flex gap-1">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className={`h-1.5 flex-1 rounded-full transition-all ${
              i < score ? colors[score] : "bg-gray-200 dark:bg-gray-700"
            }`}
          />
        ))}
      </div>
      <p className="text-xs text-gray-500 dark:text-gray-400">
        Strength:{" "}
        <span className={`font-semibold ${score >= 3 ? "text-green-600" : "text-orange-500"}`}>
          {labels[score]}
        </span>
      </p>
      <div className="flex flex-wrap gap-x-3 gap-y-1">
        {checks.map((c) => (
          <span
            key={c.label}
            className={`text-[11px] ${c.ok ? "text-green-600 dark:text-green-400" : "text-gray-400"}`}
          >
            {c.ok ? "✓" : "○"} {c.label}
          </span>
        ))}
      </div>
    </div>
  );
}

export default function SignupPage() {
  const router = useRouter();
  const { refresh } = useAuth();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [role, setRole] = useState("USER");
  const [showPw, setShowPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldError>({});
  const [serverError, setServerError] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setServerError("");

    const errs = validate(name, email, password, confirmPassword);
    setFieldErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setLoading(true);
    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, role }),
      });
      const data = await res.json();
      if (!res.ok) {
        setServerError(data.error ?? "Signup failed. Please try again.");
        return;
      }
      setSuccess(true);
      await refresh();
      router.push(data.role === "ADMIN" ? "/admin/dashboard" : "/user/dashboard");
    } catch {
      setServerError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 p-4 dark:bg-gray-950">
      <div className="w-full max-w-lg">
        {/* Logo */}
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-green-700 shadow-lg">
            <span className="text-2xl font-black text-white">M</span>
          </div>
          <h1 className="text-2xl font-black text-gray-900 dark:text-white">Create your account</h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Join MarketHub and start managing your digital marketing
          </p>
        </div>

        {/* Card */}
        <div className="rounded-2xl border border-gray-200 bg-white p-8 shadow-sm dark:border-gray-800 dark:bg-gray-900">
          {serverError && (
            <div className="mb-5 flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700 dark:border-red-800/50 dark:bg-red-950/40 dark:text-red-400">
              <AlertCircle size={17} className="shrink-0" />
              <span>{serverError}</span>
            </div>
          )}
          {success && (
            <div className="mb-5 flex items-center gap-3 rounded-xl border border-green-200 bg-green-50 p-3.5 text-sm text-green-700 dark:border-green-800/50 dark:bg-green-950/40 dark:text-green-400">
              <CheckCircle2 size={17} className="shrink-0" />
              <span>Account created! Redirecting to your dashboard…</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            {/* Full Name */}
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-gray-700 dark:text-gray-300">
                Full Name
              </label>
              <div className="relative">
                <User size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    setFieldErrors((p) => ({ ...p, name: undefined }));
                  }}
                  placeholder="John Smith"
                  className={`w-full rounded-xl border py-3 pl-10 pr-4 text-sm outline-none transition focus:ring-2 dark:bg-gray-800 dark:text-gray-100 ${
                    fieldErrors.name
                      ? "border-red-400 focus:ring-red-200 dark:border-red-600"
                      : "border-gray-200 focus:border-green-600 focus:ring-green-100 dark:border-gray-700"
                  }`}
                />
              </div>
              {fieldErrors.name && (
                <p className="mt-1.5 text-xs text-red-600 dark:text-red-400">{fieldErrors.name}</p>
              )}
            </div>

            {/* Email */}
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-gray-700 dark:text-gray-300">
                Email Address
              </label>
              <div className="relative">
                <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setFieldErrors((p) => ({ ...p, email: undefined }));
                  }}
                  placeholder="you@company.com"
                  suppressHydrationWarning
                  className={`w-full rounded-xl border py-3 pl-10 pr-4 text-sm outline-none transition focus:ring-2 dark:bg-gray-800 dark:text-gray-100 ${
                    fieldErrors.email
                      ? "border-red-400 focus:ring-red-200 dark:border-red-600"
                      : "border-gray-200 focus:border-green-600 focus:ring-green-100 dark:border-gray-700"
                  }`}
                />
              </div>
              {fieldErrors.email && (
                <p className="mt-1.5 text-xs text-red-600 dark:text-red-400">{fieldErrors.email}</p>
              )}
            </div>

            {/* Password */}
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-gray-700 dark:text-gray-300">
                Password
              </label>
              <div className="relative">
                <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type={showPw ? "text" : "password"}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setFieldErrors((p) => ({ ...p, password: undefined }));
                  }}
                  placeholder="••••••••"
                  className={`w-full rounded-xl border py-3 pl-10 pr-11 text-sm outline-none transition focus:ring-2 dark:bg-gray-800 dark:text-gray-100 ${
                    fieldErrors.password
                      ? "border-red-400 focus:ring-red-200 dark:border-red-600"
                      : "border-gray-200 focus:border-green-600 focus:ring-green-100 dark:border-gray-700"
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPw((p) => !p)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  tabIndex={-1}
                >
                  {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {fieldErrors.password && (
                <p className="mt-1.5 text-xs text-red-600 dark:text-red-400">{fieldErrors.password}</p>
              )}
              <PasswordStrength password={password} />
            </div>

            {/* Confirm Password */}
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-gray-700 dark:text-gray-300">
                Confirm Password
              </label>
              <div className="relative">
                <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type={showConfirmPw ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    setFieldErrors((p) => ({ ...p, confirmPassword: undefined }));
                  }}
                  placeholder="••••••••"
                  className={`w-full rounded-xl border py-3 pl-10 pr-11 text-sm outline-none transition focus:ring-2 dark:bg-gray-800 dark:text-gray-100 ${
                    fieldErrors.confirmPassword
                      ? "border-red-400 focus:ring-red-200 dark:border-red-600"
                      : "border-gray-200 focus:border-green-600 focus:ring-green-100 dark:border-gray-700"
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPw((p) => !p)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  tabIndex={-1}
                >
                  {showConfirmPw ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {fieldErrors.confirmPassword && (
                <p className="mt-1.5 text-xs text-red-600 dark:text-red-400">{fieldErrors.confirmPassword}</p>
              )}
            </div>

            {/* Role Selector */}
            <div>
              <label className="mb-2 flex items-center gap-2 text-xs font-semibold text-gray-700 dark:text-gray-300">
                <Shield size={14} />
                Select Your Role
              </label>
              <div className="grid grid-cols-2 gap-3">
                {ROLES.map((r) => (
                  <button
                    key={r.value}
                    type="button"
                    onClick={() => setRole(r.value)}
                    className={`rounded-xl border-2 p-4 text-left transition ${
                      role === r.value
                        ? "border-green-600 bg-green-50 dark:border-green-500 dark:bg-green-950/30"
                        : "border-gray-200 bg-white hover:border-gray-300 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800/50 dark:hover:border-gray-600"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <p className={`text-sm font-bold ${role === r.value ? "text-green-700 dark:text-green-400" : "text-gray-800 dark:text-gray-200"}`}>
                        {r.label}
                      </p>
                      {role === r.value && (
                        <div className="h-2.5 w-2.5 rounded-full bg-green-600 dark:bg-green-400" />
                      )}
                    </div>
                    <p className="mt-1 text-xs text-gray-500 dark:text-gray-400 leading-tight">
                      {r.description}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={loading || success}
              className="w-full rounded-xl bg-green-700 py-3 text-sm font-bold text-white shadow-xs transition hover:bg-green-800 disabled:opacity-60"
            >
              {loading ? "Creating account…" : "Create Account"}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-gray-500 dark:text-gray-400">
            Already have an account?{" "}
            <Link href="/login" className="font-semibold text-green-700 hover:underline dark:text-green-400">
              Sign in
            </Link>
          </p>
        </div>

        <p className="mt-6 text-center text-xs text-gray-400 dark:text-gray-600">
          © {new Date().getFullYear()} MarketHub. All rights reserved.
        </p>
      </div>
    </div>
  );
}

