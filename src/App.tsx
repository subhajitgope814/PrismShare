import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Shield, ShieldCheck, Lock, Eye, AlertCircle, RefreshCw, Sparkles, Image as ImageIcon, HelpCircle, X, Trash2 } from "lucide-react";
import { User, ImageItem, AuthResponse, APIResponse } from "./types";
import Navbar from "./components/Navbar";
import AuthCard from "./components/AuthCard";
import UploadZone from "./components/UploadZone";
import MyGallery from "./components/MyGallery";
import ImageViewer from "./components/ImageViewer";

export default function App() {
  const [token, setToken] = useState<string | null>(localStorage.getItem("prism_token"));
  const [user, setUser] = useState<User | null>(null);
  const [images, setImages] = useState<ImageItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [sharedId, setSharedId] = useState<string | null>(null);
  const [selectedPreview, setSelectedPreview] = useState<ImageItem | null>(null);

  // Parse URL search parameters to check if user has visited a shareable link
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const sharedParam = params.get("sharedId");
    if (sharedParam) {
      setSharedId(sharedParam);
    }
  }, []);

  // Fetch current user details if token exists
  const fetchUserAndImages = async (authToken: string) => {
    setLoading(true);
    try {
      // 1. Fetch user info
      const userRes = await fetch("/api/auth/me", {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      
      const userContentType = userRes.headers.get("content-type") || "";
      if (!userRes.ok || !userContentType.includes("application/json")) {
        handleLogout();
        setLoading(false);
        return;
      }

      const userData: APIResponse<User> = await userRes.json();

      if (userData.success && userData.data) {
        setUser(userData.data);

        // 2. Fetch images
        const imagesRes = await fetch("/api/images/my-images", {
          headers: { Authorization: `Bearer ${authToken}` }
        });
        const imgContentType = imagesRes.headers.get("content-type") || "";
        if (imagesRes.ok && imgContentType.includes("application/json")) {
          const imagesData: APIResponse<ImageItem[]> = await imagesRes.json();
          if (imagesData.success && imagesData.data) {
            setImages(imagesData.data);
          }
        }
      } else {
        // Clear stale session
        handleLogout();
      }
    } catch (err) {
      handleLogout();
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchUserAndImages(token);
    } else {
      setLoading(false);
    }
  }, [token]);

  const handleAuthSuccess = (authData: AuthResponse) => {
    localStorage.setItem("prism_token", authData.token);
    setToken(authData.token);
    setUser(authData.user);
  };

  const handleLogout = () => {
    localStorage.removeItem("prism_token");
    setToken(null);
    setUser(null);
    setImages([]);
  };

  const handleUploadSuccess = (newImage: ImageItem) => {
    setImages((prev) => [newImage, ...prev]);
  };

  const handleDeleteImage = async (id: string) => {
    if (!token) return;
    try {
      const response = await fetch(`/api/images/delete/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` }
      });
      const contentType = response.headers.get("content-type") || "";
      if (!response.ok || !contentType.includes("application/json")) {
        alert("Server error during deletion. Please try again.");
        return;
      }
      const resJson: APIResponse<any> = await response.json();

      if (resJson.success) {
        setImages((prev) => prev.filter((img) => img.id !== id));
        if (selectedPreview?.id === id) {
          setSelectedPreview(null);
        }
      } else {
        alert(resJson.message || "Deletion failed");
      }
    } catch (err) {
      console.log("Deletion issue encountered");
    }
  };

  const handleGoHome = () => {
    // Clear URL query parameters cleanly and return to dashboard
    window.history.pushState({}, document.title, window.location.pathname);
    setSharedId(null);
  };

  const handlePreviewImage = (id: string) => {
    const target = images.find((i) => i.id === id);
    if (target) {
      setSelectedPreview(target);
    }
  };

  if (loading) {
    return (
      <div className="flex h-screen w-screen flex-col items-center justify-center bg-zinc-950 text-white">
        <RefreshCw className="h-8 w-8 text-violet-500 animate-spin" />
        <p className="mt-4 text-sm text-zinc-400 font-sans font-medium">Decrypting security vault...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 font-sans selection:bg-violet-500/30 selection:text-violet-200">
      
      {/* GLOBAL SECURE NAVBAR */}
      <Navbar user={user} onLogout={handleLogout} onGoHome={handleGoHome} />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <AnimatePresence mode="wait">
          
          {/* VIEW STATE 1: VIEWING A SHARED LINK PORTAL */}
          {sharedId ? (
            <motion.div
              key="shared-viewer"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.4 }}
            >
              <ImageViewer sharedId={sharedId} onGoHome={handleGoHome} />
            </motion.div>
          ) : !token ? (
            
            /* VIEW STATE 2: ANONYMOUS AUTHENTICATION ENTRY */
            <motion.div
              key="auth-portal"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.3 }}
              className="flex min-h-[70vh] flex-col items-center justify-center"
            >
              <AuthCard onAuthSuccess={handleAuthSuccess} />
            </motion.div>
          ) : (
            
            /* VIEW STATE 3: FULLY SECURED CONSOLE/DASHBOARD */
            <motion.div
              key="secure-dashboard"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="space-y-8"
            >
              {/* HEADING WELCOME BANNER */}
              <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between rounded-2xl border border-zinc-850 bg-zinc-900/10 p-6 backdrop-blur-sm">
                <div>
                  <h2 className="font-display text-xl font-bold tracking-tight text-white sm:text-2xl flex items-center gap-2">
                    <Sparkles className="h-5 w-5 text-violet-400" />
                    Security Vault Console
                  </h2>
                  <p className="mt-1 text-sm text-zinc-400">
                    Welcome back, <span className="text-violet-400 font-semibold">@{user?.username}</span>. Drag or select images below to generate instant, auto-expiring links.
                  </p>
                </div>

                <div className="flex items-center gap-3.5 pt-4 md:pt-0 border-t border-zinc-800/60 md:border-0">
                  <div className="flex flex-col items-center justify-center px-4 py-2 bg-zinc-950 border border-zinc-850 rounded-xl">
                    <span className="text-[10px] text-zinc-500 uppercase font-semibold">Protected Images</span>
                    <span className="text-lg font-mono font-bold text-zinc-200">{images.length}</span>
                  </div>
                  <div className="flex flex-col items-center justify-center px-4 py-2 bg-zinc-950 border border-zinc-850 rounded-xl">
                    <span className="text-[10px] text-zinc-500 uppercase font-semibold">Security Integrity</span>
                    <span className="text-xs font-semibold text-emerald-400 flex items-center gap-1 mt-1">
                      <ShieldCheck className="h-3.5 w-3.5" /> 100% Ok
                    </span>
                  </div>
                </div>
              </div>

              {/* GRID INTERACTIVE WORKSPACE */}
              <div className="grid grid-cols-1 lg:grid-cols-5 gap-8 items-start">
                
                {/* UPLOAD PORTAL PANEL */}
                <div className="lg:col-span-2">
                  <UploadZone token={token} onUploadSuccess={handleUploadSuccess} />
                </div>

                {/* IMAGE DIRECTORY/GALLERY PANEL */}
                <div className="lg:col-span-3">
                  <MyGallery
                    images={images}
                    onDeleteImage={handleDeleteImage}
                    onPreviewImage={handlePreviewImage}
                  />
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* QUICK PREVIEW LIGHTBOX MODAL */}
      <AnimatePresence>
        {selectedPreview && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.95 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.95 }}
              className="relative max-w-3xl w-full rounded-2xl border border-zinc-800 bg-zinc-950 p-3 shadow-2xl flex flex-col"
            >
              {/* Close Button */}
              <button
                onClick={() => setSelectedPreview(null)}
                className="absolute top-4 right-4 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-zinc-900/80 border border-zinc-800 text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>

              <div className="overflow-hidden rounded-xl bg-zinc-900 max-h-[70vh] flex items-center justify-center">
                <img
                  src={selectedPreview.base64Data}
                  alt={selectedPreview.name}
                  className="max-h-[68vh] w-auto max-w-full object-contain"
                />
              </div>

              <div className="pt-3 px-2 flex items-center justify-between">
                <div>
                  <h4 className="font-sans text-sm font-semibold text-white truncate max-w-xs">{selectedPreview.name}</h4>
                  <p className="text-[11px] text-zinc-500 mt-0.5">
                    Privacy: <span className="text-violet-400 capitalize font-medium">{selectedPreview.privacy}</span> | Expiration: <span className="text-zinc-400">{selectedPreview.expiration}</span>
                  </p>
                </div>
                
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      const link = `${window.location.origin}?sharedId=${selectedPreview.id}`;
                      navigator.clipboard.writeText(link);
                      alert("Shareable decryption link copied to clipboard!");
                    }}
                    className="rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors cursor-pointer"
                  >
                    Copy Share Link
                  </button>
                  <button
                    onClick={() => {
                      if (confirm("Are you sure you want to completely erase and destroy this image? This action cannot be undone.")) {
                        handleDeleteImage(selectedPreview.id);
                      }
                    }}
                    className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-900 border border-zinc-800 hover:border-red-900/50 hover:bg-red-950/20 text-zinc-500 hover:text-red-400 transition-colors cursor-pointer"
                    title="Wipe Image Permanently"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
