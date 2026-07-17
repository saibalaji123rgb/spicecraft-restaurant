"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LayoutDashboard, ShoppingCart, Utensils, ArrowLeft, Menu as MenuIcon, X, LogOut, Loader2, CookingPot, Package, FileText, Briefcase, CreditCard } from "lucide-react";
import { useState, useEffect } from "react";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isChecking, setIsChecking] = useState(true);

  // Authenticate admin check
  useEffect(() => {
    // If it is the login page, skip authentication gate
    if (pathname === "/admin/login") {
      setIsChecking(false);
      return;
    }

    const isLoggedIn = localStorage.getItem("spicecraft_admin_logged_in") === "true";
    if (!isLoggedIn) {
      router.push("/admin/login");
    } else {
      setIsChecking(false);
    }
  }, [pathname, router]);

  const handleLogout = () => {
    localStorage.removeItem("spicecraft_admin_logged_in");
    router.push("/admin/login");
  };

  const menuItems = [
    { name: "Overview", href: "/admin", icon: LayoutDashboard },
    { name: "Orders Tracker", href: "/admin/orders", icon: ShoppingCart },
    { name: "Menu Manager", href: "/admin/menu", icon: Utensils },
    { name: "POS Terminal", href: "/admin/pos", icon: Briefcase },
    { name: "KDS Screen", href: "/admin/kitchen", icon: CookingPot },
    { name: "Inventory Levels", href: "/admin/inventory", icon: Package },
    { name: "Payments & Coupons", href: "/admin/payments", icon: CreditCard },
    { name: "Reports Export", href: "/admin/reports", icon: FileText },
  ];

  if (isChecking) {
    return (
      <div className="flex-1 min-h-[calc(100vh-4rem)] flex flex-col items-center justify-center gap-3 bg-slate-50 dark:bg-slate-950/20">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
        <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest">Checking permissions...</p>
      </div>
    );
  }

  // If path is login page, just render children directly without dashboard sidebar frame
  if (pathname === "/admin/login") {
    return <>{children}</>;
  }

  return (
    <div className="flex min-h-screen bg-slate-50 dark:bg-slate-950/20">
      
      {/* 1. Desktop Sidebar */}
      <aside className="hidden md:flex flex-col w-64 bg-card border-r border-border/40 shrink-0 sticky top-16 h-[calc(100vh-4rem)] p-6 justify-between">
        <div className="space-y-6">
          <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            Management Panel
          </div>
          
          <nav className="flex flex-col gap-2">
            {menuItems.map((item) => {
              const isActive = pathname === item.href;
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all ${
                    isActive
                      ? "bg-primary text-white shadow-md shadow-orange-500/10"
                      : "text-muted-foreground hover:text-foreground hover:bg-muted"
                  }`}
                >
                  <Icon className="w-5 h-5 shrink-0" />
                  <span>{item.name}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="pt-6 border-t border-border/40 space-y-2">
          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold text-destructive hover:bg-destructive/10 transition-all text-left"
          >
            <LogOut className="w-5 h-5 shrink-0" />
            <span>Logout</span>
          </button>
          
          <Link
            href="/"
            className="flex items-center gap-2 text-xs font-bold uppercase text-muted-foreground hover:text-foreground transition-colors py-2 pl-4"
          >
            <ArrowLeft className="w-4 h-4" /> Exit Dashboard
          </Link>
        </div>
      </aside>

      {/* Mobile Top Sub-Header */}
      <div className="md:hidden sticky top-16 z-30 bg-card border-b border-border/40 w-full h-12 flex items-center justify-between px-4">
        <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Admin Menu</span>
        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground"
        >
          {sidebarOpen ? <X className="w-5 h-5" /> : <MenuIcon className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Sidebar Slideover */}
      {sidebarOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex">
          <div className="fixed inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setSidebarOpen(false)} />
          <div className="relative z-10 w-64 h-full bg-card p-6 flex flex-col justify-between animate-slide-in">
            <div className="space-y-6">
              <div className="flex items-center justify-between border-b border-border/40 pb-4">
                <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Management Panel</span>
                <button onClick={() => setSidebarOpen(false)} className="p-1 hover:bg-muted rounded-lg"><X className="w-5 h-5" /></button>
              </div>

              <nav className="flex flex-col gap-2">
                {menuItems.map((item) => {
                  const isActive = pathname === item.href;
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setSidebarOpen(false)}
                      className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all ${
                        isActive ? "bg-primary text-white" : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                      <span>{item.name}</span>
                    </Link>
                  );
                })}
              </nav>
            </div>

            <div className="pt-6 border-t border-border/40 space-y-2">
              <button
                onClick={() => {
                  setSidebarOpen(false);
                  handleLogout();
                }}
                className="flex w-full items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold text-destructive hover:bg-destructive/10 transition-all text-left"
              >
                <LogOut className="w-5 h-5" />
                <span>Logout</span>
              </button>

              <Link
                href="/"
                onClick={() => setSidebarOpen(false)}
                className="flex items-center gap-2 text-xs font-bold uppercase text-muted-foreground hover:text-foreground py-2 pl-4"
              >
                <ArrowLeft className="w-4 h-4" /> Exit Dashboard
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* 2. Main Page Content wrapper */}
      <div className="flex-1 w-full p-4 sm:p-8 overflow-x-hidden">
        {children}
      </div>

    </div>
  );
}
