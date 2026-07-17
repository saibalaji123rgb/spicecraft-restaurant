import { getCurrentUser, getUserAddresses } from "@/app/actions/authActions";
import { getCustomerOrders, getCustomerFavorites, getCustomerWishlist } from "@/app/actions/customer";
import ProfileClient from "@/components/ProfileClient";
import { redirect } from "next/navigation";

export const revalidate = 0;

export default async function ProfilePage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login?from=/profile");
  }

  // Fetch all user profile data parallelly on server side
  const [addresses, orders, favorites, wishlist] = await Promise.all([
    getUserAddresses(),
    getCustomerOrders(),
    getCustomerFavorites(),
    getCustomerWishlist(),
  ]);

  return (
    <main className="flex-1 bg-slate-50/50 dark:bg-slate-950/30">
      <ProfileClient
        user={user}
        initialAddresses={addresses}
        orders={orders}
        favorites={favorites}
        wishlist={wishlist}
      />
    </main>
  );
}
