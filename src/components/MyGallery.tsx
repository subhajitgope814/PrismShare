import React, { useState } from "react";
import { Eye, Trash2, Link2, Copy, Check, ShieldAlert, Lock, Unlock, Clock, Image as ImageIcon, Sparkles } from "lucide-react";
import { ImageItem } from "../types";

interface MyGalleryProps {
  images: ImageItem[];
  onDeleteImage: (id: string) => void;
  onPreviewImage: (id: string) => void;
}

export default function MyGallery({ images, onDeleteImage, onPreviewImage }: MyGalleryProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopyLink = (e: React.MouseEvent, id: string) => {
    e.stopPropagation(); // Avoid triggering card preview
    const link = `${window.location.origin}?sharedId=${id}`;
    navigator.clipboard.writeText(link);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  if (images.length === 0) {
    return (
      <div className="rounded-2xl border border-zinc-850 bg-zinc-950/40 p-10 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-500 mb-4">
          <ImageIcon className="h-6 w-6" />
        </div>
        <h4 className="font-display text-base font-semibold text-zinc-300">No Secured Images Yet</h4>
        <p className="mt-1 text-xs text-zinc-500 max-w-sm mx-auto">
          Your secure vault is empty. Convert an image into a secure shareable link using the upload module above.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-display text-lg font-semibold text-white">Your Secured Assets</h3>
        <span className="text-xs font-mono font-bold text-zinc-400 bg-zinc-900 border border-zinc-850 px-2.5 py-1 rounded-full">
          {images.length} Package{images.length !== 1 && "s"} Safe
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {images.map((img) => {
          const isCopied = copiedId === img.id;
          const isExpiredSet = !!img.expiresAt;
          
          return (
            <div
              key={img.id}
              onClick={() => onPreviewImage(img.id)}
              className="group relative flex flex-col overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/10 hover:border-zinc-700 transition-all cursor-pointer hover:shadow-lg shadow-black/40"
            >
              {/* Image thumbnail zone */}
              <div className="relative aspect-video w-full overflow-hidden bg-zinc-950">
                <img
                  src={img.base64Data}
                  alt={img.name}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  loading="lazy"
                />

                {/* Privacy Badge overlay */}
                <div className="absolute top-2 left-2 flex gap-1.5 flex-wrap">
                  {img.privacy === "public" && (
                    <span className="flex items-center gap-1 rounded bg-emerald-950/80 border border-emerald-900/50 px-2 py-0.5 text-[9px] font-semibold text-emerald-400 uppercase tracking-wider backdrop-blur-sm">
                      <Eye className="h-3 w-3" /> Public
                    </span>
                  )}
                  {img.privacy === "password" && (
                    <span className="flex items-center gap-1 rounded bg-yellow-950/80 border border-yellow-900/50 px-2 py-0.5 text-[9px] font-semibold text-yellow-400 uppercase tracking-wider backdrop-blur-sm">
                      <Lock className="h-3 w-3" /> Encrypted
                    </span>
                  )}
                  {img.privacy === "private" && (
                    <span className="flex items-center gap-1 rounded bg-red-950/80 border border-red-900/50 px-2 py-0.5 text-[9px] font-semibold text-red-400 uppercase tracking-wider backdrop-blur-sm">
                      <Trash2 className="h-3 w-3" /> Private
                    </span>
                  )}

                  {/* Self-destruction expiry countdown notification */}
                  {isExpiredSet && (
                    <span className="flex items-center gap-1 rounded bg-red-950/90 border border-red-900/80 px-2 py-0.5 text-[9px] font-semibold text-red-400 uppercase tracking-wider backdrop-blur-sm animate-pulse">
                      <Clock className="h-3 w-3" /> Self-Destruct Set
                    </span>
                  )}
                </div>

                {/* Views and Size overlay */}
                <div className="absolute bottom-2 right-2 flex items-center gap-1.5 rounded bg-zinc-950/80 px-2 py-0.5 text-[10px] text-zinc-300 font-mono backdrop-blur-sm">
                  <span>{img.size}</span>
                  <span className="text-zinc-500">|</span>
                  <span className="flex items-center gap-0.5">
                    <Eye className="h-3 w-3" /> {img.views}
                  </span>
                </div>
              </div>

              {/* Title & metadata content */}
              <div className="flex-1 p-3.5 space-y-1.5">
                <h4 className="font-sans text-sm font-semibold text-zinc-200 truncate group-hover:text-violet-400 transition-colors">
                  {img.name}
                </h4>
                <div className="flex items-center justify-between text-[11px] text-zinc-500">
                  <span>Created {new Date(img.createdAt).toLocaleDateString()}</span>
                  <span>by @{img.ownerName}</span>
                </div>
              </div>

              {/* Action Buttons overlay */}
              <div className="flex items-center gap-1 p-2 bg-zinc-950 border-t border-zinc-850/50">
                <button
                  type="button"
                  onClick={(e) => handleCopyLink(e, img.id)}
                  className={`flex-1 flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-semibold border transition-colors cursor-pointer ${
                    isCopied
                      ? "bg-emerald-950/20 border-emerald-900/50 text-emerald-400"
                      : "bg-zinc-900 border-zinc-800 hover:border-zinc-700 text-zinc-300 hover:text-white"
                  }`}
                >
                  {isCopied ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      <span>Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>Copy Link</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  title="Wipe Image Permanently"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (confirm("Are you sure you want to completely erase and destroy this image? This action cannot be undone.")) {
                      onDeleteImage(img.id);
                    }
                  }}
                  className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-900 border border-zinc-800 hover:border-red-900/50 hover:bg-red-950/20 text-zinc-500 hover:text-red-400 transition-colors cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
