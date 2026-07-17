"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { verifyEmail } from "@/app/actions/authActions";
import { ChefHat, CheckCircle, XCircle, Loader2 } from "lucide-react";

function VerifyEmailForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token");

  const [loading, setLoading] = useState(true);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const runVerification = async () => {
      if (!token) {
        setError("Verification token is missing in URL parameters.");
        setLoading(false);
        return;
      }

      const res = await verifyEmail(token);
      setLoading(false);

      if (res.success) {
        setSuccess(true);
        // Redirect to login after 3 seconds
        setTimeout(() => {
          router.push("/login");
        }, 3000);
      } else {
        setError(res.error || "Failed to verify email. The link may have expired or is invalid.");
      }
    };

    runVerification();
  }, [token, router]);

  return (
    <div className="flex-1 min-h-[calc(100vh-4rem)] flex items-center justify-center bg-slate-50 dark:bg-slate-950/20 px-4 py-12 relative overflow-hidden">
      {/* Decorative Blurs */}
      <div className="absolute w-96 h-96 bg-orange-500/10 rounded-full blur-3xl -top-20 -left-20" />
      <div className="absolute w-96 h-96 bg-amber-500/10 rounded-full blur-3xl -bottom-20 -right-20" />

      {/* Card */}
      <div className="relative w-full max-w-md bg-card border border-border/40 rounded-3xl p-8 shadow-2xl glass text-center animate-scale-up">
        <div className="space-y-3 mb-8">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-orange-500 to-amber-400 flex items-center justify-center shadow-lg shadow-orange-500/20 mx-auto">
            <ChefHat className="w-7 h-7 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-black tracking-tight bg-gradient-to-r from-orange-500 via-amber-500 to-yellow-500 bg-clip-text text-transparent">
              Email Verification
            </h1>
            <p className="text-xs text-muted-foreground mt-1">
              Verifying your SpiceCraft registration
            </p>
          </div>
        </div>

        {loading ? (
          <div className="py-8 space-y-4">
            <Loader2 className="w-10 h-10 animate-spin text-primary mx-auto" />
            <p className="text-sm font-semibold text-muted-foreground">Verifying email, please wait...</p>
          </div>
        ) : success ? (
          <div className="py-8 space-y-4">
            <div className="w-14 h-14 rounded-full bg-emerald-500/10 text-emerald-500 flex items-center justify-center mx-auto shadow-lg shadow-emerald-500/5">
              <CheckCircle className="w-8 h-8" />
            </div>
            <div className="space-y-1">
              <h3 className="font-bold text-lg text-foreground">Email Verified Successfully!</h3>
              <p className="text-xs text-muted-foreground">
                Your email has been verified. Redirecting you to login...
              </p>
            </div>
            <div className="h-1 w-20 bg-emerald-500 rounded-full mx-auto animate-pulse" />
          </div>
        ) : (
          <div className="py-8 space-y-4">
            <div className="w-14 h-14 rounded-full bg-destructive/10 text-destructive flex items-center justify-center mx-auto">
              <XCircle className="w-8 h-8" />
            </div>
            <div className="space-y-1.5">
              <h3 className="font-bold text-lg text-foreground">Verification Failed</h3>
              <p className="text-xs text-muted-foreground max-w-sm mx-auto leading-normal">
                {error}
              </p>
            </div>
            <div className="pt-2">
              <Link
                href="/login"
                className="inline-block bg-primary hover:bg-primary-hover text-white text-xs font-bold h-10 px-6 rounded-xl transition-all shadow-md shadow-orange-500/10"
              >
                Back to Login
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={
      <div className="flex-1 min-h-[calc(100vh-4rem)] flex flex-col items-center justify-center gap-3 bg-slate-50 dark:bg-slate-950/20">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
        <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest">Loading Verification Panel...</p>
      </div>
    }>
      <VerifyEmailForm />
    </Suspense>
  );
}

