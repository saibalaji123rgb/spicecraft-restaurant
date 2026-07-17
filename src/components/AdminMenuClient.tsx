"use client";

import { deleteProduct, upsertProduct } from "@/app/actions/menu";
import { Plus, Edit, Trash2, Search, Star, Clock, Sparkles, X, Check, Loader2 } from "lucide-react";
import Image from "next/image";
import { useState, useTransition } from "react";
import { ProductType } from "@/components/FoodCard";

interface CategoryType {
  id: string;
  name: string;
  slug: string;
  image: string;
}

interface AdminMenuClientProps {
  products: ProductType[];
  categories: CategoryType[];
}

export default function AdminMenuClient({ products, categories }: AdminMenuClientProps) {
  const [productList, setProductList] = useState(products);
  const [searchQuery, setSearchQuery] = useState("");
  const [isPending, startTransition] = useTransition();

  // Modal form states
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ProductType | null>(null);
  
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [formData, setFormData] = useState({
    name: "",
    price: 0,
    image: "",
    prepTime: 15,
    categoryId: categories[0]?.id || "",
    dietary: "",
    description: "",
    isAvailable: true,
    isFeatured: false,
  });

  const handleOpenAdd = () => {
    setEditingProduct(null);
    setFormData({
      name: "",
      price: 0.0,
      image: "",
      prepTime: 15,
      categoryId: categories[0]?.id || "",
      dietary: "",
      description: "",
      isAvailable: true,
      isFeatured: false,
    });
    setFormErrors({});
    setModalOpen(true);
  };

  const handleOpenEdit = (product: ProductType) => {
    setEditingProduct(product);
    setFormData({
      name: product.name,
      price: product.price,
      image: product.image,
      prepTime: product.prepTime,
      categoryId: product.categoryId,
      dietary: product.dietary || "",
      description: product.description,
      isAvailable: product.isAvailable,
      isFeatured: product.isFeatured,
    });
    setFormErrors({});
    setModalOpen(true);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    
    let parsedValue: any = value;
    if (type === "checkbox") {
      parsedValue = (e.target as HTMLInputElement).checked;
    } else if (name === "price") {
      parsedValue = parseFloat(value) || 0;
    } else if (name === "prepTime") {
      parsedValue = parseInt(value) || 15;
    }

    setFormData((prev) => ({ ...prev, [name]: parsedValue }));
    if (formErrors[name]) {
      setFormErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const validateForm = () => {
    const errors: Record<string, string> = {};
    if (!formData.name.trim()) errors.name = "Name is required";
    if (formData.price <= 0) errors.price = "Price must be greater than ₹0";
    if (!formData.image.trim()) {
      errors.image = "Image URL is required";
    } else if (!/^https?:\/\//.test(formData.image)) {
      errors.image = "Must be a valid URL (starting with http/https)";
    }
    if (formData.prepTime <= 0) errors.prepTime = "Prep time must be greater than 0";
    if (!formData.description.trim()) errors.description = "Description is required";

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    startTransition(async () => {
      const payload = {
        id: editingProduct?.id,
        name: formData.name,
        description: formData.description,
        price: formData.price,
        image: formData.image,
        rating: editingProduct?.rating || 5.0,
        prepTime: formData.prepTime,
        dietary: formData.dietary,
        isAvailable: formData.isAvailable,
        isFeatured: formData.isFeatured,
        categoryId: formData.categoryId,
      };

      const res = await upsertProduct(payload);

      if (res.success && res.product) {
        const savedProduct = {
          ...res.product,
          category: categories.find((c) => c.id === res.product!.categoryId),
        } as unknown as ProductType;

        if (editingProduct) {
          // Edit update
          setProductList((prev) =>
            prev.map((p) => (p.id === editingProduct.id ? savedProduct : p))
          );
        } else {
          // Add insert
          setProductList((prev) => [savedProduct, ...prev]);
        }
        setModalOpen(false);
      } else {
        alert(res.error || "Failed to save product.");
      }
    });
  };

  const handleDelete = (id: string) => {
    if (!confirm("Are you sure you want to delete this menu item?")) return;

    startTransition(async () => {
      const res = await deleteProduct(id);
      if (res.success) {
        setProductList((prev) => prev.filter((p) => p.id !== id));
      } else {
        alert(res.error || "Failed to delete product.");
      }
    });
  };

  const filteredProducts = productList.filter(
    (p) =>
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.description.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black tracking-tight text-foreground">Menu Manager</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Add new food items, update catalog pricing, and maintain menu availability.
          </p>
        </div>
        <button
          onClick={handleOpenAdd}
          className="flex items-center gap-1.5 bg-primary hover:bg-primary-hover text-white text-sm font-bold h-11 px-5 rounded-xl transition-all shadow-md shadow-orange-500/10 active:scale-95 shrink-0"
        >
          <Plus className="w-5 h-5" /> Add Menu Item
        </button>
      </div>

      {/* Filter / Search header */}
      <div className="flex items-center gap-2 bg-card border border-border/40 px-4 py-3 rounded-3xl w-full max-w-md shadow-sm">
        <Search className="w-4 h-4 text-muted-foreground shrink-0" />
        <input
          type="text"
          placeholder="Search by product name / description..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="bg-transparent border-0 outline-none text-xs w-full text-foreground placeholder:text-muted-foreground"
        />
      </div>

      {/* Products table grid */}
      <div className="bg-card border border-border/40 rounded-3xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-border/40 text-muted-foreground font-extrabold uppercase tracking-wider">
                <th className="p-5">Dish</th>
                <th className="p-5">Category</th>
                <th className="p-5">Prep Time</th>
                <th className="p-5">Price</th>
                <th className="p-5">Availability</th>
                <th className="p-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/20">
              {filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-20 text-center text-muted-foreground">
                    No dishes found in inventory.
                  </td>
                </tr>
              ) : (
                filteredProducts.map((product) => (
                  <tr key={product.id} className="hover:bg-muted/10 transition-colors">
                    {/* Item */}
                    <td className="p-5">
                      <div className="flex items-center gap-3.5">
                        <div className="relative w-12 h-12 rounded-xl overflow-hidden bg-muted flex-shrink-0 border border-border/30">
                          <Image src={product.image} alt={product.name} fill className="object-cover" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="font-bold text-sm text-foreground line-clamp-1">{product.name}</span>
                            {product.isFeatured && (
                              <span title="Featured item" className="inline-flex">
                                <Sparkles className="w-3.5 h-3.5 text-amber-500 fill-current" />
                              </span>
                            )}
                          </div>
                          <p className="text-[10px] text-muted-foreground line-clamp-1 max-w-xs mt-0.5">{product.description}</p>
                        </div>
                      </div>
                    </td>

                    {/* Category */}
                    <td className="p-5">
                      <span className="bg-muted text-foreground text-[10px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider">
                        {product.category?.name || "Uncategorized"}
                      </span>
                    </td>

                    {/* Prep Time */}
                    <td className="p-5 font-semibold text-muted-foreground flex items-center gap-1 mt-3">
                      <Clock className="w-3.5 h-3.5 text-primary" />
                      <span>{product.prepTime} mins</span>
                    </td>

                    {/* Price */}
                    <td className="p-5 font-bold text-foreground text-sm">
                      ₹{product.price.toFixed(0)}
                    </td>

                    {/* Availability */}
                    <td className="p-5">
                      <span
                        className={`inline-flex items-center gap-1 text-[9px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                          product.isAvailable
                            ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                            : "bg-red-500/10 text-red-600 dark:text-red-400"
                        }`}
                      >
                        {product.isAvailable ? "Available" : "Sold Out"}
                      </span>
                    </td>

                    {/* Actions */}
                    <td className="p-5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          disabled={isPending}
                          onClick={() => handleOpenEdit(product)}
                          className="p-2 text-muted-foreground hover:text-foreground hover:bg-muted rounded-xl transition-colors"
                          title="Edit item"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          disabled={isPending}
                          onClick={() => handleDelete(product.id)}
                          className="p-2 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-xl transition-colors"
                          title="Delete item"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* CRUD Form Modal overlay */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setModalOpen(false)} />
          <div className="relative z-10 w-full max-w-xl bg-card border border-border/40 rounded-3xl shadow-2xl p-6 sm:p-8 flex flex-col max-h-[90vh] animate-scale-up">
            <button
              onClick={() => setModalOpen(false)}
              className="absolute top-6 right-6 p-1.5 hover:bg-muted text-muted-foreground hover:text-foreground rounded-lg"
            >
              <X className="w-5 h-5" />
            </button>

            <h2 className="text-xl font-black mb-6">
              {editingProduct ? `Edit ${editingProduct.name}` : "Add New Menu Item"}
            </h2>

            <form onSubmit={handleSubmit} className="space-y-4 overflow-y-auto flex-1 pr-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Name */}
                <div className="space-y-1">
                  <label className="text-xs font-bold uppercase text-muted-foreground">Dish Name</label>
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    className="w-full bg-muted/30 border border-border rounded-xl px-4 py-2 outline-none focus:border-primary text-sm"
                    placeholder="e.g. Garlic Butter Shrimp"
                  />
                  {formErrors.name && <p className="text-[10px] text-destructive font-bold">{formErrors.name}</p>}
                </div>

                {/* Price */}
                <div className="space-y-1">
                  <label className="text-xs font-bold uppercase text-muted-foreground">Price (₹)</label>
                  <input
                    type="number"
                    step="1"
                    name="price"
                    value={formData.price || ""}
                    onChange={handleInputChange}
                    className="w-full bg-muted/30 border border-border rounded-xl px-4 py-2 outline-none focus:border-primary text-sm"
                    placeholder="e.g. 299"
                  />
                  {formErrors.price && <p className="text-[10px] text-destructive font-bold">{formErrors.price}</p>}
                </div>

                {/* Image URL */}
                <div className="space-y-1 sm:col-span-2">
                  <label className="text-xs font-bold uppercase text-muted-foreground">Image URL</label>
                  <input
                    type="text"
                    name="image"
                    value={formData.image}
                    onChange={handleInputChange}
                    className="w-full bg-muted/30 border border-border rounded-xl px-4 py-2 outline-none focus:border-primary text-sm"
                    placeholder="https://images.unsplash.com/photo-..."
                  />
                  {formErrors.image && <p className="text-[10px] text-destructive font-bold">{formErrors.image}</p>}
                </div>

                {/* Category Selection */}
                <div className="space-y-1">
                  <label className="text-xs font-bold uppercase text-muted-foreground">Category</label>
                  <select
                    name="categoryId"
                    value={formData.categoryId}
                    onChange={handleInputChange}
                    className="w-full bg-muted/30 border border-border rounded-xl px-4 py-2 outline-none focus:border-primary text-sm text-foreground cursor-pointer"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Prep Time */}
                <div className="space-y-1">
                  <label className="text-xs font-bold uppercase text-muted-foreground">Prep Time (mins)</label>
                  <input
                    type="number"
                    name="prepTime"
                    value={formData.prepTime || ""}
                    onChange={handleInputChange}
                    className="w-full bg-muted/30 border border-border rounded-xl px-4 py-2 outline-none focus:border-primary text-sm"
                    placeholder="15"
                  />
                  {formErrors.prepTime && <p className="text-[10px] text-destructive font-bold">{formErrors.prepTime}</p>}
                </div>

                {/* Dietary Tags */}
                <div className="space-y-1 sm:col-span-2">
                  <label className="text-xs font-bold uppercase text-muted-foreground">Dietary Labels</label>
                  <input
                    type="text"
                    name="dietary"
                    value={formData.dietary}
                    onChange={handleInputChange}
                    className="w-full bg-muted/30 border border-border rounded-xl px-4 py-2 outline-none focus:border-primary text-sm"
                    placeholder="e.g. spicy, vegan, gluten-free, vegetarian"
                  />
                  <p className="text-[9px] text-muted-foreground">Enter values separated by commas (spicy, vegan, vegetarian, gluten-free)</p>
                </div>

                {/* Description */}
                <div className="space-y-1 sm:col-span-2">
                  <label className="text-xs font-bold uppercase text-muted-foreground">Description</label>
                  <textarea
                    name="description"
                    value={formData.description}
                    onChange={handleInputChange}
                    className="w-full bg-muted/30 border border-border rounded-xl px-4 py-2 outline-none focus:border-primary text-sm h-20 resize-none"
                    placeholder="Describe the dish flavors and key ingredients..."
                  />
                  {formErrors.description && <p className="text-[10px] text-destructive font-bold">{formErrors.description}</p>}
                </div>

                {/* Toggles */}
                <div className="flex items-center gap-6 sm:col-span-2 pt-2">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      name="isAvailable"
                      checked={formData.isAvailable}
                      onChange={handleInputChange}
                      className="w-4 h-4 rounded text-primary border-border cursor-pointer accent-orange-500"
                    />
                    <span className="text-xs font-bold text-foreground">Available (In Stock)</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      name="isFeatured"
                      checked={formData.isFeatured}
                      onChange={handleInputChange}
                      className="w-4 h-4 rounded text-primary border-border cursor-pointer accent-orange-500"
                    />
                    <span className="text-xs font-bold text-foreground">Featured Selection</span>
                  </label>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-6 border-t border-border/40 mt-6">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-border bg-card text-xs font-bold text-foreground hover:bg-muted transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="flex items-center justify-center gap-1.5 bg-primary hover:bg-primary-hover text-white text-xs font-bold px-5 py-2.5 rounded-xl transition-all shadow-md shadow-orange-500/10 disabled:opacity-50"
                >
                  {isPending ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" /> Saving...
                    </>
                  ) : (
                    "Save Product"
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
