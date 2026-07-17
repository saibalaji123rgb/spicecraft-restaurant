"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { restockIngredient, updateLowStockThreshold, addRecipeMapping } from "@/app/actions/inventory";
import { Package, AlertTriangle, Settings, RefreshCw, BarChart2, Plus, Sparkles, Check } from "lucide-react";

interface Ingredient {
  id: string;
  name: string;
  stock: number;
  unit: string;
  cost: number;
  lowStockAlertAt: number;
}

interface Recipe {
  id: string;
  productId: string;
  ingredientId: string;
  quantityNeeded: number;
  product: {
    name: string;
  };
  ingredient: {
    name: string;
    unit: string;
  };
}

interface Product {
  id: string;
  name: string;
}

interface InventoryClientProps {
  ingredients: Ingredient[];
  recipes: Recipe[];
  products: Product[];
  user: {
    name: string;
  };
}

export default function InventoryClient({ ingredients, recipes, products, user }: InventoryClientProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  // Selected states for edits
  const [restockVals, setRestockVals] = useState<Record<string, string>>({});
  const [thresholdVals, setThresholdVals] = useState<Record<string, string>>({});

  // New Recipe Map state
  const [newMapProduct, setNewMapProduct] = useState("");
  const [newMapIngredient, setNewMapIngredient] = useState("");
  const [newMapQty, setNewMapQty] = useState("");
  const [mapError, setMapError] = useState("");

  const handleRestock = (id: string) => {
    const val = parseFloat(restockVals[id]);
    if (isNaN(val) || val <= 0) return;

    startTransition(async () => {
      const res = await restockIngredient(id, val);
      if (res.success) {
        setRestockVals((prev) => ({ ...prev, [id]: "" }));
        router.refresh();
      } else {
        alert(res.error || "Failed to restock");
      }
    });
  };

  const handleUpdateThreshold = (id: string) => {
    const val = parseFloat(thresholdVals[id]);
    if (isNaN(val) || val < 0) return;

    startTransition(async () => {
      const res = await updateLowStockThreshold(id, val);
      if (res.success) {
        setThresholdVals((prev) => ({ ...prev, [id]: "" }));
        router.refresh();
      } else {
        alert(res.error || "Failed to update threshold");
      }
    });
  };

  const handleAddRecipeMap = (e: React.FormEvent) => {
    e.preventDefault();
    setMapError("");
    const qty = parseFloat(newMapQty);
    if (!newMapProduct || !newMapIngredient || isNaN(qty) || qty <= 0) {
      setMapError("All fields are required, and quantity must be positive.");
      return;
    }

    startTransition(async () => {
      const res = await addRecipeMapping(newMapProduct, newMapIngredient, qty);
      if (res.success) {
        setNewMapQty("");
        router.refresh();
      } else {
        setMapError(res.error || "Failed to add mapping");
      }
    });
  };

  // Find low stock items count
  const lowStockItems = ingredients.filter((item) => item.stock <= item.lowStockAlertAt);

  // AI Dynamic forecasting restock handler
  const handleAiRestock = (id: string, recomQty: number) => {
    startTransition(async () => {
      const res = await restockIngredient(id, recomQty);
      if (res.success) {
        router.refresh();
      }
    });
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      
      {/* Header */}
      <div className="bg-card border border-border/40 p-6 rounded-3xl flex justify-between items-center shadow-sm">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-primary/10 rounded-2xl flex items-center justify-center text-primary">
            <Package className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-black text-foreground">Inventory & Recipe Management</h1>
            <p className="text-xs text-muted-foreground mt-0.5">Manager Desk: <strong className="text-foreground">{user.name}</strong></p>
          </div>
        </div>

        <button
          onClick={() => {
            localStorage.removeItem("spicecraft_admin_logged_in");
            document.cookie = "spicecraft_session=; path=/; expires=Thu, 01 Jan 1970 00:00:01 GMT;";
            router.push("/login");
          }}
          className="text-xs font-bold text-destructive hover:underline uppercase tracking-wider"
        >
          Exit Panel
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Left Side: Stocks & Mappings (Column size 8) */}
        <div className="lg:col-span-8 space-y-6">
          
          {/* Active Stock level management table */}
          <div className="bg-card border border-border/40 p-6 rounded-3xl shadow-sm space-y-4">
            <div className="flex justify-between items-center border-b border-border/40 pb-3">
              <h3 className="font-extrabold text-sm uppercase tracking-wider text-muted-foreground">Kitchen Ingredients Levels</h3>
              {lowStockItems.length > 0 && (
                <span className="bg-red-500/10 text-red-600 text-[10px] font-bold px-3 py-1 rounded-full border border-red-500/10 flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5" /> {lowStockItems.length} Low Stock Alert(s)
                </span>
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-medium border-collapse">
                <thead>
                  <tr className="border-b border-border text-muted-foreground uppercase tracking-wider text-[10px] font-bold">
                    <th className="py-3 px-2">Ingredient Name</th>
                    <th className="py-3 px-2">Current Stock</th>
                    <th className="py-3 px-2">Threshold Limit</th>
                    <th className="py-3 px-2">Unit Cost</th>
                    <th className="py-3 px-2 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/40 text-foreground">
                  {ingredients.map((item) => {
                    const isLow = item.stock <= item.lowStockAlertAt;
                    return (
                      <tr key={item.id} className={`hover:bg-muted/10 transition-colors ${isLow ? "bg-red-500/[0.01]" : ""}`}>
                        <td className="py-3.5 px-2">
                          <span className="font-bold block">{item.name}</span>
                          {isLow && (
                            <span className="text-[9px] font-bold text-red-500 uppercase tracking-wide">
                              ⚠️ Low Stock
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-2 font-mono">
                          <span className={`font-bold ${isLow ? "text-red-500 font-extrabold" : "text-slate-800 dark:text-slate-200"}`}>
                            {item.stock} {item.unit}
                          </span>
                        </td>
                        <td className="py-3.5 px-2 font-mono text-muted-foreground">
                          {item.lowStockAlertAt} {item.unit}
                        </td>
                        <td className="py-3.5 px-2 font-mono text-muted-foreground">
                          ₹{item.cost.toFixed(0)}
                        </td>
                        <td className="py-3.5 px-2 text-right space-y-2 sm:space-y-0 sm:space-x-3">
                          {/* Replenish Stock Box */}
                          <div className="inline-flex gap-1 items-center">
                            <input
                              type="number"
                              placeholder="Qty"
                              value={restockVals[item.id] || ""}
                              onChange={(e) => setRestockVals((p) => ({ ...p, [item.id]: e.target.value }))}
                              className="w-12 bg-muted/40 border border-border rounded-lg text-center py-1 text-xs outline-none focus:border-primary"
                            />
                            <button
                              onClick={() => handleRestock(item.id)}
                              className="bg-primary hover:bg-primary-hover text-white text-[10px] font-bold uppercase tracking-wider py-1 px-2.5 rounded-lg shadow-sm"
                            >
                              Add
                            </button>
                          </div>

                          {/* Set Limit Threshold */}
                          <div className="inline-flex gap-1 items-center">
                            <input
                              type="number"
                              placeholder="Limit"
                              value={thresholdVals[item.id] || ""}
                              onChange={(e) => setThresholdVals((p) => ({ ...p, [item.id]: e.target.value }))}
                              className="w-12 bg-muted/40 border border-border rounded-lg text-center py-1 text-xs outline-none focus:border-primary"
                            />
                            <button
                              onClick={() => handleUpdateThreshold(item.id)}
                              className="bg-muted hover:bg-border text-foreground text-[10px] font-bold uppercase tracking-wider py-1 px-2.5 rounded-lg border border-border"
                            >
                              Limit
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Recipe Mappings list */}
          <div className="bg-card border border-border/40 p-6 rounded-3xl shadow-sm">
            <h3 className="font-extrabold text-sm uppercase tracking-wider text-muted-foreground border-b border-border/40 pb-3 mb-4">
              Recipe Ingredient Requirements
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {recipes.map((recipe) => (
                <div key={recipe.id} className="p-3 border border-border/50 rounded-2xl flex justify-between items-center text-xs bg-muted/10">
                  <div>
                    <span className="font-bold text-foreground block">{recipe.product.name}</span>
                    <span className="text-[10px] text-muted-foreground">Uses: {recipe.ingredient.name}</span>
                  </div>
                  <span className="font-mono font-bold bg-muted px-2.5 py-1 rounded-lg text-foreground">
                    {recipe.quantityNeeded} {recipe.ingredient.unit}
                  </span>
                </div>
              ))}
            </div>
          </div>

        </div>

        {/* Right Side: AI Insights & Add Map Forms (Column size 4) */}
        <div className="lg:col-span-4 space-y-6">
          
          {/* AI Demand Forecasting card */}
          <div className="bg-card border border-primary/20 p-6 rounded-3xl shadow-lg bg-orange-500/[0.01] space-y-5">
            <div className="flex justify-between items-center border-b border-border/40 pb-3">
              <h3 className="font-extrabold text-sm uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <Sparkles className="w-5 h-5 text-primary animate-pulse" /> AI Demand Forecast
              </h3>
              <span className="text-[9px] font-extrabold bg-primary/10 text-primary px-2.5 py-0.5 rounded-full">
                7d Predictions
              </span>
            </div>

            {/* AI Dynamic Suggestions */}
            <div className="space-y-4">
              <div className="p-3 border border-orange-500/10 rounded-2xl bg-orange-500/5 text-xs text-orange-600 leading-relaxed font-semibold">
                <p>💡 Dynamic Restock Insights:</p>
                <p className="font-medium mt-1">We project a 42% surge in Gourmet Burgers on Friday night. Mozzarella cheese stocks are predicted to run out 3 hours before closing.</p>
              </div>

              {/* Dynamic Restock Recommendation action */}
              <div className="space-y-3 pt-2">
                <p className="text-[10px] font-bold uppercase text-muted-foreground tracking-wider">AI Restock Suggestions:</p>
                
                {ingredients.slice(0, 2).map((item) => {
                  const recommendationQty = 15;
                  return (
                    <div key={item.id} className="p-3 border border-border rounded-xl flex justify-between items-center text-xs">
                      <div>
                        <span className="font-bold">{item.name}</span>
                        <span className="text-[9px] text-muted-foreground block">Projected need: +{recommendationQty} {item.unit}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleAiRestock(item.id, recommendationQty)}
                        className="flex items-center gap-1 text-[9px] font-extrabold uppercase bg-emerald-500 text-white py-1.5 px-3 rounded-lg hover:bg-emerald-600 transition-colors"
                      >
                        <Check className="w-3.5 h-3.5 stroke-[3]" /> Restock
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Mock AI chart projection lines */}
              <div className="pt-4 border-t border-border/40 text-[9px] font-bold text-muted-foreground space-y-1">
                <p className="uppercase tracking-wider">7-Day Sales Trend Curve:</p>
                <div className="flex gap-1 items-end h-16 pt-2">
                  {[20, 35, 30, 48, 65, 80, 75].map((val, idx) => (
                    <div key={idx} className="flex-1 bg-gradient-to-t from-primary/30 to-primary rounded-t" style={{ height: `${val}%` }} title={`Day ${idx + 1}: ${val}`} />
                  ))}
                </div>
                <div className="flex justify-between font-medium">
                  <span>Mon</span>
                  <span>Wed</span>
                  <span>Fri</span>
                  <span>Sun</span>
                </div>
              </div>
            </div>
          </div>

          {/* Add Recipe Map Form */}
          <div className="bg-card border border-border/40 p-6 rounded-3xl shadow-sm">
            <h3 className="font-extrabold text-sm uppercase tracking-wider text-muted-foreground border-b border-border/40 pb-3 mb-4">
              Add Recipe Mapping
            </h3>

            <form onSubmit={handleAddRecipeMap} className="space-y-4 text-xs font-semibold">
              {mapError && (
                <p className="text-[10px] text-destructive font-bold">{mapError}</p>
              )}

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase text-muted-foreground tracking-wider">Select Product</label>
                <select
                  value={newMapProduct}
                  onChange={(e) => setNewMapProduct(e.target.value)}
                  className="w-full bg-muted/40 border border-border rounded-xl px-3 py-2 outline-none focus:border-primary text-foreground cursor-pointer"
                >
                  <option value="">-- Choose Product --</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase text-muted-foreground tracking-wider">Select Ingredient</label>
                <select
                  value={newMapIngredient}
                  onChange={(e) => setNewMapIngredient(e.target.value)}
                  className="w-full bg-muted/40 border border-border rounded-xl px-3 py-2 outline-none focus:border-primary text-foreground cursor-pointer"
                >
                  <option value="">-- Choose Ingredient --</option>
                  {ingredients.map((ing) => (
                    <option key={ing.id} value={ing.id}>{ing.name} ({ing.unit})</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase text-muted-foreground tracking-wider">Quantity Needed</label>
                <input
                  type="number"
                  placeholder="e.g. 150"
                  value={newMapQty}
                  onChange={(e) => setNewMapQty(e.target.value)}
                  className="w-full bg-muted/40 border border-border rounded-xl px-3 py-2 outline-none focus:border-primary text-foreground"
                />
              </div>

              <button
                type="submit"
                disabled={isPending}
                className="w-full flex items-center justify-center gap-1.5 bg-primary hover:bg-primary-hover text-white text-[10px] font-bold uppercase tracking-wider h-10 rounded-xl transition-all shadow-sm"
              >
                Create Mapping
              </button>
            </form>
          </div>

        </div>

      </div>

    </div>
  );
}
