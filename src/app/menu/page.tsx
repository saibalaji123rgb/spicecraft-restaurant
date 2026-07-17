import { getCategories, getProducts } from "../actions/menu";
import { getRecentlyViewedFoods } from "../actions/customer";
import MenuClient from "@/components/MenuClient";
import { Suspense } from "react";

export const revalidate = 0;

interface MenuPageProps {
  searchParams: Promise<{
    category?: string;
    search?: string;
    dietary?: string;
    sort?: string;
  }>;
}

export default async function MenuPage({ searchParams }: MenuPageProps) {
  const resolvedParams = await searchParams;
  const [categories, recentlyViewed] = await Promise.all([
    getCategories(),
    getRecentlyViewedFoods(),
  ]);

  // Find the category ID matching the slug in the URL (if any)
  let categoryId: string | undefined;
  if (resolvedParams.category && resolvedParams.category !== "all") {
    const category = categories.find((c) => c.slug === resolvedParams.category);
    if (category) {
      categoryId = category.id;
    }
  }

  // Parse dietary array
  const dietaryFilters = resolvedParams.dietary
    ? resolvedParams.dietary.split(",").filter(Boolean)
    : undefined;

  const products = await getProducts({
    categoryId,
    search: resolvedParams.search,
    dietary: dietaryFilters,
  });

  return (
    <main className="flex-1 bg-slate-50/50 dark:bg-slate-950/30 py-4">
      <Suspense fallback={
        <div className="text-center py-20 text-xs font-bold uppercase tracking-widest text-muted-foreground">
          Loading Gourmet Menu...
        </div>
      }>
        <MenuClient
          products={products}
          categories={categories}
          recentlyViewed={recentlyViewed}
        />
      </Suspense>
    </main>
  );
}
