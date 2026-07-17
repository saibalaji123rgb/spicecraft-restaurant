"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { Search, ArrowRight, Star, Clock, Heart, Shield, Sparkles, RefreshCw } from "lucide-react";
import { useCart } from "@/context/CartContext";
import FoodCard, { ProductType } from "./FoodCard";
import FoodDetailModal from "./FoodDetailModal";

interface CategoryType {
  id: string;
  name: string;
  slug: string;
  image: string;
}

interface HomeClientProps {
  featuredProducts: ProductType[];
  categories: CategoryType[];
  recentlyViewed: ProductType[];
  recommended: ProductType[];
  popularNearYou: ProductType[];
  lastOrder: any;
}

export default function HomeClient({
  featuredProducts,
  categories,
  recentlyViewed = [],
  recommended = [],
  popularNearYou = [],
  lastOrder,
}: HomeClientProps) {
  const router = useRouter();
  const { addToCart } = useCart();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedProduct, setSelectedProduct] = useState<ProductType | null>(null);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/menu?search=${encodeURIComponent(searchQuery.trim())}`);
    } else {
      router.push("/menu");
    }
  };

  const selectCategory = (slug: string) => {
    router.push(`/menu?category=${slug}`);
  };

  const handleReorder = () => {
    if (!lastOrder || !lastOrder.items) return;
    lastOrder.items.forEach((item: any) => {
      if (item.product) {
        addToCart({
          id: item.product.id,
          name: item.product.name,
          price: item.price,
          image: item.product.image,
          prepTime: item.product.prepTime ?? 15,
          dietary: item.product.dietary ?? "",
        }, item.quantity);
      }
    });
    router.push("/checkout");
  };

  return (
    <div className="flex flex-col min-h-screen">
      {/* 1. Hero Section */}
      <section className="relative overflow-hidden py-16 lg:py-24 bg-slate-50 dark:bg-slate-950 border-b border-border/20">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(249,115,22,0.1),rgba(255,255,255,0))] dark:bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(249,115,22,0.06),rgba(0,0,0,0))]" />
        
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Text Content */}
          <div className="space-y-8 text-center lg:text-left lg:col-span-7">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-orange-500/10 text-orange-600 dark:text-orange-400 text-xs font-bold uppercase tracking-wider">
              <span className="w-2 h-2 rounded-full bg-orange-500 animate-ping" />
              Gourmet Eats Delivered Fresh
            </div>
            
            <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-foreground leading-[1.1]">
              Savor the Finest Flavors, <br />
              <span className="bg-gradient-to-r from-orange-500 via-amber-500 to-yellow-500 bg-clip-text text-transparent">
                At Your Doorstep.
              </span>
            </h1>
            
            <p className="text-base sm:text-lg text-muted-foreground max-w-xl mx-auto lg:mx-0 leading-relaxed">
              SpiceCraft brings signature dishes from top chefs straight to your home. Fresh ingredients, lightning-fast delivery, and premium taste guaranteed.
            </p>

            {/* Search Input Box */}
            <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row items-center gap-3 max-w-lg mx-auto lg:mx-0 bg-card border border-border/60 p-2 rounded-2xl sm:rounded-full shadow-lg">
              <div className="flex items-center gap-2 flex-1 w-full px-3 py-2 sm:py-0">
                <Search className="w-5 h-5 text-muted-foreground shrink-0" />
                <input
                  type="text"
                  placeholder="What are you craving today? (e.g. Truffle, Pizza...)"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="bg-transparent border-0 outline-none text-sm w-full text-foreground placeholder:text-muted-foreground"
                />
              </div>
              <button
                type="submit"
                className="w-full sm:w-auto h-11 px-6 rounded-xl sm:rounded-full bg-primary hover:bg-primary-hover text-white text-sm font-semibold transition-all shadow-md shadow-orange-500/10"
              >
                Search Menu
              </button>
            </form>

            {/* Reorder Banner (Continue Previous Order) */}
            {lastOrder && (
              <div className="max-w-lg mx-auto lg:mx-0 p-4 rounded-2xl border border-primary/20 bg-orange-500/[0.03] flex items-center justify-between gap-4 animate-scale-up">
                <div className="min-w-0">
                  <span className="text-[9px] font-extrabold uppercase tracking-wider text-primary block">Welcome Back!</span>
                  <h4 className="font-bold text-xs text-foreground mt-0.5 truncate">Continue your previous order?</h4>
                  <p className="text-[10px] text-muted-foreground truncate">
                    {lastOrder.items.map((i: any) => i.product?.name).join(", ")}
                  </p>
                </div>
                <button
                  onClick={handleReorder}
                  className="flex items-center gap-1 bg-primary hover:bg-primary-hover text-white text-[10px] font-bold uppercase tracking-wider h-9 px-3.5 rounded-xl shrink-0 transition-all shadow-sm"
                >
                  <RefreshCw className="w-3 h-3" /> Reorder All
                </button>
              </div>
            )}

            {/* Micro Stats */}
            <div className="grid grid-cols-3 gap-4 pt-4 border-t border-border/40 max-w-md mx-auto lg:mx-0">
              <div>
                <p className="text-2xl font-black text-foreground">50+</p>
                <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold mt-0.5">Specialties</p>
              </div>
              <div>
                <p className="text-2xl font-black text-foreground">15 min</p>
                <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold mt-0.5">Avg Delivery</p>
              </div>
              <div>
                <p className="text-2xl font-black text-foreground">4.9/5</p>
                <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold mt-0.5">Customer Rating</p>
              </div>
            </div>
          </div>

          {/* Featured Image Graphic */}
          <div className="relative aspect-square w-full max-w-[400px] mx-auto lg:max-w-none lg:col-span-5 flex items-center justify-center">
            {/* Background decorative circles */}
            <div className="absolute w-[80%] h-[80%] bg-gradient-to-tr from-orange-500/20 to-amber-500/10 rounded-full blur-3xl animate-pulse" />
            <div className="relative w-full h-full rounded-[2.5rem] overflow-hidden shadow-2xl border border-border/40 bg-card">
              <Image
                src="https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=800&auto=format&fit=crop&q=80"
                alt="Gourmet Burger Specialty"
                fill
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover object-center"
                priority
              />
              {/* Overlay floating card */}
              <div className="absolute bottom-6 left-6 right-6 p-4 glass rounded-2xl shadow-xl flex items-center gap-4">
                <div className="relative w-12 h-12 rounded-xl overflow-hidden bg-muted flex-shrink-0">
                  <Image
                    src="https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=100&auto=format&fit=crop&q=80"
                    alt="Burger Thumbnail"
                    fill
                    className="object-cover"
                  />
                </div>
                <div className="flex-1">
                  <h4 className="font-bold text-sm text-foreground">Classic Angus Beef Burger</h4>
                  <div className="flex items-center gap-1 mt-0.5">
                    <Star className="w-3.5 h-3.5 fill-current text-amber-500" />
                    <span className="text-xs font-bold text-foreground">4.8</span>
                    <span className="text-[10px] text-muted-foreground">(4.2k orders)</span>
                  </div>
                </div>
                <span className="text-sm font-black text-primary">₹299</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Horizontal Categories Section */}
      <section className="py-12 bg-background">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-4 text-center sm:text-left">
            <div>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
                Browse by Category
              </h2>
              <p className="text-sm text-muted-foreground mt-1">
                Explore our handpicked collection of chef-crafted delicacies.
              </p>
            </div>
            <Link
              href="/menu"
              className="inline-flex items-center justify-center gap-1.5 text-sm font-bold text-primary hover:text-primary-hover group transition-colors"
            >
              See All Menu <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {categories.map((category) => (
              <div
                key={category.id}
                onClick={() => selectCategory(category.slug)}
                className="group relative h-36 rounded-2xl overflow-hidden cursor-pointer border border-border/40 hover:border-primary transition-all duration-300 shadow-sm"
              >
                <Image
                  src={category.image}
                  alt={category.name}
                  fill
                  sizes="200px"
                  className="object-cover filter brightness-[0.75] transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                <div className="absolute bottom-4 left-4 right-4 text-left">
                  <h3 className="font-bold text-white text-base leading-tight">
                    {category.name}
                  </h3>
                  <span className="inline-flex items-center text-[10px] text-orange-400 font-bold uppercase tracking-wider mt-1 group-hover:translate-x-1 transition-transform">
                    Explore <ArrowRight className="w-3 h-3 ml-0.5" />
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 2.5. Recently Viewed Section */}
      {recentlyViewed.length > 0 && (
        <section className="py-10 bg-slate-50 dark:bg-slate-950/20 border-t border-border/10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <h3 className="text-lg font-extrabold text-foreground mb-6 flex items-center gap-2">
              <Clock className="w-5 h-5 text-primary" /> Recently Viewed Foods
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {recentlyViewed.slice(0, 4).map((product) => (
                <FoodCard
                  key={product.id}
                  product={product}
                  onViewDetails={setSelectedProduct}
                />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 3. Featured Products Section */}
      <section className="py-12 bg-slate-50 dark:bg-slate-950 border-t border-border/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-4 text-center sm:text-left">
            <div>
              <span className="text-xs font-bold tracking-wider text-primary uppercase">Chef's Selection</span>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground mt-1">
                Featured Delicacies
              </h2>
            </div>
            <Link
              href="/menu"
              className="inline-flex items-center justify-center gap-1.5 text-sm font-bold text-primary hover:text-primary-hover group transition-colors"
            >
              View Full Menu <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredProducts.map((product) => (
              <FoodCard
                key={product.id}
                product={product}
                onViewDetails={setSelectedProduct}
              />
            ))}
          </div>
        </div>
      </section>

      {/* 3.5. Recommended & Popular Near You Grid */}
      <section className="py-12 bg-background border-t border-border/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-2 gap-12">
          
          {/* AI Recommended Section */}
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-extrabold text-foreground flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-primary" /> Recommended For You
              </h3>
              <span className="text-[10px] font-bold uppercase tracking-wider bg-orange-500/10 text-primary px-2.5 py-0.5 rounded-full">
                AI Powered
              </span>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {recommended.map((product) => (
                <div
                  key={product.id}
                  onClick={() => setSelectedProduct(product)}
                  className="p-3 border border-border/40 hover:border-primary rounded-2xl flex gap-3 items-center bg-card shadow-sm cursor-pointer hover:shadow-md transition-all"
                >
                  <div className="relative w-16 h-16 rounded-xl overflow-hidden bg-muted shrink-0">
                    <Image src={product.image} alt={product.name} fill className="object-cover" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h4 className="font-bold text-xs text-foreground truncate">{product.name}</h4>
                    <span className="text-xs font-bold text-primary mt-1 block">₹{product.price}</span>
                    <div className="flex items-center gap-0.5 text-amber-500 text-[10px] font-bold mt-1">
                      <Star className="w-3 h-3 fill-current" /> {product.rating.toFixed(1)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Popular Near You Section */}
          <div className="space-y-6">
            <h3 className="text-xl font-extrabold text-foreground flex items-center gap-2">
              <Heart className="w-5 h-5 text-primary fill-primary" /> Popular Near You
            </h3>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {popularNearYou.map((product) => (
                <div
                  key={product.id}
                  onClick={() => setSelectedProduct(product)}
                  className="p-3 border border-border/40 hover:border-primary rounded-2xl flex gap-3 items-center bg-card shadow-sm cursor-pointer hover:shadow-md transition-all"
                >
                  <div className="relative w-16 h-16 rounded-xl overflow-hidden bg-muted shrink-0">
                    <Image src={product.image} alt={product.name} fill className="object-cover" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h4 className="font-bold text-xs text-foreground truncate">{product.name}</h4>
                    <span className="text-xs font-bold text-primary mt-1 block">₹{product.price}</span>
                    <div className="flex items-center gap-0.5 text-muted-foreground text-[10px] font-semibold mt-1">
                      <Clock className="w-3 h-3 text-primary" /> {product.prepTime} mins prep
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>
      </section>

      {/* 4. Why SpiceCraft / Value Prop */}
      <section className="py-16 bg-background border-t border-border/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-12">
          <div className="max-w-2xl mx-auto space-y-3">
            <span className="text-xs font-bold tracking-wider text-primary uppercase">Our Promise</span>
            <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-foreground">
              Why Gourmands Choose SpiceCraft
            </h2>
            <p className="text-sm sm:text-base text-muted-foreground">
              We focus on delivering high-quality taste, hygiene, and unmatched speed with every single order.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="p-8 rounded-3xl border border-border/40 bg-card hover:shadow-xl transition-all duration-300 space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-orange-500/10 text-orange-500 flex items-center justify-center mx-auto">
                <Heart className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold">Premium Quality Ingredients</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                We partner with organic farms and certified suppliers to ensure every dish starts with clean, premium produce.
              </p>
            </div>

            <div className="p-8 rounded-3xl border border-border/40 bg-card hover:shadow-xl transition-all duration-300 space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-orange-500/10 text-orange-500 flex items-center justify-center mx-auto">
                <Shield className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold">Hygiene Guaranteed</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                All foods are prepared in strictly audited kitchens following highest standards, packed in premium tamper-proof boxes.
              </p>
            </div>

            <div className="p-8 rounded-3xl border border-border/40 bg-card hover:shadow-xl transition-all duration-300 space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-orange-500/10 text-orange-500 flex items-center justify-center mx-auto">
                <Clock className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold">Under 25 Mins Delivery</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Our custom heat-insulated logistics ensure your food arrives piping hot, exactly as the chef intended, in minutes.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Product Detail Modal */}
      {selectedProduct && (
        <FoodDetailModal
          product={selectedProduct}
          onClose={() => setSelectedProduct(null)}
        />
      )}
    </div>
  );
}
