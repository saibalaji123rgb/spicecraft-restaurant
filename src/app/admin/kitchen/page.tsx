import { getCurrentUser } from "@/app/actions/authActions";
import { getOrders } from "@/app/actions/orders";
import KitchenClient from "@/components/KitchenClient";
import { redirect } from "next/navigation";

export const revalidate = 0;

export default async function KitchenPage() {
  const user = await getCurrentUser();

  // Enforce authentication gate
  if (!user || !["SUPER_ADMIN", "MANAGER", "KITCHEN_STAFF"].includes(user.role.toUpperCase())) {
    redirect("/login?from=/admin/kitchen");
  }

  // Fetch orders and filter active KDS items
  const allOrders = await getOrders();
  const kdsOrders = allOrders.filter((o) =>
    ["PENDING", "PREPARING", "READY"].includes(o.status.toUpperCase())
  );

  return (
    <main className="flex-1 min-h-screen bg-slate-50/50 dark:bg-slate-950/30 py-6 px-4">
      <KitchenClient
        orders={kdsOrders as any}
        staff={user}
      />
    </main>
  );
}
