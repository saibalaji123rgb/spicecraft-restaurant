import { getCurrentUser } from "@/app/actions/authActions";
import { getProducts } from "@/app/actions/menu";
import PosClient from "@/components/PosClient";
import { redirect } from "next/navigation";

export const revalidate = 0;

export default async function PosPage() {
  const user = await getCurrentUser();

  // Enforce authentication gate (allow admins, managers, and kitchen staff)
  if (!user || !["SUPER_ADMIN", "MANAGER", "KITCHEN_STAFF"].includes(user.role.toUpperCase())) {
    redirect("/login?from=/admin/pos");
  }

  // Fetch available products to build the cashier register grid
  const products = await getProducts({ onlyAvailable: true });

  return (
    <main className="flex-1 min-h-screen bg-slate-50/50 dark:bg-slate-950/30 py-6 px-4">
      <PosClient
        products={products as any}
        cashier={user}
      />
    </main>
  );
}
