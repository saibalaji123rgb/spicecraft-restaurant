"use client";

import { useCart } from "@/context/CartContext";
import { Star, Clock, Flame, Leaf, X, Plus, Minus, MessageSquare, Calendar, Loader2 } from "lucide-react";
import Image from "next/image";
import { useEffect, useState } from "react";
import { ProductType } from "./FoodCard";
import { getProductReviews, recordRecentlyViewed } from "@/app/actions/customer";

interface ReviewType {
  id: string;
  rating: number;
  comment: string;
  images: string | null;
  userName: string;
  createdAt: Date;
}

interface FoodDetailModalProps {
  product: ProductType | null;
  onClose: () => void;
}

export default function FoodDetailModal({ product, onClose }: FoodDetailModalProps) {
  const { addToCart } = useCart();
  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState<"info" | "reviews">("info");
  const [reviews, setReviews] = useState<ReviewType[]>([]);
  const [loadingReviews, setLoadingReviews] = useState(false);

  useEffect(() => {
    if (product) {
      setQuantity(1);
      setActiveTab("info");
      document.body.style.overflow = "hidden";
      
      // Record recently viewed
      recordRecentlyViewed(product.id).catch((err) => console.error("Error recording view:", err));
      
      // Load reviews
      setLoadingReviews(true);
      getProductReviews(product.id)
        .then((data) => setReviews(data as any))
        .catch((err) => console.error("Error fetching reviews:", err))
        .finally(() => setLoadingReviews(false));
    } else {
      document.body.style.overflow = "unset";
    }
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [product]);

  if (!product) return null;

  const dietaryTags = product.dietary
    ? product.dietary.split(",").map((t) => t.trim().toLowerCase()).filter(Boolean)
    : [];

  const handleAddToCart = () => {
    addToCart({
      id: product.id,
      name: product.name,
      price: product.price,
      image: product.image,
      prepTime: product.prepTime,
      dietary: product.dietary,
    }, quantity);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop overlay */}
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-sm animate-fade-in"
        onClick={onClose}
      />

      {/* Modal Dialog */}
      <div className="relative z-10 w-full max-w-2xl bg-card border border-border/40 rounded-3xl shadow-2xl overflow-hidden flex flex-col md:flex-row h-[90vh] md:h-[70vh] animate-scale-up">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-20 p-1.5 bg-black/40 text-white rounded-full hover:bg-black/60 transition-colors"
          aria-label="Close details"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Product Image Section */}
        <div className="relative w-full md:w-1/2 aspect-video md:aspect-auto h-48 md:h-auto bg-muted">
          <Image
            src={product.image}
            alt={product.name}
            fill
            sizes="(max-width: 768px) 100vw, 50vw"
            className="object-cover animate-scale-up"
          />
          {!product.isAvailable && (
            <div className="absolute inset-0 bg-black/60 backdrop-blur-[2px] flex items-center justify-center">
              <span className="text-white text-sm font-extrabold tracking-wider bg-destructive px-4 py-2 rounded-full shadow-lg">
                SOLD OUT
              </span>
            </div>
          )}
        </div>

        {/* Product Info / Tabs Section */}
        <div className="w-full md:w-1/2 p-6 md:p-8 flex flex-col justify-between overflow-hidden">
          <div className="flex flex-col h-[calc(100%-80px)] overflow-hidden">
            {/* Header info */}
            <div className="space-y-1 shrink-0">
              {product.category?.name && (
                <span className="text-[10px] font-bold text-primary tracking-wider uppercase">
                  {product.category.name}
                </span>
              )}
              <h2 className="text-xl font-extrabold text-foreground leading-tight">
                {product.name}
              </h2>
              
              {/* Stats Mini Row */}
              <div className="flex items-center gap-3 text-xs font-semibold text-muted-foreground pt-1 pb-3">
                <span className="flex items-center gap-0.5 text-amber-500 font-extrabold">
                  <Star className="w-3.5 h-3.5 fill-current" />
                  {product.rating.toFixed(1)}
                </span>
                <span>•</span>
                <span className="flex items-center gap-0.5">
                  <Clock className="w-3.5 h-3.5 text-primary" /> {product.prepTime} mins
                </span>
              </div>
            </div>

            {/* Tab selection buttons */}
            <div className="flex border-b border-border/40 shrink-0">
              <button
                onClick={() => setActiveTab("info")}
                className={`flex-1 pb-2.5 text-xs font-bold uppercase tracking-wider border-b-2 text-center transition-all ${
                  activeTab === "info"
                    ? "border-primary text-primary"
                    : "border-transparent text-muted-foreground hover:text-foreground"
                }`}
              >
                Description
              </button>
              <button
                onClick={() => setActiveTab("reviews")}
                className={`flex-1 pb-2.5 text-xs font-bold uppercase tracking-wider border-b-2 text-center transition-all ${
                  activeTab === "reviews"
                    ? "border-primary text-primary"
                    : "border-transparent text-muted-foreground hover:text-foreground"
                }`}
              >
                Reviews ({reviews.length})
              </button>
            </div>

            {/* Tab scrollable body content */}
            <div className="flex-1 overflow-y-auto pt-4 pr-1">
              {activeTab === "info" ? (
                <div className="space-y-4 animate-scale-up">
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {product.description}
                  </p>

                  {/* Dietary Information */}
                  {dietaryTags.length > 0 && (
                    <div className="space-y-2 pt-2">
                      <h4 className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                        Dietary Information
                      </h4>
                      <div className="flex flex-wrap gap-1.5">
                        {dietaryTags.map((tag) => {
                          if (tag === "spicy") {
                            return (
                              <span key={tag} className="inline-flex items-center gap-0.5 bg-red-500/10 dark:bg-red-500/20 text-red-600 dark:text-red-400 text-[10px] font-bold px-2.5 py-1 rounded-full">
                                <Flame className="w-3 h-3" /> Spicy
                              </span>
                            );
                          }
                          if (tag === "vegetarian" || tag === "vegan") {
                            return (
                              <span key={tag} className="inline-flex items-center gap-0.5 bg-emerald-500/10 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-[10px] font-bold px-2.5 py-1 rounded-full">
                                <Leaf className="w-3 h-3" /> {tag}
                              </span>
                            );
                          }
                          return (
                            <span key={tag} className="bg-amber-500/10 dark:bg-amber-500/20 text-amber-600 dark:text-amber-400 text-[10px] font-bold px-2.5 py-1 rounded-full uppercase">
                              {tag}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-4 animate-scale-up">
                  {loadingReviews ? (
                    <div className="py-10 text-center">
                      <Loader2 className="w-6 h-6 animate-spin text-primary mx-auto" />
                      <p className="text-[11px] text-muted-foreground mt-2">Loading reviews...</p>
                    </div>
                  ) : reviews.length === 0 ? (
                    <div className="py-10 text-center text-xs text-muted-foreground">
                      <MessageSquare className="w-8 h-8 text-muted-foreground/40 mx-auto mb-2" />
                      No reviews submitted yet for this dish.
                    </div>
                  ) : (
                    <div className="space-y-3.5">
                      {reviews.map((rev) => (
                        <div key={rev.id} className="p-3 border border-border/40 rounded-2xl bg-muted/20 space-y-2">
                          <div className="flex items-center justify-between text-[10px]">
                            <span className="font-bold text-foreground">{rev.userName}</span>
                            <span className="text-muted-foreground flex items-center gap-0.5">
                              <Calendar className="w-3 h-3" />
                              {new Date(rev.createdAt).toLocaleDateString()}
                            </span>
                          </div>
                          <div className="flex items-center text-amber-500">
                            {Array.from({ length: 5 }).map((_, i) => (
                              <Star
                                key={i}
                                className={`w-3 h-3 ${
                                  i < rev.rating ? "fill-current" : "text-border"
                                }`}
                              />
                            ))}
                          </div>
                          <p className="text-[11px] text-muted-foreground leading-normal">{rev.comment}</p>
                          {rev.images && (
                            <div className="flex gap-1.5 pt-1">
                              {rev.images.split(",").map((img, idx) => (
                                <div key={idx} className="relative w-12 h-12 rounded-lg overflow-hidden border border-border shrink-0">
                                  <Image src={img} alt="review image" fill className="object-cover" />
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Pricing, Quantity, & Add to Cart Controls */}
          <div className="border-t border-border/40 pt-4 shrink-0 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[10px] text-muted-foreground uppercase">Price</span>
                <p className="text-xl font-black text-foreground">₹{product.price.toFixed(0)}</p>
              </div>

              {product.isAvailable && (
                <div className="flex items-center border border-border bg-background rounded-xl h-9 px-2">
                  <button
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="p-1 hover:text-primary transition-colors"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="text-xs font-bold w-6 text-center select-none">
                    {quantity}
                  </span>
                  <button
                    onClick={() => setQuantity((q) => q + 1)}
                    className="p-1 hover:text-primary transition-colors"
                    aria-label="Increase quantity"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>

            <button
              disabled={!product.isAvailable}
              onClick={handleAddToCart}
              className={`w-full flex items-center justify-center text-xs font-bold uppercase tracking-wider h-11 rounded-xl transition-all shadow-md active:scale-95 ${
                product.isAvailable
                  ? "bg-primary hover:bg-primary-hover text-white shadow-orange-500/10"
                  : "bg-muted text-muted-foreground cursor-not-allowed shadow-none"
              }`}
            >
              {product.isAvailable ? `Add to Cart • ₹${(product.price * quantity).toFixed(0)}` : "Unavailable"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
