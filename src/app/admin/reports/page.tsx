import { getCurrentUser } from "@/app/actions/authActions";
import { getOrders } from "@/app/actions/orders";
import ReportsClient from "@/components/ReportsClient";
import { redirect } from "next/navigation";

export const revalidate = 0;

export default async function ReportsPage() {
  const user = await getCurrentUser();

  // Enforce role authorization checking
  if (!user || !["SUPER_ADMIN", "MANAGER"].includes(user.role.toUpperCase())) {
    redirect("/login?from=/admin/reports");
  }

  // Fetch all orders for report compilation
  const orders = await getOrders();

  return (
    <main className="flex-1 min-h-screen bg-slate-50/50 dark:bg-slate-950/30 py-6 px-4">
      <ReportsClient
        orders={orders as any}
        manager={user}
      />
    </main>
  );
}
