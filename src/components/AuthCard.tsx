import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Mail, Lock, User as UserIcon, Shield, ArrowRight, CheckCircle2, AlertCircle, Key, RefreshCw } from "lucide-react";
import { AuthResponse } from "../types";

interface AuthCardProps {
  onAuthSuccess: (authData: AuthResponse) => void;
}

type AuthMode = "login" | "signup" | "forgot";

export default function AuthCard({ onAuthSuccess }: AuthCardProps) {
  const [mode, setMode] = useState<AuthMode>("login");
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const resetFields = () => {
    setError(null);
    setSuccess(null);
    setEmail("");
    setUsername("");
    setPassword("");
    setConfirmPassword("");
    setNewPassword("");
  };

  const handleModeChange = (newMode: AuthMode) => {
    resetFields();
    setMode(newMode);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setLoading(true);

    try {
      if (mode === "login") {
        const response = await fetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password })
        });
        const contentType = response.headers.get("content-type") || "";
        if (!contentType.includes("application/json")) {
          throw new Error("Server communication error. Please try again.");
        }
        const resJson = await response.json();
        if (!resJson.success) {
          throw new Error(resJson.message || "Invalid login credentials");
        }
        setSuccess("Success! Logging you in...");
        setTimeout(() => {
          onAuthSuccess(resJson.data);
        }, 800);

      } else if (mode === "signup") {
        if (password !== confirmPassword) {
          throw new Error("Passwords do not match");
        }
        if (password.length < 6) {
          throw new Error("Password must be at least 6 characters long");
        }

        const response = await fetch("/api/auth/signup", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, username, password })
        });
        const contentType = response.headers.get("content-type") || "";
        if (!contentType.includes("application/json")) {
          throw new Error("Server communication error. Please try again.");
        }
        const resJson = await response.json();
        if (!resJson.success) {
          throw new Error(resJson.message || "Signup failed");
        }
        setSuccess("Success! Welcome aboard.");
        setTimeout(() => {
          onAuthSuccess(resJson.data);
        }, 800);

      } else if (mode === "forgot") {
        if (!email || !newPassword) {
          throw new Error("Please fill in both email and your new password.");
        }
        const response = await fetch("/api/auth/forgot-password", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, newPassword })
        });
        const contentType = response.headers.get("content-type") || "";
        if (!contentType.includes("application/json")) {
          throw new Error("Server communication error. Please try again.");
        }
        const resJson = await response.json();
        if (!resJson.success) {
          throw new Error(resJson.message || "Password reset failed");
        }
        setSuccess(resJson.message || "Password updated successfully!");
        setTimeout(() => {
          setMode("login");
          resetFields();
        }, 2000);
      }
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md">
      {/* Title block */}
      <div className="mb-6 text-center">
        <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-600/10 text-violet-400 mb-3 border border-violet-500/20">
          <Shield className="h-6 w-6 animate-pulse" />
        </div>
        <h2 className="font-display text-2xl font-bold tracking-tight text-white">
          {mode === "login" && "Welcome Back"}
          {mode === "signup" && "Create Private Vault"}
          {mode === "forgot" && "Reset Password"}
        </h2>
        <p className="mt-1.5 font-sans text-sm text-zinc-400">
          {mode === "login" && "Access your secured and self-destructing images"}
          {mode === "signup" && "Sign up to begin uploading with military-grade privacy"}
          {mode === "forgot" && "Set a new password instantly to regain access"}
        </p>
      </div>

      {/* Main Form container */}
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-6 shadow-xl backdrop-blur-sm sm:p-8">
        <form onSubmit={handleSubmit} className="space-y-4">
          <AnimatePresence mode="wait">
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="flex items-center gap-2.5 rounded-lg bg-red-950/40 border border-red-900/50 p-3 text-xs text-red-400"
              >
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </motion.div>
            )}

            {success && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="flex items-center gap-2.5 rounded-lg bg-emerald-950/40 border border-emerald-900/50 p-3 text-xs text-emerald-400"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{success}</span>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Email input (used in all modes) */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-zinc-400">Email Address</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-zinc-500">
                <Mail className="h-4 w-4" />
              </span>
              <input
                type="email"
                required
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950 py-2.5 pl-10 pr-4 text-sm text-white placeholder-zinc-600 outline-none transition-colors focus:border-violet-500 focus:ring-1 focus:ring-violet-500"
              />
            </div>
          </div>

          {/* Username input (only in signup mode) */}
          {mode === "signup" && (
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-zinc-400">Username</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-zinc-500">
                  <UserIcon className="h-4 w-4" />
                </span>
                <input
                  type="text"
                  required
                  placeholder="john_doe"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 py-2.5 pl-10 pr-4 text-sm text-white placeholder-zinc-600 outline-none transition-colors focus:border-violet-500 focus:ring-1 focus:ring-violet-500"
                />
              </div>
            </div>
          )}

          {/* Password input (only in login/signup modes) */}
          {mode !== "forgot" && (
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-zinc-400">Password</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-zinc-500">
                  <Lock className="h-4 w-4" />
                </span>
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 py-2.5 pl-10 pr-4 text-sm text-white placeholder-zinc-600 outline-none transition-colors focus:border-violet-500 focus:ring-1 focus:ring-violet-500"
                />
              </div>
            </div>
          )}

          {/* Password Confirm input (only in signup mode) */}
          {mode === "signup" && (
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-zinc-400">Confirm Password</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-zinc-500">
                  <Lock className="h-4 w-4" />
                </span>
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 py-2.5 pl-10 pr-4 text-sm text-white placeholder-zinc-600 outline-none transition-colors focus:border-violet-500 focus:ring-1 focus:ring-violet-500"
                />
              </div>
            </div>
          )}

          {/* New Password input (only in forgot password mode) */}
          {mode === "forgot" && (
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-zinc-400">New Password</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-zinc-500">
                  <Key className="h-4 w-4" />
                </span>
                <input
                  type="password"
                  required
                  placeholder="Minimum 6 characters"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 py-2.5 pl-10 pr-4 text-sm text-white placeholder-zinc-600 outline-none transition-colors focus:border-violet-500 focus:ring-1 focus:ring-violet-500"
                />
              </div>
            </div>
          )}

          {/* Bottom links and Submit button */}
          <div className="pt-2 flex flex-col gap-3">
            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-violet-600 hover:bg-violet-500 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-violet-500/10 transition-colors disabled:opacity-50 cursor-pointer"
            >
              {loading ? (
                <RefreshCw className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  {mode === "login" && "Unlock Vault"}
                  {mode === "signup" && "Create Account"}
                  {mode === "forgot" && "Reset Password Now"}
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>

            {/* Simulated Toggle Helpers */}
            <div className="flex flex-wrap items-center justify-between text-xs text-zinc-400">
              {mode === "login" ? (
                <>
                  <button
                    type="button"
                    onClick={() => handleModeChange("forgot")}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    Forgot password?
                  </button>
                  <button
                    type="button"
                    onClick={() => handleModeChange("signup")}
                    className="font-semibold text-violet-400 hover:text-violet-300 transition-colors cursor-pointer"
                  >
                    Create account
                  </button>
                </>
              ) : mode === "signup" ? (
                <>
                  <span>Already have an account?</span>
                  <button
                    type="button"
                    onClick={() => handleModeChange("login")}
                    className="font-semibold text-violet-400 hover:text-violet-300 transition-colors cursor-pointer"
                  >
                    Log In
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => handleModeChange("login")}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    Back to Log In
                  </button>
                  <button
                    type="button"
                    onClick={() => handleModeChange("signup")}
                    className="font-semibold text-violet-400 hover:text-violet-300 transition-colors cursor-pointer"
                  >
                    Create account
                  </button>
                </>
              )}
            </div>
          </div>
        </form>
      </div>

      {/* Demo helper badge */}
      {mode === "login" && (
        <div className="mt-4 rounded-xl border border-zinc-800 bg-zinc-950 p-3.5 text-center">
          <p className="font-sans text-xs text-zinc-400">
            💡 <strong className="text-zinc-200">Test Account Preloaded:</strong>
          </p>
          <p className="mt-1 font-mono text-[11px] text-zinc-400">
            Email: <span className="text-violet-400">demo@example.com</span> / Password: <span className="text-violet-400">password123</span>
          </p>
        </div>
      )}
    </div>
  );
}
