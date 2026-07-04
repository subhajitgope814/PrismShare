import React, { useState, useRef } from "react";
import { Upload, ShieldAlert, Clock, Eye, Lock, Copy, Check, FileImage, ShieldCheck } from "lucide-react";
import { ImageItem, PrivacyType, ExpirationType, APIResponse } from "../types";

interface UploadZoneProps {
  token: string;
  onUploadSuccess: (newImage: ImageItem) => void;
}

export default function UploadZone({ token, onUploadSuccess }: UploadZoneProps) {
  const [dragActive, setDragActive] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [base64Data, setBase64Data] = useState<string | null>(null);
  const [privacy, setPrivacy] = useState<PrivacyType>("public");
  const [password, setPassword] = useState("");
  const [expiration, setExpiration] = useState<ExpirationType>("never");
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [shareableLink, setShareableLink] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Helper: Format file size
  const formatBytes = (bytes: number, decimals = 1) => {
    if (!bytes) return "0 Bytes";
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ["Bytes", "KB", "MB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + " " + sizes[i];
  };

  // Process file upload input
  const processFile = (file: File) => {
    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image file (PNG, JPG, WEBP, etc.)");
      return;
    }
    setError(null);
    setSelectedFile(file);
    setShareableLink(null);

    // Generate preview
    const objectUrl = URL.createObjectURL(file);
    setPreviewUrl(objectUrl);

    // Convert to Base64 for upload
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onloadend = () => {
      setBase64Data(reader.result as string);
    };
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  const onButtonClick = () => {
    fileInputRef.current?.click();
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile || !base64Data) {
      setError("Please choose or drag an image first.");
      return;
    }

    if (privacy === "password" && !password) {
      setError("Please set a password for password-protected sharing.");
      return;
    }

    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const response = await fetch("/api/images/upload", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({
          name: selectedFile.name,
          base64Data,
          privacy,
          password: privacy === "password" ? password : null,
          expiration,
          size: formatBytes(selectedFile.size)
        })
      });

      const contentType = response.headers.get("content-type") || "";
      if (!response.ok || !contentType.includes("application/json")) {
        throw new Error("Server error during upload. Please ensure server is running.");
      }

      const resJson: APIResponse<ImageItem> = await response.json();

      if (!resJson.success || !resJson.data) {
        throw new Error(resJson.message || "Upload failed");
      }

      setSuccess("Image encrypted and uploaded successfully!");
      onUploadSuccess(resJson.data);

      // Generate the viewable shareable link using the current URL origin
      const currentOrigin = window.location.origin;
      const viewLink = `${currentOrigin}?sharedId=${resJson.data.id}`;
      setShareableLink(viewLink);

      // Reset file selection fields but keep the completed view
      setSelectedFile(null);
      setPreviewUrl(null);
      setBase64Data(null);
      setPassword("");
    } catch (err: any) {
      setError(err.message || "An error occurred during upload.");
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = () => {
    if (!shareableLink) return;
    navigator.clipboard.writeText(shareableLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-900/20 p-6 backdrop-blur-sm">
      <h3 className="font-display text-lg font-semibold text-white mb-4">Secure Upload Port</h3>
      
      {error && (
        <div className="mb-4 flex items-center gap-2 rounded-xl bg-red-950/40 border border-red-900/40 p-3.5 text-xs text-red-400">
          <ShieldAlert className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="mb-4 flex items-center gap-2 rounded-xl bg-emerald-950/40 border border-emerald-900/40 p-3.5 text-xs text-emerald-400">
          <ShieldCheck className="h-4 w-4 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {/* Shareable Link Result Card */}
      {shareableLink && (
        <div className="mb-6 rounded-xl border border-violet-800/40 bg-violet-950/10 p-4 animate-fade-in">
          <p className="text-xs font-semibold text-violet-400 uppercase tracking-wider mb-2">⚡ Shareable Decryption Link Created</p>
          <div className="flex gap-2">
            <input
              type="text"
              readOnly
              value={shareableLink}
              className="flex-1 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-300 outline-none focus:border-violet-500"
            />
            <button
              onClick={copyToClipboard}
              className="flex items-center gap-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 px-3.5 text-xs font-medium text-white transition-colors cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>
          <p className="mt-2 text-[11px] text-zinc-500 font-sans">
            This link automatically enforces your set privacy policies, password protection, and self-destruction rules.
          </p>
        </div>
      )}

      <form onSubmit={handleUploadSubmit} className="space-y-5">
        {/* Upload Drop Zone */}
        {!previewUrl ? (
          <div
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
            onClick={onButtonClick}
            className={`group relative flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-10 text-center transition-all cursor-pointer ${
              dragActive
                ? "border-violet-500 bg-violet-950/20"
                : "border-zinc-800 bg-zinc-950 hover:border-zinc-700 hover:bg-zinc-900/40"
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              onChange={handleFileChange}
              accept="image/*"
              className="hidden"
            />
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-zinc-900 text-zinc-400 group-hover:text-violet-400 transition-colors border border-zinc-800">
              <Upload className="h-6 w-6" />
            </div>
            <p className="mt-3 text-sm font-medium text-zinc-200">
              Drag & drop image, or <span className="text-violet-400 underline decoration-violet-500/50">browse files</span>
            </p>
            <p className="mt-1 text-xs text-zinc-500">Supports PNG, JPG, JPEG, WEBP or GIF (max 10MB)</p>
          </div>
        ) : (
          <div className="relative rounded-xl border border-zinc-800 bg-zinc-950 p-4">
            <div className="flex items-start gap-4">
              <div className="relative h-20 w-20 overflow-hidden rounded-lg border border-zinc-800 bg-zinc-900 flex items-center justify-center">
                <img
                  src={previewUrl}
                  alt="Preview"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-zinc-200 truncate">{selectedFile?.name}</p>
                <p className="text-xs text-zinc-500 mt-0.5">{selectedFile && formatBytes(selectedFile.size)}</p>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedFile(null);
                    setPreviewUrl(null);
                    setBase64Data(null);
                  }}
                  className="mt-2 text-xs font-medium text-red-400 hover:text-red-300 transition-colors cursor-pointer"
                >
                  Remove image
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Security / Privacy Options Block */}
        <div className="rounded-xl border border-zinc-800/80 bg-zinc-950 p-4 space-y-4">
          <h4 className="text-xs font-semibold text-zinc-400 uppercase tracking-wider flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-violet-400" />
            Privacy & Decryption Policy
          </h4>

          {/* Privacy Choice Grid */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            {/* Public */}
            <label
              className={`flex flex-col p-3 rounded-lg border transition-all cursor-pointer ${
                privacy === "public"
                  ? "border-violet-600 bg-violet-950/10 text-white"
                  : "border-zinc-800 bg-zinc-900/20 text-zinc-400 hover:border-zinc-700"
              }`}
            >
              <input
                type="radio"
                name="privacy"
                value="public"
                checked={privacy === "public"}
                onChange={() => setPrivacy("public")}
                className="sr-only"
              />
              <span className="flex items-center gap-1.5 text-xs font-semibold">
                <Eye className="h-3.5 w-3.5 text-violet-400" />
                Public Link
              </span>
              <span className="text-[10px] text-zinc-500 mt-1 leading-relaxed">
                Anyone with the decryption link can instantly view.
              </span>
            </label>

            {/* Password Protected */}
            <label
              className={`flex flex-col p-3 rounded-lg border transition-all cursor-pointer ${
                privacy === "password"
                  ? "border-violet-600 bg-violet-950/10 text-white"
                  : "border-zinc-800 bg-zinc-900/20 text-zinc-400 hover:border-zinc-700"
              }`}
            >
              <input
                type="radio"
                name="privacy"
                value="password"
                checked={privacy === "password"}
                onChange={() => setPrivacy("password")}
                className="sr-only"
              />
              <span className="flex items-center gap-1.5 text-xs font-semibold">
                <Lock className="h-3.5 w-3.5 text-yellow-500" />
                Password Lock
              </span>
              <span className="text-[10px] text-zinc-500 mt-1 leading-relaxed">
                Viewer must enter the secret password to decrypt.
              </span>
            </label>

            {/* Fully Private */}
            <label
              className={`flex flex-col p-3 rounded-lg border transition-all cursor-pointer ${
                privacy === "private"
                  ? "border-violet-600 bg-violet-950/10 text-white"
                  : "border-zinc-800 bg-zinc-900/20 text-zinc-400 hover:border-zinc-700"
              }`}
            >
              <input
                type="radio"
                name="privacy"
                value="private"
                checked={privacy === "private"}
                onChange={() => setPrivacy("private")}
                className="sr-only"
              />
              <span className="flex items-center gap-1.5 text-xs font-semibold">
                <FileImage className="h-3.5 w-3.5 text-red-400" />
                Fully Private
              </span>
              <span className="text-[10px] text-zinc-500 mt-1 leading-relaxed">
                Only visible inside your account page. No sharing.
              </span>
            </label>
          </div>

          {/* Conditional Password Input */}
          {privacy === "password" && (
            <div className="space-y-1.5 animate-fade-in">
              <label className="text-xs font-medium text-zinc-400">Decryption Password</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-zinc-500">
                  <Lock className="h-4 w-4" />
                </span>
                <input
                  type="text"
                  required
                  placeholder="Enter custom access password (e.g. secret123)"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 px-9 text-xs text-white placeholder-zinc-600 outline-none focus:border-violet-500"
                />
              </div>
            </div>
          )}

          {/* Self Destruct Options */}
          <div className="space-y-2 pt-2 border-t border-zinc-900">
            <label className="text-xs font-medium text-zinc-400 flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-zinc-500" />
              Self-Destruct Timer (Expiration)
            </label>
            <div className="grid grid-cols-4 gap-2">
              {[
                { value: "never", label: "Never" },
                { value: "5m", label: "5 Min (Test)" },
                { value: "1h", label: "1 Hour" },
                { value: "24h", label: "24 Hours" }
              ].map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setExpiration(opt.value as ExpirationType)}
                  className={`py-1.5 px-2 rounded-lg text-[11px] font-medium border transition-colors cursor-pointer ${
                    expiration === opt.value
                      ? "border-violet-600 bg-violet-950/20 text-white"
                      : "border-zinc-800 bg-zinc-900/10 text-zinc-400 hover:bg-zinc-900/40"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <p className="text-[10px] text-zinc-500 italic">
              Once expired, the image metadata and server-side payload will be permanently wiped out from storage.
            </p>
          </div>
        </div>

        {/* Submit Upload Button */}
        <button
          type="submit"
          disabled={loading || !selectedFile}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-violet-600 hover:bg-violet-500 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-violet-500/10 transition-colors disabled:opacity-50 cursor-pointer"
        >
          {loading ? (
            <div className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" />
          ) : (
            <>
              <Upload className="h-4 w-4" />
              <span>Encrypt & Secure Image</span>
            </>
          )}
        </button>
      </form>
    </div>
  );
}
