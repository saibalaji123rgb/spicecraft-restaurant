"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { 
  requestRefund, 
  approveRefund, 
  createCoupon, 
  toggleCouponActive, 
  deleteCoupon 
} from "@/app/actions/payments";
import { 
  CreditCard, 
  Search, 
  RefreshCw, 
  Trash2, 
  Plus, 
  CheckCircle, 
  AlertCircle, 
  DollarSign, 
  X, 
  Percent, 
  Calendar, 
  Hash, 
  HelpCircle,
  TrendingUp,
  PieChart,
  Loader2
} from "lucide-react";

interface PaymentType {
  id: string;
  orderId: string;
  amount: number;
  currency: string;
  method: string;
  status: string;
  gateway: string;
  transactionId: string | null;
  customerId: string | null;
  refundStatus: string | null;
  refundAmount: number | null;
  adminNotes: string | null;
  createdAt: Date;
  completedAt: Date | null;
  order?: {
    customerName: string;
    customerEmail: string;
    customerPhone: string;
  };
}

interface CouponType {
  id: string;
  code: string;
  type: string;
  value: number;
  minOrderValue: number;
  expiresAt: Date;
  isActive: boolean;
  usageLimit: number;
  usageCount: number;
  isOneTime: boolean;
  createdAt: Date;
}

interface AdminPaymentsClientProps {
  stats: {
    todayRevenue: number;
    pendingPayments: number;
    failedPayments: number;
    completedRefunds: number;
    avgOrderValue: number;
    methodDistribution: { method: string; value: number }[];
    revenueTrend: { date: string; amount: number }[];
  } | null;
  payments: PaymentType[];
  coupons: CouponType[];
}

export default function AdminPaymentsClient({ stats, payments, coupons }: AdminPaymentsClientProps) {
  const [activeTab, setActiveTab] = useState<"payments" | "coupons">("payments");
  const [isPending, startTransition] = useTransition();

  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  // Refund Modal State
  const [showRefundModal, setShowRefundModal] = useState(false);
  const [selectedPaymentId, setSelectedPaymentId] = useState("");
  const [refundAmount, setRefundAmount] = useState(0);
  const [refundNotes, setRefundNotes] = useState("");
  const [refundError, setRefundError] = useState("");

  // Coupon Form Modal State
  const [showCouponModal, setShowCouponModal] = useState(false);
  const [couponForm, setCouponForm] = useState({
    code: "",
    type: "PERCENT",
    value: 10,
    minOrderValue: 0,
    usageLimit: 1,
    isOneTime: true,
    expiresAt: "",
  });
  const [couponError, setCouponError] = useState("");

  // Filter payments
  const filteredPayments = payments.filter((p) => {
    const name = p.order?.customerName?.toLowerCase() || "";
    const email = p.order?.customerEmail?.toLowerCase() || "";
    const id = p.orderId.toLowerCase();
    const query = searchQuery.toLowerCase();

    const matchesSearch = name.includes(query) || email.includes(query) || id.includes(query);
    const matchesStatus = statusFilter === "ALL" || p.status === statusFilter || (statusFilter === "REFUNDED" && p.refundStatus === "COMPLETED");

    return matchesSearch && matchesStatus;
  });

  const handleRefundSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setRefundError("");

    if (refundAmount <= 0) {
      setRefundError("Refund amount must be greater than 0");
      return;
    }

    startTransition(async () => {
      // Trigger refund request
      const reqRes = await requestRefund(selectedPaymentId, refundAmount, refundNotes);
      if (reqRes.success) {
        // Auto-approve simulated sandbox refund
        const appRes = await approveRefund(selectedPaymentId, "Auto-approved Sandbox Refund");
        if (appRes.success) {
          setShowRefundModal(false);
          setRefundNotes("");
          window.location.reload();
        } else {
          setRefundError(appRes.error || "Failed to complete refund approval");
        }
      } else {
        setRefundError(reqRes.error || "Failed to request refund");
      }
    });
  };

  const handleCreateCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    setCouponError("");

    if (!couponForm.code.trim()) {
      setCouponError("Coupon code is required");
      return;
    }
    if (couponForm.value <= 0) {
      setCouponError("Discount value must be greater than 0");
      return;
    }
    if (!couponForm.expiresAt) {
      setCouponError("Expiry date is required");
      return;
    }

    startTransition(async () => {
      const res = await createCoupon({
        ...couponForm,
        expiresAt: couponForm.expiresAt,
      });

      if (res.success) {
        setShowCouponModal(false);
        setCouponForm({
          code: "",
          type: "PERCENT",
          value: 10,
          minOrderValue: 0,
          usageLimit: 1,
          isOneTime: true,
          expiresAt: "",
        });
        window.location.reload();
      } else {
        setCouponError(res.error || "Failed to create coupon");
      }
    });
  };

  const handleToggleCoupon = async (id: string, active: boolean) => {
    const res = await toggleCouponActive(id, active);
    if (res.success) {
      window.location.reload();
    } else {
      alert(res.error || "Failed to toggle coupon status");
    }
  };

  const handleDeleteCoupon = async (id: string) => {
    if (confirm("Are you sure you want to delete this coupon code permanently?")) {
      const res = await deleteCoupon(id);
      if (res.success) {
        window.location.reload();
      } else {
        alert(res.error || "Failed to delete coupon");
      }
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      
      {/* Header section */}
      <div className="bg-card border border-border/40 p-6 rounded-3xl flex justify-between items-center shadow-sm">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-primary/10 rounded-2xl flex items-center justify-center text-primary">
            <CreditCard className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-black text-foreground">Payments & Coupon Desk</h1>
            <p className="text-xs text-muted-foreground mt-0.5">Reconcile transaction ledgers, refund cancellations, and update discount coupons.</p>
          </div>
        </div>

        <div className="flex gap-2 bg-muted/60 p-1 rounded-xl border border-border">
          <button
            onClick={() => setActiveTab("payments")}
            className={`text-xs font-bold py-1.5 px-4 rounded-lg transition-all ${
              activeTab === "payments" ? "bg-primary text-white shadow-sm" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Payments ledger
          </button>
          <button
            onClick={() => setActiveTab("coupons")}
            className={`text-xs font-bold py-1.5 px-4 rounded-lg transition-all ${
              activeTab === "coupons" ? "bg-primary text-white shadow-sm" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Coupons CRUD
          </button>
        </div>
      </div>

      {activeTab === "payments" && (
        <div className="space-y-6">
          {/* Dashboard KPI cards */}
          {stats && (
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              <div className="bg-card border border-border/40 p-5 rounded-2xl shadow-sm text-left">
                <span className="text-[10px] font-extrabold uppercase text-muted-foreground tracking-wider block">Today's Revenue</span>
                <p className="text-xl font-black text-primary mt-2">₹{stats.todayRevenue.toFixed(0)}</p>
                <div className="flex items-center gap-1 text-[8px] text-emerald-500 font-bold mt-1">
                  <TrendingUp className="w-3 h-3" /> Captured in DB
                </div>
              </div>

              <div className="bg-card border border-border/40 p-5 rounded-2xl shadow-sm text-left">
                <span className="text-[10px] font-extrabold uppercase text-muted-foreground tracking-wider block">Pending COD</span>
                <p className="text-xl font-black text-foreground mt-2">{stats.pendingPayments}</p>
                <span className="text-[8px] text-muted-foreground block mt-1">Awaiting delivery cash</span>
              </div>

              <div className="bg-card border border-border/40 p-5 rounded-2xl shadow-sm text-left">
                <span className="text-[10px] font-extrabold uppercase text-muted-foreground tracking-wider block">Failed Captures</span>
                <p className="text-xl font-black text-destructive mt-2">{stats.failedPayments}</p>
                <span className="text-[8px] text-muted-foreground block mt-1">Bailed or timeout codes</span>
              </div>

              <div className="bg-card border border-border/40 p-5 rounded-2xl shadow-sm text-left">
                <span className="text-[10px] font-extrabold uppercase text-muted-foreground tracking-wider block">Refunds Approved</span>
                <p className="text-xl font-black text-orange-600 mt-2">{stats.completedRefunds}</p>
                <span className="text-[8px] text-muted-foreground block mt-1">Manual sandbox reversals</span>
              </div>

              <div className="bg-card border border-border/40 p-5 rounded-2xl col-span-2 md:col-span-1 shadow-sm text-left">
                <span className="text-[10px] font-extrabold uppercase text-muted-foreground tracking-wider block">Average Ticket Size</span>
                <p className="text-xl font-black text-foreground mt-2">₹{stats.avgOrderValue.toFixed(0)}</p>
                <span className="text-[8px] text-muted-foreground block mt-1">Per completed payment</span>
              </div>
            </div>
          )}

          {/* Visual Trend Section */}
          {stats && stats.revenueTrend.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              
              {/* Daily revenue trend */}
              <div className="md:col-span-2 bg-card border border-border/40 p-5 rounded-3xl shadow-sm text-left space-y-4">
                <h3 className="text-xs font-black uppercase text-foreground flex items-center gap-1">
                  <TrendingUp className="w-4 h-4 text-primary" /> Daily Revenue Trend (Last 7 Days)
                </h3>
                <div className="flex gap-2 items-end justify-between h-40 pt-4 px-2 border-b border-border/40">
                  {stats.revenueTrend.map((t, idx) => {
                    const maxAmount = Math.max(...stats.revenueTrend.map(r => r.amount), 1);
                    const percentage = (t.amount / maxAmount) * 80; // scale to max 80%
                    return (
                      <div key={idx} className="flex flex-col items-center flex-1 space-y-2 group">
                        <div className="text-[8px] font-bold text-primary opacity-0 group-hover:opacity-100 transition-opacity">₹{t.amount.toFixed(0)}</div>
                        <div 
                          style={{ height: `${percentage}%` }} 
                          className="w-8 bg-primary/20 hover:bg-primary border border-primary/20 rounded-t-lg transition-all cursor-pointer"
                        />
                        <span className="text-[8px] font-bold text-muted-foreground mt-1 truncate max-w-[50px]">{t.date}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Payment distribution */}
              <div className="bg-card border border-border/40 p-5 rounded-3xl shadow-sm text-left space-y-4">
                <h3 className="text-xs font-black uppercase text-foreground flex items-center gap-1">
                  <PieChart className="w-4 h-4 text-primary" /> Methods Distribution
                </h3>
                <div className="space-y-3 pt-2">
                  {stats.methodDistribution.map((item, idx) => {
                    const totalVolume = stats.methodDistribution.reduce((acc, m) => acc + m.value, 0);
                    const share = totalVolume > 0 ? (item.value / totalVolume) * 100 : 0;
                    return (
                      <div key={idx} className="space-y-1">
                        <div className="flex justify-between text-[10px] font-bold">
                          <span className="text-foreground uppercase">{item.method}</span>
                          <span className="text-muted-foreground">₹{item.value.toFixed(0)} ({share.toFixed(0)}%)</span>
                        </div>
                        <div className="w-full h-1.5 bg-muted rounded-full overflow-hidden">
                          <div 
                            style={{ width: `${share}%` }} 
                            className="bg-primary h-full rounded-full"
                          />
                        </div>
                      </div>
                    );
                  })}
                  {stats.methodDistribution.length === 0 && (
                    <p className="text-xs text-muted-foreground text-center py-10">No success orders to chart.</p>
                  )}
                </div>
              </div>

            </div>
          )}

          {/* Payments list tables */}
          <div className="bg-card border border-border/40 rounded-3xl p-6 shadow-sm space-y-4">
            
            {/* Search & Filter header */}
            <div className="flex flex-col sm:flex-row justify-between gap-4 items-center border-b border-border/40 pb-4">
              <div className="relative w-full sm:w-80 flex items-center bg-muted/40 border border-border rounded-xl focus-within:border-primary transition-all">
                <Search className="w-4 h-4 text-muted-foreground absolute left-4" />
                <input
                  type="text"
                  placeholder="Search by order ID or name..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-transparent pl-11 pr-4 py-2.5 outline-none text-xs text-foreground"
                />
              </div>

              <div className="flex gap-2">
                {["ALL", "PENDING", "SUCCESS", "FAILED", "REFUNDED"].map((f) => (
                  <button
                    key={f}
                    onClick={() => setStatusFilter(f)}
                    className={`text-[9px] font-extrabold uppercase px-2.5 py-1.5 border rounded-lg transition-all ${
                      statusFilter === f
                        ? "border-primary bg-orange-500/5 text-primary"
                        : "border-border text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            {/* Table layout */}
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-border text-[9px] uppercase tracking-wider text-muted-foreground font-black">
                    <th className="py-3 px-4">Order ID</th>
                    <th className="py-3 px-4">Customer Details</th>
                    <th className="py-3 px-4">Billing Method</th>
                    <th className="py-3 px-4">Gateway Status</th>
                    <th className="py-3 px-4">Amount</th>
                    <th className="py-3 px-4">Created At</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/40 font-medium">
                  {filteredPayments.map((p) => {
                    const isSuccess = p.status === "SUCCESS";
                    const isFailed = p.status === "FAILED";
                    const isRefunded = p.status === "REFUNDED" || p.refundStatus === "COMPLETED";

                    return (
                      <tr key={p.id} className="hover:bg-muted/10 transition-colors">
                        <td className="py-3.5 px-4 font-mono font-bold text-foreground">
                          <Link href={`/admin/orders?search=${p.orderId}`} className="hover:underline text-primary">
                            #{p.orderId.slice(0, 8).toUpperCase()}
                          </Link>
                        </td>
                        <td className="py-3.5 px-4">
                          <p className="font-bold text-foreground">{p.order?.customerName || "Guest Customer"}</p>
                          <p className="text-[10px] text-muted-foreground mt-0.5">{p.order?.customerEmail}</p>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="font-bold text-foreground uppercase text-[10px] tracking-wide">{p.method}</span>
                          {p.transactionId && <p className="text-[8px] font-mono text-muted-foreground mt-0.5">ID: {p.transactionId.slice(0, 16)}</p>}
                        </td>
                        <td className="py-3.5 px-4">
                          <span className={`px-2 py-0.5 rounded text-[8px] font-extrabold uppercase ${
                            isSuccess
                              ? "bg-emerald-500/10 text-emerald-600"
                              : isFailed
                              ? "bg-red-500/10 text-red-600"
                              : isRefunded
                              ? "bg-purple-500/10 text-purple-600"
                              : "bg-amber-500/10 text-amber-600"
                          }`}>
                            {isRefunded ? "REFUNDED" : p.status}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 font-bold text-foreground">
                          ₹{p.amount.toFixed(0)}
                        </td>
                        <td className="py-3.5 px-4 text-muted-foreground text-[10px]">
                          {new Date(p.createdAt).toLocaleDateString()} {new Date(p.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          {isSuccess && !isRefunded && (
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedPaymentId(p.id);
                                setRefundAmount(p.amount);
                                setShowRefundModal(true);
                              }}
                              className="text-[9px] font-bold bg-primary hover:bg-primary-hover text-white py-1 px-2.5 rounded-lg transition-all"
                            >
                              Refund
                            </button>
                          )}
                          {isRefunded && (
                            <span className="text-[9px] text-muted-foreground italic font-semibold">Refunded: ₹{p.refundAmount}</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                  {filteredPayments.length === 0 && (
                    <tr>
                      <td colSpan={7} className="text-center py-10 text-muted-foreground">No matching payments logs found.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

          </div>
        </div>
      )}

      {activeTab === "coupons" && (
        <div className="space-y-6 animate-scale-up">
          
          {/* Coupon Management Desk Header */}
          <div className="bg-card border border-border/40 p-6 rounded-3xl shadow-sm flex justify-between items-center">
            <div>
              <h3 className="font-extrabold text-sm uppercase tracking-wider text-foreground">Active Coupons Catalog</h3>
              <p className="text-[11px] text-muted-foreground mt-0.5">Define percentage/flat coupons, restrict minimum purchases, and expiry dates.</p>
            </div>

            <button
              onClick={() => setShowCouponModal(true)}
              className="flex items-center gap-1 bg-primary hover:bg-primary-hover text-white text-xs font-bold py-2.5 px-4 rounded-xl transition-all shadow-md shadow-orange-500/10"
            >
              <Plus className="w-4 h-4" /> Create Coupon
            </button>
          </div>

          {/* Grid list of Coupons */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {coupons.map((c) => {
              const isExpired = new Date() > new Date(c.expiresAt);
              return (
                <div 
                  key={c.id} 
                  className={`bg-card border rounded-2xl p-5 flex flex-col justify-between shadow-sm relative overflow-hidden ${
                    !c.isActive || isExpired ? "opacity-75 border-border bg-slate-500/[0.02]" : "border-border/40 hover:border-primary/30"
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex justify-between items-start">
                      <span className="font-mono font-black text-sm uppercase bg-primary/10 text-primary border border-primary/20 px-3 py-1 rounded-lg tracking-wider">
                        {c.code}
                      </span>
                      <span className={`px-2 py-0.5 rounded text-[8px] font-extrabold uppercase ${
                        c.isActive && !isExpired
                          ? "bg-emerald-500/10 text-emerald-600"
                          : "bg-muted text-muted-foreground"
                      }`}>
                        {isExpired ? "EXPIRED" : c.isActive ? "ACTIVE" : "DISABLED"}
                      </span>
                    </div>

                    <div className="text-xs pt-1.5 space-y-1 text-muted-foreground leading-normal">
                      <p className="font-bold text-foreground">
                        {c.type === "PERCENT" && `${c.value}% Off Discount`}
                        {c.type === "FIXED" && `Flat ₹${c.value} Off Discount`}
                        {c.type === "FREE_DELIVERY" && "Free Home Delivery"}
                      </p>
                      <p>• Min Order: ₹{c.minOrderValue}</p>
                      <p>• Usage: {c.usageCount} / {c.usageLimit} times limit</p>
                      <p>• Type: {c.isOneTime ? "Single Use Coupon" : "Multi-use Coupon"}</p>
                      <p className="text-[10px] text-orange-600 font-semibold flex items-center gap-0.5 mt-2">
                        <Calendar className="w-3.5 h-3.5" /> Exp: {new Date(c.expiresAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>

                  <div className="flex justify-between pt-4 border-t border-border/40 mt-4 items-center shrink-0">
                    <label className="flex items-center gap-1.5 text-[10px] text-muted-foreground font-bold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={c.isActive}
                        onChange={(e) => handleToggleCoupon(c.id, e.target.checked)}
                        className="accent-primary w-3.5 h-3.5 rounded cursor-pointer"
                      />
                      <span>Active</span>
                    </label>

                    <button
                      type="button"
                      onClick={() => handleDeleteCoupon(c.id)}
                      className="text-destructive hover:text-red-700 transition-colors p-1.5 hover:bg-destructive/5 rounded-lg"
                      title="Delete Coupon"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
            {coupons.length === 0 && (
              <div className="col-span-full bg-card border border-border/40 p-10 rounded-2xl text-center space-y-2">
                <Percent className="w-8 h-8 text-muted-foreground mx-auto" />
                <p className="text-xs text-muted-foreground font-bold">No coupons created in catalogue yet.</p>
              </div>
            )}
          </div>

        </div>
      )}

      {/* REFUND MODAL */}
      {showRefundModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setShowRefundModal(false)} />
          <form onSubmit={handleRefundSubmit} className="relative z-10 w-full max-w-sm bg-card border border-border/40 rounded-3xl p-6 shadow-2xl space-y-4 text-left">
            <div className="flex justify-between items-center border-b border-border/40 pb-2">
              <h3 className="font-extrabold text-sm uppercase text-foreground">Process Sandbox Refund</h3>
              <button type="button" onClick={() => setShowRefundModal(false)} className="text-muted-foreground hover:text-foreground"><X className="w-4 h-4" /></button>
            </div>

            {refundError && <p className="text-xs text-destructive font-bold">{refundError}</p>}

            <div className="space-y-1.5 text-xs font-bold">
              <label className="text-muted-foreground uppercase">Refund Amount (INR)</label>
              <input
                type="number"
                required
                value={refundAmount}
                onChange={(e) => setRefundAmount(parseFloat(e.target.value) || 0)}
                className="w-full bg-muted/40 border border-border rounded-xl px-3 py-2 outline-none focus:border-primary text-foreground font-mono font-bold"
              />
            </div>

            <div className="space-y-1.5 text-xs font-bold">
              <label className="text-muted-foreground uppercase">Reason notes</label>
              <textarea
                value={refundNotes}
                onChange={(e) => setRefundNotes(e.target.value)}
                rows={2}
                className="w-full bg-muted/40 border border-border rounded-xl px-3 py-2 outline-none focus:border-primary text-foreground resize-none"
                placeholder="e.g. Meal delayed, order cancellation request..."
              />
            </div>

            <button
              type="submit"
              disabled={isPending}
              className="w-full flex items-center justify-center gap-1.5 bg-primary hover:bg-primary-hover text-white text-xs font-bold uppercase tracking-wider h-11 rounded-xl shadow-md shadow-orange-500/10"
            >
              {isPending && <Loader2 className="w-4 h-4 animate-spin" />}
              Approve Refund Reversal
            </button>
          </form>
        </div>
      )}

      {/* CREATE COUPON MODAL */}
      {showCouponModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setShowCouponModal(false)} />
          <form onSubmit={handleCreateCoupon} className="relative z-10 w-full max-w-sm bg-card border border-border/40 rounded-3xl p-6 shadow-2xl space-y-4 text-left">
            <div className="flex justify-between items-center border-b border-border/40 pb-2">
              <h3 className="font-extrabold text-sm uppercase text-foreground">Create Discount Coupon</h3>
              <button type="button" onClick={() => setShowCouponModal(false)} className="text-muted-foreground hover:text-foreground"><X className="w-4 h-4" /></button>
            </div>

            {couponError && <p className="text-xs text-destructive font-bold">{couponError}</p>}

            <div className="space-y-1.5 text-xs font-bold">
              <label className="text-muted-foreground uppercase">Promo Code</label>
              <input
                type="text"
                required
                value={couponForm.code}
                onChange={(e) => setCouponForm(prev => ({ ...prev, code: e.target.value }))}
                placeholder="e.g. FESTIVE50"
                className="w-full bg-muted/40 border border-border rounded-xl px-3 py-2 outline-none focus:border-primary text-foreground uppercase font-mono font-bold"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5 text-xs font-bold">
                <label className="text-muted-foreground uppercase">Discount Type</label>
                <select
                  value={couponForm.type}
                  onChange={(e) => setCouponForm(prev => ({ ...prev, type: e.target.value }))}
                  className="w-full bg-muted/40 border border-border rounded-xl px-3 py-2 outline-none focus:border-primary text-foreground cursor-pointer text-[11px] font-bold"
                >
                  <option value="PERCENT">PERCENTAGE OFF</option>
                  <option value="FIXED">FLAT VALUE OFF</option>
                  <option value="FREE_DELIVERY">FREE DELIVERY</option>
                </select>
              </div>

              <div className="space-y-1.5 text-xs font-bold">
                <label className="text-muted-foreground uppercase">Value Amount</label>
                <input
                  type="number"
                  required
                  value={couponForm.value}
                  onChange={(e) => setCouponForm(prev => ({ ...prev, value: parseFloat(e.target.value) || 0 }))}
                  className="w-full bg-muted/40 border border-border rounded-xl px-3 py-2 outline-none focus:border-primary text-foreground font-bold"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5 text-xs font-bold">
                <label className="text-muted-foreground uppercase">Min Order (INR)</label>
                <input
                  type="number"
                  required
                  value={couponForm.minOrderValue}
                  onChange={(e) => setCouponForm(prev => ({ ...prev, minOrderValue: parseFloat(e.target.value) || 0 }))}
                  className="w-full bg-muted/40 border border-border rounded-xl px-3 py-2 outline-none focus:border-primary text-foreground font-bold"
                />
              </div>

              <div className="space-y-1.5 text-xs font-bold">
                <label className="text-muted-foreground uppercase">Usage Limit</label>
                <input
                  type="number"
                  required
                  value={couponForm.usageLimit}
                  onChange={(e) => setCouponForm(prev => ({ ...prev, usageLimit: parseInt(e.target.value) || 1 }))}
                  className="w-full bg-muted/40 border border-border rounded-xl px-3 py-2 outline-none focus:border-primary text-foreground font-bold"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5 text-xs font-bold">
                <label className="text-muted-foreground uppercase">Expiry Date</label>
                <input
                  type="date"
                  required
                  value={couponForm.expiresAt}
                  onChange={(e) => setCouponForm(prev => ({ ...prev, expiresAt: e.target.value }))}
                  className="w-full bg-muted/40 border border-border rounded-xl px-3 py-2 outline-none focus:border-primary text-foreground font-bold text-[10px]"
                />
              </div>

              <div className="space-y-2 text-xs font-bold flex flex-col justify-end">
                <label className="flex items-center gap-1.5 text-muted-foreground cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={couponForm.isOneTime}
                    onChange={(e) => setCouponForm(prev => ({ ...prev, isOneTime: e.target.checked }))}
                    className="accent-primary w-4 h-4 rounded cursor-pointer"
                  />
                  <span>Single-use Coupon</span>
                </label>
              </div>
            </div>

            <button
              type="submit"
              disabled={isPending}
              className="w-full flex items-center justify-center gap-1.5 bg-primary hover:bg-primary-hover text-white text-xs font-bold uppercase tracking-wider h-11 rounded-xl shadow-md shadow-orange-500/10"
            >
              {isPending && <Loader2 className="w-4 h-4 animate-spin" />}
              Create Discount Code
            </button>
          </form>
        </div>
      )}

    </div>
  );
}
