import React from "react";
import { LogOut, Shield, ShieldCheck, User as UserIcon } from "lucide-react";
import { User } from "../types";

interface NavbarProps {
  user: User | null;
  onLogout: () => void;
  onGoHome: () => void;
}

export default function Navbar({ user, onLogout, onGoHome }: NavbarProps) {
  return (
    <header className="sticky top-0 z-40 w-full border-b border-zinc-800 bg-zinc-950/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Logo / Title */}
        <button
          onClick={onGoHome}
          className="flex items-center gap-2 text-left cursor-pointer transition-opacity hover:opacity-90"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-600 text-white shadow-lg shadow-violet-500/20">
            <Shield className="h-5 w-5" />
          </div>
          <div>
            <h1 className="font-display text-lg font-bold tracking-tight text-white sm:text-xl">
              Prism<span className="text-violet-400">Share</span>
            </h1>
            <p className="font-sans text-[10px] text-zinc-400">Secure & Private Image Sharing</p>
          </div>
        </button>

        {/* User Stats / Actions */}
        <div className="flex items-center gap-4">
          {user ? (
            <>
              <div className="hidden sm:flex items-center gap-2 rounded-lg bg-zinc-900 px-3 py-1.5 border border-zinc-800">
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
                <span className="font-sans text-xs text-zinc-300">Privacy Active</span>
              </div>
              
              <div className="flex items-center gap-3">
                <div className="flex flex-col items-end">
                  <span className="font-sans text-xs font-medium text-zinc-200">
                    {user.username}
                  </span>
                  <span className="font-sans text-[10px] text-zinc-500">
                    {user.email}
                  </span>
                </div>
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-800 border border-zinc-700 text-zinc-300">
                  <UserIcon className="h-4 w-4" />
                </div>
                
                <button
                  onClick={onLogout}
                  title="Logout"
                  className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-900 hover:bg-red-950 border border-zinc-800 hover:border-red-900 text-zinc-400 hover:text-red-400 transition-colors cursor-pointer"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            </>
          ) : (
            <div className="flex items-center gap-2 rounded-lg bg-zinc-900 px-3 py-1.5 border border-zinc-800">
              <span className="flex h-2 w-2 rounded-full bg-yellow-500 animate-pulse"></span>
              <span className="font-sans text-xs text-zinc-400">Viewing Shared Content</span>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
