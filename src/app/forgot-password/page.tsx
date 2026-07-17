"use client";

import { useState } from "react";
import Link from "next/link";
import { requestPasswordReset } from "@/app/actions/authActions";
import { ChefHat, Mail, AlertCircle, CheckCircle, Loader2 } from "lucide-react";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    const res = await requestPasswordReset(email);
    setLoading(false);

    if (res.success) {
      setSuccess(true);
    } else {
      setError(res.error || "Failed to process request. Please try again.");
    }
  };

  return (
    <div className="flex-1 min-h-[calc(100vh-4rem)] flex items-center justify-center bg-slate-50 dark:bg-slate-950/20 px-4 py-12 relative overflow-hidden">
      {/* Decorative Blurs */}
      <div className="absolute w-96 h-96 bg-orange-500/10 rounded-full blur-3xl -top-20 -left-20" />
      <div className="absolute w-96 h-96 bg-amber-500/10 rounded-full blur-3xl -bottom-20 -right-20" />

      {/* Card */}
      <div className="relative w-full max-w-md bg-card border border-border/40 rounded-3xl p-8 shadow-2xl glass animate-scale-up">
        <div className="text-center space-y-3 mb-8">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-orange-500 to-amber-400 flex items-center justify-center shadow-lg shadow-orange-500/20 mx-auto">
            <ChefHat className="w-7 h-7 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-black tracking-tight bg-gradient-to-r from-orange-500 via-amber-500 to-yellow-500 bg-clip-text text-transparent">
              Forgot Password
            </h1>
            <p className="text-xs text-muted-foreground mt-1">
              Enter your email and we'll send you a password reset link
            </p>
          </div>
        </div>

        {success ? (
          <div className="space-y-4 text-center py-6">
            <div className="w-14 h-14 rounded-full bg-emerald-500/10 text-emerald-500 flex items-center justify-center mx-auto">
              <CheckCircle className="w-8 h-8" />
            </div>
            <div className="space-y-1">
              <h3 className="font-bold text-lg text-foreground">Check Your Console</h3>
              <p className="text-xs text-muted-foreground max-w-sm mx-auto leading-normal">
                If the email is registered, we have dispatched a recovery link. Check the terminal console for details.
              </p>
            </div>
            <Link
              href="/login"
              className="inline-block bg-primary hover:bg-primary-hover text-white text-xs font-bold h-10 px-6 rounded-xl transition-all shadow-md shadow-orange-500/10 flex items-center justify-center"
            >
              Back to Login
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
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
                  placeholder="john@example.com"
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
                  <Loader2 className="w-4 h-4 animate-spin" /> Sending Link...
                </>
              ) : (
                "Send Reset Link"
              )}
            </button>
          </form>
        )}

        <div className="mt-6 text-center text-xs text-muted-foreground">
          Remembered your password?{" "}
          <Link href="/login" className="text-primary font-bold hover:underline">
            Login here
          </Link>
        </div>
      </div>
    </div>
  );
}
