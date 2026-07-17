import { getCategories, getProducts } from "./actions/menu";
import { getRecentlyViewedFoods, getCustomerOrders } from "./actions/customer";
import HomeClient from "@/components/HomeClient";

// Disable automatic cache so database changes (CRUD) reflect immediately on the home page
export const revalidate = 0;

export default async function Home() {
  const [categories, allProducts, recentlyViewed, orders] = await Promise.all([
    getCategories(),
    getProducts({ onlyAvailable: true }),
    getRecentlyViewedFoods(),
    getCustomerOrders(),
  ]);

  // Filter featured products
  const featuredProducts = allProducts.filter((p) => p.isFeatured).slice(0, 6);

  // AI Recommendation Engine: Choose foods with ratings >= 4.8 that are available
  const recommendedProducts = allProducts
    .filter((p) => p.rating >= 4.8 && !p.isFeatured)
    .slice(0, 4);

  // Popular Near You: Dishes with fast prepTime (<= 12 mins)
  const popularNearYou = allProducts
    .filter((p) => p.prepTime <= 12)
    .slice(0, 4);

  // Fetch the latest previous order to continue ordering
  const lastOrder = orders.length > 0 ? orders[0] : null;

  return (
    <main className="flex-1">
      <HomeClient
        featuredProducts={featuredProducts}
        categories={categories}
        recentlyViewed={recentlyViewed}
        recommended={recommendedProducts}
        popularNearYou={popularNearYou}
        lastOrder={lastOrder}
      />
    </main>
  );
}
