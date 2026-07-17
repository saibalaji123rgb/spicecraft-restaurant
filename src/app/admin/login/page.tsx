"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { ChefHat, Lock, User, AlertCircle, Loader2 } from "lucide-react";

export default function AdminLoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // If already logged in, redirect directly to admin
    const isLoggedIn = localStorage.getItem("spicecraft_admin_logged_in") === "true";
    if (isLoggedIn) {
      router.push("/admin");
    }
  }, [router]);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    // Mock validation
    setTimeout(() => {
      if (username === "admin" && password === "admin123") {
        localStorage.setItem("spicecraft_admin_logged_in", "true");
        router.push("/admin");
      } else {
        setError("Invalid username or password. Please try again.");
        setLoading(false);
      }
    }, 800);
  };

  return (
    <div className="flex-1 min-h-[calc(100vh-4rem)] flex items-center justify-center bg-slate-50 dark:bg-slate-950/20 px-4 py-12 relative overflow-hidden">
      {/* Decorative Blur Backgrounds */}
      <div className="absolute w-96 h-96 bg-orange-500/10 rounded-full blur-3xl -top-20 -left-20" />
      <div className="absolute w-96 h-96 bg-amber-500/10 rounded-full blur-3xl -bottom-20 -right-20" />

      {/* Login Card */}
      <div className="relative w-full max-w-md bg-card border border-border/40 rounded-3xl p-8 shadow-2xl glass animate-scale-up">
        <div className="text-center space-y-3 mb-8">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-orange-500 to-amber-400 flex items-center justify-center shadow-lg shadow-orange-500/20 mx-auto">
            <ChefHat className="w-7 h-7 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-black tracking-tight bg-gradient-to-r from-orange-500 via-amber-500 to-yellow-500 bg-clip-text text-transparent">
              SpiceCraft Admin
            </h1>
            <p className="text-xs text-muted-foreground mt-1">
              Please sign in with your administrator credentials
            </p>
          </div>
        </div>

        <form onSubmit={handleLogin} className="space-y-5">
          {error && (
            <div className="p-3.5 bg-destructive/10 border border-destructive/20 text-destructive text-xs font-bold rounded-2xl flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Username */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase text-muted-foreground">Username</label>
            <div className="relative flex items-center bg-muted/30 border border-border rounded-xl focus-within:border-primary transition-colors">
              <User className="w-4 h-4 text-muted-foreground absolute left-4" />
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full bg-transparent pl-11 pr-4 py-2.5 outline-none text-sm text-foreground placeholder:text-muted-foreground"
                placeholder="e.g. admin"
              />
            </div>
          </div>

          {/* Password */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase text-muted-foreground">Password</label>
            <div className="relative flex items-center bg-muted/30 border border-border rounded-xl focus-within:border-primary transition-colors">
              <Lock className="w-4 h-4 text-muted-foreground absolute left-4" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-transparent pl-11 pr-4 py-2.5 outline-none text-sm text-foreground placeholder:text-muted-foreground"
                placeholder="••••••••"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 bg-primary hover:bg-primary-hover text-white text-sm font-bold h-12 rounded-xl transition-all shadow-lg shadow-orange-500/10 disabled:opacity-50 active:scale-[0.98]"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Authenticating...
              </>
            ) : (
              "Sign In to Dashboard"
            )}
          </button>
        </form>

        {/* Admin Login Secure Shell */}
      </div>
    </div>
  );
}
