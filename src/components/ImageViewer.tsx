import React, { useState, useEffect } from "react";
import { ShieldAlert, Lock, Unlock, Clock, Eye, Download, ShieldCheck, ArrowLeft, RefreshCw, Calendar, Sparkles } from "lucide-react";
import { ImageItem } from "../types";

interface ImageViewerProps {
  sharedId: string;
  onGoHome: () => void;
}

export default function ImageViewer({ sharedId, onGoHome }: ImageViewerProps) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [image, setImage] = useState<ImageItem | null>(null);
  const [isLocked, setIsLocked] = useState(false);
  const [password, setPassword] = useState("");
  const [submitLoading, setSubmitLoading] = useState(false);
  const [timeLeft, setTimeLeft] = useState<string | null>(null);

  const fetchImageMeta = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`/api/images/public/${sharedId}`);
      const contentType = response.headers.get("content-type") || "";
      if (!contentType.includes("application/json")) {
        throw new Error("This secure package is currently unavailable.");
      }
      const resJson = await response.json();

      if (!response.ok || !resJson.success) {
        throw new Error(resJson.message || "Failed to load image");
      }

      const imgData = resJson.data;
      setImage(imgData);

      if (imgData.isLocked) {
        setIsLocked(true);
      } else {
        setIsLocked(false);
      }
    } catch (err: any) {
      setError(err.message || "This secure package is unavailable or has expired.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchImageMeta();
  }, [sharedId]);

  // Live countdown timer for self-destruction
  useEffect(() => {
    if (!image || !image.expiresAt) {
      setTimeLeft(null);
      return;
    }

    const interval = setInterval(() => {
      const remaining = image.expiresAt! - Date.now();
      if (remaining <= 0) {
        setTimeLeft("Expired / Safely Destroyed");
        setError("This image has reached its expiration time and has been deleted from the servers.");
        setImage(null);
        clearInterval(interval);
      } else {
        const mins = Math.floor(remaining / 60000);
        const secs = Math.floor((remaining % 60000) / 1000);
        setTimeLeft(`${mins}m ${secs}s`);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [image]);

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password) return;

    setSubmitLoading(true);
    setError(null);

    try {
      const response = await fetch(`/api/images/verify-password/${sharedId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password })
      });

      const contentType = response.headers.get("content-type") || "";
      if (!contentType.includes("application/json")) {
        throw new Error("Server communication error verifying password.");
      }

      const resJson = await response.json();

      if (!response.ok || !resJson.success) {
        throw new Error(resJson.message || "Incorrect password. Decryption failed.");
      }

      setImage(resJson.data);
      setIsLocked(false);
    } catch (err: any) {
      setError(err.message || "Access denied.");
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleDownload = () => {
    if (!image || !image.base64Data) return;
    
    const link = document.createElement("a");
    link.href = image.base64Data;
    link.download = image.name;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh]">
        <RefreshCw className="h-8 w-8 text-violet-500 animate-spin" />
        <p className="mt-4 text-sm text-zinc-400 font-sans">Decrypting shareable package...</p>
      </div>
    );
  }

  // Wiped / Self-Destructed state representation
  if (error && !image) {
    return (
      <div className="mx-auto max-w-md rounded-2xl border border-red-900/40 bg-red-950/5 p-6 text-center backdrop-blur-sm">
        <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-red-600/10 text-red-400 mb-4 border border-red-500/20">
          <ShieldAlert className="h-6 w-6" />
        </div>
        <h3 className="font-display text-lg font-bold text-white">Content Expired / Self-Destructed</h3>
        <p className="mt-2 text-xs text-zinc-400 leading-relaxed">
          {error} To protect user privacy, metadata and associated binary payloads are completely wiped from our system once expiration triggers or owner removes access.
        </p>
        <button
          onClick={onGoHome}
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 hover:border-zinc-700 px-4 py-2 text-xs font-medium text-white transition-colors cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Go back to App</span>
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-6">
      <button
        onClick={onGoHome}
        className="mb-6 inline-flex items-center gap-2 text-zinc-400 hover:text-white text-xs font-semibold cursor-pointer transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Return to Vault Home</span>
      </button>

      {/* ERROR BANNER FOR LOCKED SESSIONS */}
      {error && (
        <div className="mb-4 flex items-center gap-2 rounded-xl bg-red-950/40 border border-red-900/40 p-3.5 text-xs text-red-400 animate-shake">
          <ShieldAlert className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* PASSWORD PROTECTION CHALLENGE VIEW */}
      {isLocked ? (
        <div className="mx-auto max-w-md rounded-2xl border border-zinc-800 bg-zinc-900/40 p-6 shadow-xl backdrop-blur-sm sm:p-8 text-center">
          <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-yellow-500/10 text-yellow-500 mb-4 border border-yellow-500/20">
            <Lock className="h-6 w-6 animate-pulse" />
          </div>
          <h3 className="font-display text-xl font-bold text-white">Decryption Key Required</h3>
          <p className="mt-1.5 text-xs text-zinc-400">
            This image is encrypted and password-protected by owner <strong className="text-zinc-300">@{image?.ownerName}</strong>.
          </p>

          <form onSubmit={handlePasswordSubmit} className="mt-6 space-y-4">
            <div className="space-y-1.5 text-left">
              <label className="text-[10px] font-semibold text-zinc-400 uppercase tracking-wider">Passcode</label>
              <input
                type="password"
                required
                placeholder="Enter access passcode to decrypt"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950 py-2.5 px-4 text-sm text-center text-white placeholder-zinc-700 outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500"
              />
            </div>

            <button
              type="submit"
              disabled={submitLoading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-violet-600 hover:bg-violet-500 px-4 py-2.5 text-sm font-semibold text-white shadow-lg transition-colors disabled:opacity-50 cursor-pointer"
            >
              {submitLoading ? (
                <RefreshCw className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  <Unlock className="h-4 w-4" />
                  <span>Decrypt Image</span>
                </>
              )}
            </button>
          </form>

          <p className="mt-4 text-[10px] text-zinc-500 italic">
            💡 For testing purposes, if you are checking the demo password locked image, the passcode is <span className="font-mono text-violet-400">pass</span>.
          </p>
        </div>
      ) : (
        /* SUCCESS PORTAL: DECRYPTED IMAGE READY FOR VIEWING */
        image && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left: The Decrypted Image Stage */}
            <div className="lg:col-span-2 space-y-4">
              <div className="group relative overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950 p-2 flex items-center justify-center min-h-[300px] max-h-[600px] shadow-2xl">
                <img
                  src={image.base64Data}
                  alt={image.name}
                  className="rounded-xl max-h-[580px] w-auto max-w-full object-contain transition-transform group-hover:scale-[1.01] duration-500"
                />

                <div className="absolute top-4 left-4 flex items-center gap-1.5 rounded-lg bg-zinc-950/80 border border-zinc-800 px-3 py-1.5 backdrop-blur-sm text-[10px] text-emerald-400 font-semibold uppercase tracking-wider">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                  <span>Securely Decrypted</span>
                </div>
              </div>
            </div>

            {/* Right: Security Metadata Pane */}
            <div className="space-y-4">
              <div className="rounded-2xl border border-zinc-800 bg-zinc-900/20 p-5 space-y-4 backdrop-blur-sm">
                <div>
                  <h3 className="font-display text-lg font-bold text-white break-words">{image.name}</h3>
                  <p className="text-xs text-zinc-400 mt-1 font-sans">
                    Uploaded by <span className="text-violet-400 font-medium">@{image.ownerName}</span>
                  </p>
                </div>

                <hr className="border-zinc-850" />

                {/* Privacy Policies Info */}
                <div className="space-y-3">
                  <h4 className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">Active Privacy Policies</h4>

                  <div className="space-y-2">
                    {/* Expiration lifespan tag */}
                    {image.expiresAt ? (
                      <div className="flex items-center justify-between rounded-lg bg-red-950/20 border border-red-900/30 p-2.5">
                        <div className="flex items-center gap-2">
                          <Clock className="h-4 w-4 text-red-400" />
                          <div>
                            <p className="text-[11px] font-semibold text-red-400">Time-to-Live</p>
                            <p className="text-[10px] text-zinc-500">Auto-delete lifetimer</p>
                          </div>
                        </div>
                        <span className="font-mono text-xs font-bold text-red-400 bg-red-950/60 px-2 py-0.5 rounded border border-red-900/50">
                          {timeLeft || "calculating..."}
                        </span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 rounded-lg bg-zinc-950 border border-zinc-850 p-2.5">
                        <Clock className="h-4 w-4 text-zinc-500" />
                        <div>
                          <p className="text-[11px] font-semibold text-zinc-300">Immortal Status</p>
                          <p className="text-[10px] text-zinc-500">No expiration timer set</p>
                        </div>
                      </div>
                    )}

                    {/* Security policy lock indicator */}
                    <div className="flex items-center gap-2 rounded-lg bg-zinc-950 border border-zinc-850 p-2.5">
                      <Unlock className="h-4 w-4 text-emerald-400" />
                      <div>
                        <p className="text-[11px] font-semibold text-zinc-300">
                          {image.privacy === "password" ? "Decrypted Password-Lock" : "Public Link Access"}
                        </p>
                        <p className="text-[10px] text-zinc-500">
                          {image.privacy === "password" ? "Authenticated via password" : "Accessible with link"}
                        </p>
                      </div>
                    </div>

                    {/* Stats */}
                    <div className="grid grid-cols-2 gap-2 text-center pt-1">
                      <div className="bg-zinc-950 border border-zinc-850 rounded-lg p-2">
                        <span className="block text-[10px] text-zinc-500 uppercase font-semibold">Decryption Size</span>
                        <span className="text-xs font-mono font-bold text-zinc-300">{image.size}</span>
                      </div>
                      <div className="bg-zinc-950 border border-zinc-850 rounded-lg p-2 flex flex-col justify-center items-center">
                        <span className="block text-[10px] text-zinc-500 uppercase font-semibold">Total Views</span>
                        <span className="text-xs font-mono font-bold text-zinc-300 flex items-center gap-1">
                          <Eye className="h-3 w-3" /> {image.views}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <hr className="border-zinc-850" />

                {/* Actions */}
                <div className="space-y-2">
                  <button
                    onClick={handleDownload}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-violet-600 hover:bg-violet-500 px-4 py-2.5 text-xs font-semibold text-white shadow-lg transition-colors cursor-pointer"
                  >
                    <Download className="h-4 w-4" />
                    <span>Download Raw Binary</span>
                  </button>

                  <div className="rounded-xl border border-zinc-800/80 bg-zinc-950 p-3 text-center">
                    <p className="text-[10px] text-zinc-500 leading-normal font-sans">
                      🔒 This download links directly to the sandboxed in-memory payload. To maintain strict privacy, do not share the link unless you want viewers to access it.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )
      )}
    </div>
  );
}
