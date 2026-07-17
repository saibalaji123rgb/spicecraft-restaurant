"use client";

import { useState, useTransition, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, SlidersHorizontal, Flame, Leaf, Eye, X, Loader2, Clock } from "lucide-react";
import Image from "next/image";
import FoodCard, { ProductType } from "@/components/FoodCard";
import FoodDetailModal from "@/components/FoodDetailModal";

interface CategoryType {
  id: string;
  name: string;
  slug: string;
  image: string;
}

interface MenuClientProps {
  products: ProductType[];
  categories: CategoryType[];
  recentlyViewed?: ProductType[];
}

export default function MenuClient({ products, categories, recentlyViewed = [] }: MenuClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const [selectedProduct, setSelectedProduct] = useState<ProductType | null>(null);
  const [showFiltersMobile, setShowFiltersMobile] = useState(false);

  // Extract current filters from URL search params
  const currentCategory = searchParams.get("category") || "all";
  const currentSearch = searchParams.get("search") || "";
  const currentSort = searchParams.get("sort") || "popular";
  const currentDietary = searchParams.get("dietary")?.split(",").filter(Boolean) || [];

  // Local state for instant feedback on text typing, while using transitions for data fetching
  const [localSearch, setLocalSearch] = useState(currentSearch);

  // Apply URL param modifications
  const updateFilters = (updates: {
    category?: string;
    search?: string;
    sort?: string;
    dietary?: string[];
  }) => {
    const params = new URLSearchParams(searchParams.toString());

    if (updates.category !== undefined) {
      if (updates.category === "all") {
        params.delete("category");
      } else {
        params.set("category", updates.category);
      }
    }

    if (updates.search !== undefined) {
      if (!updates.search) {
        params.delete("search");
      } else {
        params.set("search", updates.search);
      }
    }

    if (updates.sort !== undefined) {
      params.set("sort", updates.sort);
    }

    if (updates.dietary !== undefined) {
      if (updates.dietary.length === 0) {
        params.delete("dietary");
      } else {
        params.set("dietary", updates.dietary.join(","));
      }
    }

    startTransition(() => {
      router.push(`/menu?${params.toString()}`);
    });
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateFilters({ search: localSearch });
  };

  const handleDietaryToggle = (tag: string) => {
    const nextDietary = currentDietary.includes(tag)
      ? currentDietary.filter((t) => t !== tag)
      : [...currentDietary, tag];
    updateFilters({ dietary: nextDietary });
  };

  const handleClearFilters = () => {
    setLocalSearch("");
    startTransition(() => {
      router.push("/menu");
    });
  };

  const tableParam = searchParams.get("table");
  const [activeTable, setActiveTable] = useState<string | null>(null);

  useEffect(() => {
    if (tableParam) {
      localStorage.setItem("spicecraft_table_number", tableParam);
      setActiveTable(tableParam);
    } else {
      const stored = localStorage.getItem("spicecraft_table_number");
      if (stored) {
        setActiveTable(stored);
      }
    }
  }, [tableParam]);

  // Client-side sorting logic
  const sortedProducts = [...products].sort((a, b) => {
    if (currentSort === "price-asc") return a.price - b.price;
    if (currentSort === "price-desc") return b.price - a.price;
    if (currentSort === "rating") return b.rating - a.rating;
    return 0; // Default fallback is natural sorting (by order of database / id)
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex-1 flex flex-col">
      {activeTable && (
        <div className="mb-6 p-4 rounded-2xl bg-orange-500/10 border border-orange-500/20 text-xs font-bold text-orange-600 dark:text-orange-400 flex items-center justify-between animate-scale-up">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 bg-orange-500 rounded-full animate-ping" />
            <span>Ordering for Table {activeTable} (Gourmet Service)</span>
          </div>
          <button
            onClick={() => {
              localStorage.removeItem("spicecraft_table_number");
              setActiveTable(null);
            }}
            className="text-[10px] font-extrabold uppercase hover:underline hover:text-orange-700"
          >
            Clear Table Context
          </button>
        </div>
      )}
      {/* Search and Sort Header */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-4 mb-8 bg-card border border-border/40 p-4 rounded-3xl shadow-sm">
        <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 bg-muted/50 border border-border/40 px-4 py-2.5 rounded-2xl w-full md:max-w-md focus-within:border-primary transition-colors">
          <Search className="w-5 h-5 text-muted-foreground shrink-0" />
          <input
            type="text"
            placeholder="Search for rolls, burgers, pizzas..."
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
            className="bg-transparent border-0 outline-none text-sm w-full text-foreground placeholder:text-muted-foreground"
          />
          {localSearch && (
            <button
              type="button"
              onClick={() => {
                setLocalSearch("");
                updateFilters({ search: "" });
              }}
              className="p-1 text-muted-foreground hover:text-foreground"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </form>

        <div className="flex items-center gap-3 w-full md:w-auto justify-between md:justify-end">
          <button
            onClick={() => setShowFiltersMobile(!showFiltersMobile)}
            className="md:hidden flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-muted/50 border border-border/40 text-sm font-semibold hover:bg-muted"
          >
            <SlidersHorizontal className="w-4 h-4" /> Filters
          </button>

          <div className="flex items-center gap-2 shrink-0">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider hidden sm:inline">Sort:</span>
            <select
              value={currentSort}
              onChange={(e) => updateFilters({ sort: e.target.value })}
              className="bg-muted/50 border border-border/40 text-sm font-semibold h-10 px-3 rounded-2xl outline-none focus:border-primary text-foreground cursor-pointer"
            >
              <option value="popular">Popularity</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="rating">Rating</option>
            </select>
          </div>
        </div>
      </div>

      <div className="flex gap-8 flex-1 items-start">
        {/* Left Side: Sidebar Filters (Desktop) */}
        <aside className="hidden md:block w-64 bg-card border border-border/40 rounded-3xl p-6 space-y-6 shrink-0 sticky top-24">
          <div>
            <h3 className="font-extrabold text-sm uppercase tracking-wider text-muted-foreground mb-4">Categories</h3>
            <div className="flex flex-col gap-2">
              <button
                onClick={() => updateFilters({ category: "all" })}
                className={`text-left text-sm font-semibold px-3 py-2 rounded-xl transition-all ${
                  currentCategory === "all"
                    ? "bg-primary text-white shadow-md shadow-orange-500/10"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted"
                }`}
              >
                All Menu
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => updateFilters({ category: cat.slug })}
                  className={`text-left text-sm font-semibold px-3 py-2 rounded-xl transition-all ${
                    currentCategory === cat.slug
                      ? "bg-primary text-white shadow-md shadow-orange-500/10"
                      : "text-muted-foreground hover:text-foreground hover:bg-muted"
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>
          </div>

          <div className="border-t border-border/40 pt-6">
            <h3 className="font-extrabold text-sm uppercase tracking-wider text-muted-foreground mb-4">Dietary Preference</h3>
            <div className="space-y-3">
              {[
                { id: "vegetarian", label: "Vegetarian", icon: Leaf },
                { id: "vegan", label: "Vegan", icon: Leaf },
                { id: "spicy", label: "Spicy", icon: Flame },
                { id: "gluten-free", label: "Gluten-Free", icon: null },
              ].map((diet) => {
                const checked = currentDietary.includes(diet.id);
                return (
                  <label key={diet.id} className="flex items-center gap-3 cursor-pointer group">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => handleDietaryToggle(diet.id)}
                      className="w-4 h-4 rounded text-primary focus:ring-primary border-border cursor-pointer accent-orange-500"
                    />
                    <span className="text-sm font-medium text-muted-foreground group-hover:text-foreground flex items-center gap-1">
                      {diet.icon && <diet.icon className={`w-3.5 h-3.5 ${diet.id === "spicy" ? "text-red-500" : "text-emerald-500"}`} />}
                      {diet.label}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>

          {(currentCategory !== "all" || currentSearch || currentDietary.length > 0) && (
            <button
              onClick={handleClearFilters}
              className="w-full text-center text-xs font-bold text-destructive hover:underline pt-2 border-t border-border/40"
            >
              Clear All Filters
            </button>
          )}
        </aside>

        {/* Right Side: Product Grid */}
        <div className="flex-1 w-full space-y-6">
          {/* Active filters summary */}
          {(currentSearch || currentCategory !== "all" || currentDietary.length > 0) && (
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs text-muted-foreground font-semibold uppercase tracking-wider">Active Filters:</span>
              {currentCategory !== "all" && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-orange-500/10 text-orange-600 dark:text-orange-400 text-xs font-bold capitalize">
                  Category: {currentCategory}
                  <button onClick={() => updateFilters({ category: "all" })} className="hover:text-orange-800">×</button>
                </span>
              )}
              {currentSearch && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-orange-500/10 text-orange-600 dark:text-orange-400 text-xs font-bold">
                  Search: "{currentSearch}"
                  <button onClick={() => updateFilters({ search: "" })} className="hover:text-orange-800">×</button>
                </span>
              )}
              {currentDietary.map((diet) => (
                <span key={diet} className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-orange-500/10 text-orange-600 dark:text-orange-400 text-xs font-bold capitalize">
                  {diet}
                  <button onClick={() => handleDietaryToggle(diet)} className="hover:text-orange-800">×</button>
                </span>
              ))}
            </div>
          )}

          {isPending ? (
            <div className="h-64 flex flex-col items-center justify-center text-muted-foreground gap-3">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
              <p className="text-sm font-medium">Filtering menu items...</p>
            </div>
          ) : sortedProducts.length === 0 ? (
            <div className="h-96 border border-border/40 rounded-3xl bg-card flex flex-col items-center justify-center text-center p-8 space-y-4">
              <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center text-muted-foreground">
                <Search className="w-8 h-8" />
              </div>
              <div>
                <h3 className="font-bold text-lg">No dishes found</h3>
                <p className="text-sm text-muted-foreground mt-1 max-w-[280px]">
                  We couldn't find any matches. Try adjusting your search keywords or dietary filters.
                </p>
              </div>
              <button
                onClick={handleClearFilters}
                className="bg-primary hover:bg-primary-hover text-white text-sm font-semibold h-10 px-5 rounded-xl transition-all shadow-md"
              >
                Clear Filters
              </button>
            </div>
          ) : (
            <div className="space-y-10">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {sortedProducts.map((product) => (
                  <FoodCard
                    key={product.id}
                    product={product}
                    onViewDetails={setSelectedProduct}
                  />
                ))}
              </div>

              {/* 3.6 Recently Viewed Sub-Section inside Menu */}
              {recentlyViewed.length > 0 && (
                <div className="border-t border-border/40 pt-10 space-y-4 animate-scale-up">
                  <h3 className="text-sm font-extrabold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                    <Clock className="w-4.5 h-4.5 text-primary" /> Recently Viewed Items
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {recentlyViewed.slice(0, 4).map((product) => (
                      <div
                        key={product.id}
                        onClick={() => setSelectedProduct(product)}
                        className="p-3 border border-border/40 hover:border-primary rounded-2xl flex gap-3 items-center bg-card shadow-sm cursor-pointer hover:shadow-md transition-all duration-300"
                      >
                        <div className="relative w-12 h-12 rounded-xl overflow-hidden bg-muted shrink-0">
                          <Image src={product.image} alt={product.name} fill className="object-cover" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <h4 className="font-bold text-xs text-foreground truncate">{product.name}</h4>
                          <span className="text-xs font-bold text-primary block mt-0.5">₹{product.price}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Mobile Filters Drawer Overlay */}
      {showFiltersMobile && (
        <div className="fixed inset-0 z-50 flex justify-end md:hidden">
          <div className="fixed inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setShowFiltersMobile(false)} />
          <div className="relative z-10 w-full max-w-xs h-full bg-card shadow-2xl flex flex-col justify-between p-6 overflow-y-auto animate-slide-in">
            <div className="space-y-6">
              <div className="flex items-center justify-between border-b border-border/40 pb-4">
                <h2 className="text-base font-extrabold flex items-center gap-1.5"><SlidersHorizontal className="w-4 h-4" /> Menu Filters</h2>
                <button onClick={() => setShowFiltersMobile(false)} className="p-1 hover:bg-muted rounded-lg"><X className="w-5 h-5" /></button>
              </div>

              <div>
                <h3 className="font-extrabold text-xs uppercase tracking-wider text-muted-foreground mb-3">Categories</h3>
                <div className="flex flex-col gap-2">
                  <button
                    onClick={() => {
                      updateFilters({ category: "all" });
                      setShowFiltersMobile(false);
                    }}
                    className={`text-left text-sm font-semibold px-3 py-2 rounded-xl transition-all ${
                      currentCategory === "all" ? "bg-primary text-white" : "text-muted-foreground hover:bg-muted"
                    }`}
                  >
                    All Menu
                  </button>
                  {categories.map((cat) => (
                    <button
                      key={cat.id}
                      onClick={() => {
                        updateFilters({ category: cat.slug });
                        setShowFiltersMobile(false);
                      }}
                      className={`text-left text-sm font-semibold px-3 py-2 rounded-xl transition-all ${
                        currentCategory === cat.slug ? "bg-primary text-white" : "text-muted-foreground hover:bg-muted"
                      }`}
                    >
                      {cat.name}
                    </button>
                  ))}
                </div>
              </div>

              <div className="border-t border-border/40 pt-6">
                <h3 className="font-extrabold text-xs uppercase tracking-wider text-muted-foreground mb-3">Dietary</h3>
                <div className="space-y-3">
                  {[
                    { id: "vegetarian", label: "Vegetarian", icon: Leaf },
                    { id: "vegan", label: "Vegan", icon: Leaf },
                    { id: "spicy", label: "Spicy", icon: Flame },
                    { id: "gluten-free", label: "Gluten-Free", icon: null },
                  ].map((diet) => {
                    const checked = currentDietary.includes(diet.id);
                    return (
                      <label key={diet.id} className="flex items-center gap-3 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => handleDietaryToggle(diet.id)}
                          className="w-4 h-4 rounded text-primary border-border cursor-pointer accent-orange-500"
                        />
                        <span className="text-sm font-medium text-muted-foreground flex items-center gap-1">
                          {diet.icon && <diet.icon className={`w-3.5 h-3.5 ${diet.id === "spicy" ? "text-red-500" : "text-emerald-500"}`} />}
                          {diet.label}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="pt-6 border-t border-border/40 space-y-3">
              <button
                onClick={() => {
                  handleClearFilters();
                  setShowFiltersMobile(false);
                }}
                className="w-full text-center text-xs font-bold text-destructive"
              >
                Clear All Filters
              </button>
              <button
                onClick={() => setShowFiltersMobile(false)}
                className="w-full h-10 bg-primary hover:bg-primary-hover text-white text-xs font-bold rounded-xl"
              >
                Apply Filters
              </button>
            </div>
          </div>
        </div>
      )}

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
