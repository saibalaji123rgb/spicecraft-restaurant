import { getAdminStats, getOrders } from "../actions/orders";
import { getCurrentUser } from "../actions/authActions";
import AdminDashboardClient from "@/components/AdminDashboardClient";
import { redirect } from "next/navigation";

export const revalidate = 0;

export default async function AdminOverviewPage() {
  const user = await getCurrentUser();
  
  // Server-side auth gate
  if (!user || !["SUPER_ADMIN", "MANAGER"].includes(user.role.toUpperCase())) {
    redirect("/login?from=/admin");
  }

  const [stats, allOrders] = await Promise.all([
    getAdminStats(),
    getOrders(),
  ]);

  // Take the 5 most recent orders for summary list
  const recentOrders = allOrders.slice(0, 5);

  return (
    <AdminDashboardClient stats={stats} recentOrders={recentOrders} />
  );
}
