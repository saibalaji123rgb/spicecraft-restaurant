import { getCurrentUser } from "@/app/actions/authActions";
import { getDeliveryOrders } from "@/app/actions/delivery";
import DeliveryClient from "@/components/DeliveryClient";
import { redirect } from "next/navigation";

export const revalidate = 0;

export default async function DeliveryPage() {
  const user = await getCurrentUser();

  // Redirect to login if user is not authenticated or not a delivery rider
  if (!user || user.role.toUpperCase() !== "DELIVERY_PARTNER") {
    redirect("/login?from=/admin/delivery");
  }

  const { assigned, unassigned } = await getDeliveryOrders();

  return (
    <main className="flex-1 min-h-screen bg-slate-50/50 dark:bg-slate-950/30 py-6 px-4">
      <DeliveryClient
        assigned={assigned as any}
        unassigned={unassigned as any}
        rider={user}
      />
    </main>
  );
}
