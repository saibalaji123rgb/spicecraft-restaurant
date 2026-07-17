import { getCurrentUser } from "@/app/actions/authActions";
import { getInventory } from "@/app/actions/inventory";
import { getProducts } from "@/app/actions/menu";
import InventoryClient from "@/components/InventoryClient";
import { redirect } from "next/navigation";

export const revalidate = 0;

export default async function InventoryPage() {
  const user = await getCurrentUser();

  // Enforce role authorization checking
  if (!user || !["SUPER_ADMIN", "MANAGER"].includes(user.role.toUpperCase())) {
    redirect("/login?from=/admin/inventory");
  }

  const [{ ingredients, recipes }, products] = await Promise.all([
    getInventory(),
    getProducts({ onlyAvailable: false }),
  ]);

  return (
    <main className="flex-1 min-h-screen bg-slate-50/50 dark:bg-slate-950/30 py-6 px-4">
      <InventoryClient
        ingredients={ingredients as any}
        recipes={recipes as any}
        products={products as any}
        user={user}
      />
    </main>
  );
}
