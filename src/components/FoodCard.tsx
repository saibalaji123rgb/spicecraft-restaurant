"use client";

import { useCart } from "@/context/CartContext";
import { Star, Clock, Flame, Leaf, HelpCircle, Heart } from "lucide-react";
import Image from "next/image";
import { useEffect, useState } from "react";

export interface ProductType {
  id: string;
  name: string;
  description: string;
  price: number;
  image: string;
  rating: number;
  prepTime: number;
  dietary: string;
  isAvailable: boolean;
  isFeatured: boolean;
  categoryId: string;
  category?: {
    name: string;
  };
}

interface FoodCardProps {
  product: ProductType;
  onViewDetails: (product: ProductType) => void;
}

export default function FoodCard({ product, onViewDetails }: FoodCardProps) {
  const { addToCart } = useCart();
  const [isWishlisted, setIsWishlisted] = useState(false);

  useEffect(() => {
    const checkWishlist = async () => {
      // Optimistic check: only fetch if session cookie exists
      const isSessionActive = document.cookie.includes("spicecraft_session");
      if (!isSessionActive) return;

      try {
        const { getCustomerWishlist } = await import("@/app/actions/customer");
        const list = await getCustomerWishlist();
        setIsWishlisted(list.some((item) => item.id === product.id));
      } catch (err) {
        console.error("Failed to load wishlist status:", err);
      }
    };
    checkWishlist();
  }, [product.id]);

  const handleWishlistToggle = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const { toggleWishlist } = await import("@/app/actions/customer");
      const res = await toggleWishlist(product.id);
      if (res.success) {
        setIsWishlisted(!!res.wishlisted);
      } else {
        alert(res.error || "Please log in to manage your wishlist.");
      }
    } catch (err) {
      console.error("Error toggling wishlist:", err);
    }
  };

  const dietaryTags = product.dietary
    ? product.dietary.split(",").map((t) => t.trim().toLowerCase()).filter(Boolean)
    : [];

  const handleAddToCart = (e: React.MouseEvent) => {
    e.stopPropagation(); // Avoid triggering onViewDetails modal
    if (!product.isAvailable) return;
    addToCart({
      id: product.id,
      name: product.name,
      price: product.price,
      image: product.image,
      prepTime: product.prepTime,
      dietary: product.dietary,
    });
  };

  return (
    <div
      onClick={() => onViewDetails(product)}
      className="group relative flex flex-col justify-between overflow-hidden rounded-3xl bg-card border border-border/40 hover:border-border hover:shadow-xl hover:shadow-orange-500/5 dark:hover:shadow-orange-500/[0.02] -translate-y-0 hover:-translate-y-1.5 transition-all duration-300 cursor-pointer h-full"
    >
      {/* Top Section / Image */}
      <div>
        <div className="relative aspect-video w-full overflow-hidden bg-muted">
          <Image
            src={product.image}
            alt={product.name}
            fill
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            className="object-cover transition-transform duration-500 group-hover:scale-105"
            priority={product.isFeatured}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
          
          {/* Prep Time Badge */}
          <div className="absolute top-3 left-3 flex items-center gap-1 bg-background/90 dark:bg-card/90 backdrop-blur-md text-[10px] font-bold px-2.5 py-1 rounded-full shadow-sm text-foreground">
            <Clock className="w-3.5 h-3.5 text-primary" />
            <span>{product.prepTime} mins</span>
          </div>

          {/* Wishlist Heart Button */}
          <button
            onClick={handleWishlistToggle}
            className="absolute top-3 right-3 z-10 p-1.5 rounded-full bg-black/40 hover:bg-black/60 backdrop-blur-md transition-all text-white border border-white/10 hover:scale-110 active:scale-95"
            aria-label="Add to wishlist"
          >
            <Heart className={`w-4 h-4 transition-colors ${isWishlisted ? "fill-red-500 text-red-500" : "text-white"}`} />
          </button>

          {/* Availability Alert overlay */}
          {!product.isAvailable && (
            <div className="absolute inset-0 bg-black/60 backdrop-blur-[2px] flex items-center justify-center">
              <span className="text-white text-xs font-extrabold tracking-wider bg-destructive px-3 py-1.5 rounded-full shadow-lg">
                SOLD OUT
              </span>
            </div>
          )}
        </div>

        {/* Info Content */}
        <div className="p-5 space-y-2">
          {/* Tags */}
          {dietaryTags.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {dietaryTags.map((tag) => {
                if (tag === "spicy") {
                  return (
                    <span key={tag} className="inline-flex items-center gap-0.5 bg-red-500/10 dark:bg-red-500/20 text-red-600 dark:text-red-400 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
                      <Flame className="w-3 h-3" /> Spicy
                    </span>
                  );
                }
                if (tag === "vegetarian" || tag === "vegan") {
                  return (
                    <span key={tag} className="inline-flex items-center gap-0.5 bg-emerald-500/10 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
                      <Leaf className="w-3 h-3" /> {tag}
                    </span>
                  );
                }
                return (
                  <span key={tag} className="bg-amber-500/10 dark:bg-amber-500/20 text-amber-600 dark:text-amber-400 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
                    {tag}
                  </span>
                );
              })}
            </div>
          )}

          {/* Title & Rating */}
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-bold text-base leading-tight text-foreground group-hover:text-primary transition-colors line-clamp-1">
              {product.name}
            </h3>
            <div className="flex items-center gap-0.5 shrink-0 bg-amber-500/10 text-amber-600 dark:text-amber-400 text-[11px] font-extrabold px-2 py-0.5 rounded-md">
              <Star className="w-3 h-3 fill-current" />
              <span>{product.rating.toFixed(1)}</span>
            </div>
          </div>

          {/* Description */}
          <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
            {product.description}
          </p>
        </div>
      </div>

      {/* Bottom price and Cart Actions */}
      <div className="p-5 pt-0 flex items-center justify-between border-t border-border/20 mt-2 pt-3">
        <span className="text-lg font-extrabold tracking-tight text-foreground">
          ₹{product.price.toFixed(0)}
        </span>
        <button
          disabled={!product.isAvailable}
          onClick={handleAddToCart}
          className={`h-9 px-4 rounded-xl text-xs font-bold transition-all shadow-md active:scale-95 ${
            product.isAvailable
              ? "bg-primary hover:bg-primary-hover text-white shadow-orange-500/10 hover:shadow-orange-500/20"
              : "bg-muted text-muted-foreground cursor-not-allowed shadow-none"
          }`}
        >
          Add to Cart
        </button>
      </div>
    </div>
  );
}
