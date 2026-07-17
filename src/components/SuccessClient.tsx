"use client";

import { updateOrderStatus } from "@/app/actions/orders";
import { submitProductReview } from "@/app/actions/customer";
import { Check, Clock, CookingPot, Truck, Home, AlertCircle, ShoppingBag, Loader2, ArrowRight, Star, Plus, Image as ImageIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState, useTransition } from "react";

interface SuccessClientProps {
  order: any;
  user: any;
}

export default function SuccessClient({ order: initialOrder, user }: SuccessClientProps) {
  const [order, setOrder] = useState(initialOrder);
  const [isPending, startTransition] = useTransition();
  const [reviewStates, setReviewStates] = useState<Record<string, { rating: number; comment: string; images: string; submitted: boolean; error: string; pending: boolean }>>({});

  if (!order) {
    return (
      <div className="max-w-md mx-auto py-20 text-center space-y-4">
        <AlertCircle className="w-12 h-12 text-destructive mx-auto" />
        <h2 className="text-xl font-bold">Order Not Found</h2>
        <p className="text-sm text-muted-foreground">We couldn't locate the order details in our database.</p>
        <Link href="/" className="inline-block bg-primary text-white text-sm font-semibold h-10 px-5 rounded-xl">
          Return Home
        </Link>
      </div>
    );
  }

  // Get active step index based on status
  const statuses = ["PENDING", "PREPARING", "OUT_FOR_DELIVERY", "DELIVERED"];
  const currentStep = statuses.indexOf(order.status);

  // Status mapping to labels & descriptions
  const stepMeta = [
    { label: "Placed", desc: "Waiting for confirmation", icon: Clock },
    { label: "Preparing", desc: "Cooking in progress", icon: CookingPot },
    { label: "En Route", desc: "Rider is delivering", icon: Truck },
    { label: "Delivered", desc: "Enjoy your food!", icon: Home },
  ];

  const handleSimulateStatus = (nextStatus: string) => {
    startTransition(async () => {
      const res = await updateOrderStatus(order.id, nextStatus);
      if (res.success && res.order) {
        setOrder((prev: any) => ({ ...prev, status: res.order.status }));
      }
    });
  };

  const deliveryFee = 50;
  const subtotal = (order.total - deliveryFee) / 1.05;
  const tax = order.total - deliveryFee - subtotal;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-8 flex-1 flex flex-col">
      {/* 1. Success Splash Header */}
      <div className="bg-card border border-border/40 p-6 sm:p-8 rounded-3xl shadow-sm text-center space-y-4">
        <div className="w-16 h-16 rounded-full bg-emerald-500/10 text-emerald-500 flex items-center justify-center mx-auto shadow-lg shadow-emerald-500/5">
          <Check className="w-8 h-8 stroke-[3]" />
        </div>
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight">Order Placed Successfully!</h1>
          <p className="text-sm text-muted-foreground">
            Thank you for ordering, {order.customerName}. Your food is on its way!
          </p>
        </div>
        <div className="inline-block bg-muted/60 border border-border px-4 py-1.5 rounded-full text-xs font-semibold text-muted-foreground">
          Order ID: <span className="font-mono text-foreground">{order.id.slice(0, 8)}...{order.id.slice(-6)}</span>
        </div>
      </div>

      {/* 2. Delivery Progress Tracker */}
      <div className="bg-card border border-border/40 p-6 sm:p-8 rounded-3xl shadow-sm space-y-6">
        <h3 className="font-extrabold text-sm uppercase tracking-wider text-muted-foreground border-b border-border/40 pb-3">
          Real-Time Delivery Tracker
        </h3>

        {/* Timeline */}
        <div className="grid grid-cols-4 gap-4 relative pt-2">
          {/* Connector Line Background */}
          <div className="absolute top-6 left-[12%] right-[12%] h-[3px] bg-border z-0" />
          {/* Connector Line Active */}
          <div
            className="absolute top-6 left-[12%] h-[3px] bg-emerald-500 transition-all duration-500 z-0"
            style={{ width: `${(Math.max(0, currentStep) / 3) * 76}%` }}
          />

          {stepMeta.map((stepItem, idx) => {
            const isCompleted = currentStep >= idx;
            const isCurrent = currentStep === idx;
            const StepIcon = stepItem.icon;
            
            return (
              <div key={idx} className="flex flex-col items-center text-center z-10 space-y-2.5">
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all duration-300 ${
                    isCompleted
                      ? "bg-emerald-500 border-emerald-500 text-white shadow-lg shadow-emerald-500/20"
                      : "bg-card border-border text-muted-foreground"
                  } ${isCurrent ? "animate-pulse scale-110" : ""}`}
                >
                  <StepIcon className="w-5 h-5" />
                </div>
                <div className="space-y-0.5">
                  <p className={`text-xs font-bold ${isCompleted ? "text-foreground" : "text-muted-foreground"}`}>
                    {stepItem.label}
                  </p>
                  <p className="text-[9px] text-muted-foreground hidden sm:block leading-snug">
                    {stepItem.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3. Dev Sandbox Status simulation */}
      <div className="bg-orange-500/5 border border-orange-500/20 p-6 rounded-3xl space-y-4">
        <div className="flex items-center gap-2 text-orange-600 dark:text-orange-400">
          <AlertCircle className="w-5 h-5" />
          <h3 className="font-bold text-sm uppercase tracking-wider">Developer Sandbox Mode</h3>
        </div>
        <p className="text-xs text-muted-foreground leading-normal">
          Simulate the order preparation and delivery steps. Click the buttons below to change the order status and watch the tracker (and Admin Dashboard) update in real-time.
        </p>
        <div className="flex flex-wrap gap-2.5 pt-1.5">
          {[
            { status: "PENDING", label: "Set Pending", color: "bg-slate-500" },
            { status: "PREPARING", label: "Set Preparing (Cooking)", color: "bg-amber-600" },
            { status: "OUT_FOR_DELIVERY", label: "Set En Route (Delivery)", color: "bg-blue-600" },
            { status: "DELIVERED", label: "Set Delivered", color: "bg-emerald-600" },
          ].map((btn) => (
            <button
              key={btn.status}
              disabled={isPending || order.status === btn.status}
              onClick={() => handleSimulateStatus(btn.status)}
              className={`text-xs font-bold text-white px-3 py-2 rounded-xl transition-all hover:brightness-110 flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed ${btn.color}`}
            >
              {isPending && order.status !== btn.status && <Loader2 className="w-3 h-3 animate-spin" />}
              {btn.label}
            </button>
          ))}
        </div>
      </div>

      {/* 3.5. Customer Feedback / Reviews Section (Shows when order is DELIVERED) */}
      {order.status === "DELIVERED" && (
        <div className="bg-card border border-border/40 p-6 sm:p-8 rounded-3xl shadow-sm space-y-6 animate-scale-up">
          <div className="flex items-center gap-2 text-primary border-b border-border/40 pb-3">
            <Star className="w-5 h-5 fill-current" />
            <h3 className="font-extrabold text-sm uppercase tracking-wider text-muted-foreground">
              Rate Your Gourmet Experience
            </h3>
          </div>
          
          {!user ? (
            <p className="text-xs text-muted-foreground text-center py-4">
              Please <Link href="/login" className="text-primary font-bold hover:underline">Log In</Link> to submit product reviews and share your feedback.
            </p>
          ) : (
            <div className="space-y-6">
              <p className="text-xs text-muted-foreground">
                We hope you enjoyed your meal! Please rate the individual dishes below to help us improve:
              </p>
              
              {order.items.map((item: any) => {
                const prodId = item.productId;
                const state = reviewStates[prodId] || {
                  rating: 5,
                  comment: "",
                  images: "",
                  submitted: false,
                  error: "",
                  pending: false,
                };
                
                // Unsplash mock review images
                const mockFoodPhotos = [
                  "https://images.unsplash.com/photo-1540189549336-e6e99c3679fe?w=400&auto=format&fit=crop&q=80",
                  "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=400&auto=format&fit=crop&q=80",
                  "https://images.unsplash.com/photo-1484723091739-30a097e8f929?w=400&auto=format&fit=crop&q=80"
                ];

                const setReviewField = (field: string, val: any) => {
                  setReviewStates(prev => ({
                    ...prev,
                    [prodId]: { ...state, [field]: val }
                  }));
                };

                const handleSubmit = async () => {
                  if (!state.comment.trim()) {
                    setReviewField("error", "Please write a comment for your review.");
                    return;
                  }
                  
                  setReviewField("pending", true);
                  setReviewField("error", "");
                  
                  const res = await submitProductReview({
                    productId: prodId,
                    rating: state.rating,
                    comment: state.comment,
                    images: state.images,
                  });
                  
                  if (res.success) {
                    setReviewField("submitted", true);
                  } else {
                    setReviewField("error", res.error || "Failed to submit review");
                  }
                  setReviewField("pending", false);
                };

                return (
                  <div key={item.id} className="p-4 border border-border/50 rounded-2xl flex flex-col md:flex-row gap-5 items-start bg-muted/10">
                    <div className="relative w-16 h-16 rounded-xl overflow-hidden bg-muted shrink-0 mx-auto md:mx-0">
                      <Image src={item.product.image} alt={item.product.name} fill className="object-cover" />
                    </div>
                    
                    <div className="flex-1 space-y-3 w-full">
                      <div>
                        <h4 className="font-bold text-xs text-foreground text-center md:text-left">{item.product.name}</h4>
                        <p className="text-[10px] text-muted-foreground mt-0.5 text-center md:text-left">Prepared in {item.product.prepTime} minutes</p>
                      </div>
                      
                      {state.submitted ? (
                        <div className="flex items-center gap-1.5 text-emerald-500 font-bold text-xs py-2 bg-emerald-500/5 px-3.5 rounded-xl border border-emerald-500/10 animate-fade-in justify-center md:justify-start">
                          <Check className="w-4 h-4 stroke-[3]" /> Review Submitted! Thank you.
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {state.error && (
                            <p className="text-[10px] text-destructive font-bold">{state.error}</p>
                          )}
                          
                          {/* Star rating selector */}
                          <div className="flex items-center gap-1.5 justify-center md:justify-start">
                            <span className="text-[10px] font-bold uppercase text-muted-foreground tracking-wider">Rating:</span>
                            <div className="flex items-center text-amber-500">
                              {Array.from({ length: 5 }).map((_, i) => (
                                <button
                                  key={i}
                                  type="button"
                                  onClick={() => setReviewField("rating", i + 1)}
                                  className="hover:scale-110 transition-transform p-0.5"
                                >
                                  <Star
                                    className={`w-5 h-5 ${
                                      i < state.rating ? "fill-current text-amber-500" : "text-border"
                                    }`}
                                  />
                                </button>
                              ))}
                            </div>
                          </div>
                          
                          {/* Comment input */}
                          <textarea
                            rows={2}
                            value={state.comment}
                            onChange={(e) => setReviewField("comment", e.target.value)}
                            placeholder="Write your review about taste, spices, and packaging..."
                            className="w-full bg-background border border-border rounded-xl p-3 text-xs outline-none focus:border-primary resize-none"
                          />
                          
                          {/* Mock Photo Uploader */}
                          <div className="space-y-1.5">
                            <span className="text-[10px] font-bold uppercase text-muted-foreground tracking-wider block">Add review photo (Simulated):</span>
                            <div className="flex flex-wrap gap-2 items-center">
                              {mockFoodPhotos.map((photo, idx) => {
                                const isSelected = state.images === photo;
                                return (
                                  <button
                                    key={photo}
                                    type="button"
                                    onClick={() => setReviewField("images", isSelected ? "" : photo)}
                                    className={`relative w-12 h-12 rounded-lg overflow-hidden border transition-all ${
                                      isSelected ? "border-primary ring-2 ring-primary/20 scale-95" : "border-border hover:brightness-95"
                                    }`}
                                  >
                                    <Image src={photo} alt="food suggestion" fill className="object-cover" />
                                    {isSelected && (
                                      <div className="absolute inset-0 bg-primary/20 flex items-center justify-center text-white">
                                        <Check className="w-5 h-5 stroke-[3]" />
                                      </div>
                                    )}
                                  </button>
                                );
                              })}
                              
                              <button
                                type="button"
                                onClick={() => {
                                  const url = prompt("Paste any image URL to simulate upload:");
                                  if (url) setReviewField("images", url);
                                }}
                                className="w-12 h-12 rounded-lg border border-dashed border-border hover:bg-muted text-muted-foreground flex flex-col items-center justify-center gap-1 transition-all"
                              >
                                <Plus className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                          
                          {/* Submit Action */}
                          <div className="flex justify-end pt-1">
                            <button
                              type="button"
                              disabled={state.pending}
                              onClick={handleSubmit}
                              className="flex items-center gap-1 bg-primary hover:bg-primary-hover text-white text-[10px] font-bold uppercase tracking-wider py-2 px-4 rounded-xl transition-all shadow-md shadow-orange-500/10 disabled:opacity-50"
                            >
                              {state.pending && <Loader2 className="w-3 h-3 animate-spin" />}
                              Submit Feedback
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* 4. Order Details Receipt summary */}
      <div className="bg-card border border-border/40 p-6 sm:p-8 rounded-3xl shadow-sm space-y-6">
        <h3 className="font-extrabold text-sm uppercase tracking-wider text-muted-foreground border-b border-border/40 pb-3">
          Receipt Details
        </h3>

        {/* Items List */}
        <div className="space-y-4">
          {order.items.map((item: any) => (
            <div key={item.id} className="flex gap-4 items-center">
              <div className="relative w-14 h-14 rounded-xl overflow-hidden bg-muted flex-shrink-0">
                <Image
                  src={item.product.image}
                  alt={item.product.name}
                  fill
                  className="object-cover"
                />
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="font-bold text-sm text-foreground line-clamp-1 leading-snug">{item.product.name}</h4>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {item.quantity} × ₹{item.price.toFixed(0)}
                </p>
              </div>
              <span className="text-sm font-bold text-foreground">₹{(item.price * item.quantity).toFixed(0)}</span>
            </div>
          ))}
        </div>

        {/* Address and Receipt Summary Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-6 border-t border-border/40">
          <div className="space-y-1.5 text-xs text-muted-foreground">
            <span className="font-bold uppercase tracking-wider text-foreground">Delivery Address</span>
            <p className="text-sm font-bold text-foreground mt-0.5">{order.customerName}</p>
            <p className="leading-relaxed">
              {order.address}, {order.city}, {order.zipCode}
            </p>
            <p>Phone: {order.customerPhone}</p>
          </div>

          <div className="space-y-2 text-xs font-medium self-end sm:text-right">
            <div className="flex justify-between sm:justify-end gap-6 text-muted-foreground">
              <span>Subtotal</span>
              <span className="text-foreground">₹{subtotal.toFixed(0)}</span>
            </div>
            <div className="flex justify-between sm:justify-end gap-6 text-muted-foreground">
              <span>Delivery Fee</span>
              <span className="text-foreground">₹{deliveryFee.toFixed(0)}</span>
            </div>
            <div className="flex justify-between sm:justify-end gap-6 text-muted-foreground">
              <span>GST (5%)</span>
              <span className="text-foreground">₹{tax.toFixed(0)}</span>
            </div>
            <div className="flex justify-between sm:justify-end gap-6 font-extrabold text-sm text-foreground pt-3 border-t border-dashed border-border">
              <span>Grand Total Paid</span>
              <span className="text-primary text-base">₹{order.total.toFixed(0)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom CTAs */}
      <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
        <Link
          href="/menu"
          className="flex w-full sm:w-auto items-center justify-center gap-1.5 bg-primary hover:bg-primary-hover text-white text-sm font-semibold h-11 px-6 rounded-xl transition-all shadow-md shadow-orange-500/10"
        >
          Continue Shopping <ArrowRight className="w-4 h-4" />
        </Link>
        <Link
          href="/"
          className="flex w-full sm:w-auto items-center justify-center text-sm font-semibold h-11 px-6 rounded-xl border border-border bg-card hover:bg-muted text-foreground transition-all"
        >
          Return Home
        </Link>
      </div>

    </div>
  );
}
