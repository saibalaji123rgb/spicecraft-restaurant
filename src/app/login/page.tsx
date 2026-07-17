"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { loginUser, getCurrentUser } from "@/app/actions/authActions";
import { ChefHat, Mail, Lock, AlertCircle, Loader2 } from "lucide-react";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // If already logged in, redirect based on role
    const checkLogged = async () => {
      const user = await getCurrentUser();
      if (user) {
        redirectUser(user.role);
      }
    };
    checkLogged();
  }, []);

  const redirectUser = (role: string) => {
    const from = searchParams.get("from");
    if (from) {
      router.push(from);
      return;
    }

    switch (role.toUpperCase()) {
      case "SUPER_ADMIN":
      case "MANAGER":
        localStorage.setItem("spicecraft_admin_logged_in", "true");
        router.push("/admin");
        break;
      case "KITCHEN_STAFF":
        localStorage.setItem("spicecraft_admin_logged_in", "true");
        router.push("/admin/kitchen");
        break;
      case "DELIVERY_PARTNER":
        localStorage.setItem("spicecraft_admin_logged_in", "true");
        router.push("/admin/delivery");
        break;
      case "CUSTOMER":
      default:
        localStorage.removeItem("spicecraft_admin_logged_in");
        router.push("/profile");
        break;
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    const res = await loginUser({ email, password, rememberMe });
    setLoading(false);

    if (res.success && res.user) {
      redirectUser(res.user.role);
    } else {
      setError(res.error || "Invalid email or password");
    }
  };

  return (
    <div className="flex-1 min-h-[calc(100vh-4rem)] flex items-center justify-center bg-slate-50 dark:bg-slate-950/20 px-4 py-12 relative overflow-hidden">
      {/* Decorative Blur Elements */}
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
              Welcome Back
            </h1>
            <p className="text-xs text-muted-foreground mt-1">
              Sign in to SpiceCraft to manage or place your orders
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

          {/* Email */}
          <div className="space-y-1">
            <label className="text-[10px] font-bold uppercase text-muted-foreground tracking-wider">Email Address</label>
            <div className="relative flex items-center bg-muted/30 border border-border rounded-xl focus-within:border-primary transition-colors">
              <Mail className="w-4 h-4 text-muted-foreground absolute left-4" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-transparent pl-11 pr-4 py-2.5 outline-none text-sm text-foreground placeholder:text-muted-foreground"
                placeholder="e.g. customer@spicecraft.com"
              />
            </div>
          </div>

          {/* Password */}
          <div className="space-y-1">
            <label className="text-[10px] font-bold uppercase text-muted-foreground tracking-wider">Password</label>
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

          {/* Controls */}
          <div className="flex items-center justify-between text-xs">
            <label className="flex items-center gap-2 text-muted-foreground cursor-pointer select-none">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="accent-primary w-4 h-4 rounded border-border"
              />
              <span>Remember Me</span>
            </label>
            <Link href="/forgot-password" className="text-primary font-semibold hover:underline">
              Forgot Password?
            </Link>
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
              "Sign In"
            )}
          </button>
        </form>

        <div className="mt-6 text-center text-xs text-muted-foreground">
          Don't have an account yet?{" "}
          <Link href="/register" className="text-primary font-bold hover:underline">
            Register here
          </Link>
        </div>

        {/* Demo Accounts Guide Box */}
        <div className="mt-6 p-4 rounded-2xl bg-orange-500/5 border border-orange-500/10 text-[10px] space-y-1.5 text-muted-foreground leading-relaxed">
          <p className="font-bold text-foreground text-xs text-orange-600 dark:text-orange-400">Demo Accounts (Seeded)</p>
          <p>• <strong className="text-foreground">Customer:</strong> customer@spicecraft.com (pw: customer123)</p>
          <p>• <strong className="text-foreground">Kitchen Staff:</strong> kitchen@spicecraft.com (pw: kitchen123)</p>
          <p>• <strong className="text-foreground">Delivery Partner:</strong> delivery@spicecraft.com (pw: delivery123)</p>
          <p>• <strong className="text-foreground">Admin/Manager:</strong> manager@spicecraft.com (pw: manager123)</p>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={
      <div className="flex-1 min-h-[calc(100vh-4rem)] flex flex-col items-center justify-center gap-3 bg-slate-50 dark:bg-slate-950/20">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
        <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest">Loading Sign In...</p>
      </div>
    }>
      <LoginForm />
    </Suspense>
  );
}

