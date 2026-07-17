"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { registerUser } from "@/app/actions/authActions";
import { ChefHat, Mail, Lock, User as UserIcon, Phone, AlertCircle, CheckCircle, Loader2 } from "lucide-react";

export default function RegisterPage() {
  const router = useRouter();
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
  });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    if (formData.password !== formData.confirmPassword) {
      setError("Passwords do not match");
      setLoading(false);
      return;
    }

    if (formData.password.length < 6) {
      setError("Password must be at least 6 characters long");
      setLoading(false);
      return;
    }

    const res = await registerUser({
      name: formData.name,
      email: formData.email,
      phone: formData.phone,
      password: formData.password,
    });

    setLoading(false);

    if (res.success) {
      setSuccess(true);
      setTimeout(() => {
        router.push("/login");
      }, 3000);
    } else {
      setError(res.error || "Failed to register. Please try again.");
    }
  };

  return (
    <div className="flex-1 min-h-[calc(100vh-4rem)] flex items-center justify-center bg-slate-50 dark:bg-slate-950/20 px-4 py-12 relative overflow-hidden">
      {/* Decorative Background Blurs */}
      <div className="absolute w-96 h-96 bg-orange-500/10 rounded-full blur-3xl -top-20 -left-20" />
      <div className="absolute w-96 h-96 bg-amber-500/10 rounded-full blur-3xl -bottom-20 -right-20" />

      {/* Registration Card */}
      <div className="relative w-full max-w-md bg-card border border-border/40 rounded-3xl p-8 shadow-2xl glass animate-scale-up">
        <div className="text-center space-y-3 mb-8">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-orange-500 to-amber-400 flex items-center justify-center shadow-lg shadow-orange-500/20 mx-auto">
            <ChefHat className="w-7 h-7 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-black tracking-tight bg-gradient-to-r from-orange-500 via-amber-500 to-yellow-500 bg-clip-text text-transparent">
              Create an Account
            </h1>
            <p className="text-xs text-muted-foreground mt-1">
              Join SpiceCraft today and explore fine gourmet dining
            </p>
          </div>
        </div>

        {success ? (
          <div className="space-y-4 text-center py-6">
            <div className="w-14 h-14 rounded-full bg-emerald-500/10 text-emerald-500 flex items-center justify-center mx-auto">
              <CheckCircle className="w-8 h-8" />
            </div>
            <div className="space-y-1">
              <h3 className="font-bold text-lg text-foreground">Registration Successful!</h3>
              <p className="text-xs text-muted-foreground">
                Please check the server console for your verification link. Redirecting you to login...
              </p>
            </div>
            <div className="h-1 w-20 bg-emerald-500 rounded-full mx-auto animate-pulse" />
          </div>
        ) : (
          <form onSubmit={handleRegister} className="space-y-4">
            {error && (
              <div className="p-3.5 bg-destructive/10 border border-destructive/20 text-destructive text-xs font-bold rounded-2xl flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Name */}
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase text-muted-foreground tracking-wider">Full Name</label>
              <div className="relative flex items-center bg-muted/30 border border-border rounded-xl focus-within:border-primary transition-colors">
                <UserIcon className="w-4 h-4 text-muted-foreground absolute left-4" />
                <input
                  type="text"
                  required
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  className="w-full bg-transparent pl-11 pr-4 py-2.5 outline-none text-sm text-foreground placeholder:text-muted-foreground"
                  placeholder="e.g. John Doe"
                />
              </div>
            </div>

            {/* Email */}
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase text-muted-foreground tracking-wider">Email Address</label>
              <div className="relative flex items-center bg-muted/30 border border-border rounded-xl focus-within:border-primary transition-colors">
                <Mail className="w-4 h-4 text-muted-foreground absolute left-4" />
                <input
                  type="email"
                  required
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  className="w-full bg-transparent pl-11 pr-4 py-2.5 outline-none text-sm text-foreground placeholder:text-muted-foreground"
                  placeholder="john@example.com"
                />
              </div>
            </div>

            {/* Phone */}
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase text-muted-foreground tracking-wider">Phone Number (Optional)</label>
              <div className="relative flex items-center bg-muted/30 border border-border rounded-xl focus-within:border-primary transition-colors">
                <Phone className="w-4 h-4 text-muted-foreground absolute left-4" />
                <input
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleInputChange}
                  className="w-full bg-transparent pl-11 pr-4 py-2.5 outline-none text-sm text-foreground placeholder:text-muted-foreground"
                  placeholder="e.g. +91 98765 43210"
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
                  name="password"
                  value={formData.password}
                  onChange={handleInputChange}
                  className="w-full bg-transparent pl-11 pr-4 py-2.5 outline-none text-sm text-foreground placeholder:text-muted-foreground"
                  placeholder="••••••••"
                />
              </div>
            </div>

            {/* Confirm Password */}
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase text-muted-foreground tracking-wider">Confirm Password</label>
              <div className="relative flex items-center bg-muted/30 border border-border rounded-xl focus-within:border-primary transition-colors">
                <Lock className="w-4 h-4 text-muted-foreground absolute left-4" />
                <input
                  type="password"
                  required
                  name="confirmPassword"
                  value={formData.confirmPassword}
                  onChange={handleInputChange}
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
                  <Loader2 className="w-4 h-4 animate-spin" /> Registering...
                </>
              ) : (
                "Create Account"
              )}
            </button>
          </form>
        )}

        <div className="mt-6 text-center text-xs text-muted-foreground">
          Already have an account?{" "}
          <Link href="/login" className="text-primary font-bold hover:underline">
            Login here
          </Link>
        </div>
      </div>
    </div>
  );
}
