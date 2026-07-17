import { getPaymentStats, getAllCoupons } from "@/app/actions/payments";
import { getCurrentUser } from "@/app/actions/authActions";
import AdminPaymentsClient from "@/components/AdminPaymentsClient";
import { redirect } from "next/navigation";

export const revalidate = 0;

export default async function AdminPaymentsPage() {
  const user = await getCurrentUser();

  // Server-side auth gate checking role permissions
  if (!user || !["SUPER_ADMIN", "MANAGER"].includes(user.role.toUpperCase())) {
    redirect("/login?from=/admin/payments");
  }

  const [stats, coupons] = await Promise.all([
    getPaymentStats(),
    getAllCoupons(),
  ]);

  const rawPayments = stats?.allPayments || [];

  return (
    <main className="flex-1 bg-slate-50/50 dark:bg-slate-950/30 py-6 px-4">
      <AdminPaymentsClient
        stats={stats}
        payments={rawPayments as any[]}
        coupons={coupons as any[]}
      />
    </main>
  );
}
