import { getOrders } from "../../actions/orders";
import { getCurrentUser } from "../../actions/authActions";
import AdminOrdersClient from "@/components/AdminOrdersClient";
import { redirect } from "next/navigation";

export const revalidate = 0;

export default async function AdminOrdersPage() {
  const user = await getCurrentUser();

  // Server-side auth gate
  if (!user || !["SUPER_ADMIN", "MANAGER", "KITCHEN_STAFF"].includes(user.role.toUpperCase())) {
    redirect("/login?from=/admin/orders");
  }

  const orders = await getOrders();

  return (
    <main className="flex-1 bg-slate-50/50 dark:bg-slate-950/30 py-4">
      <AdminOrdersClient initialOrders={orders} />
    </main>
  );
}
