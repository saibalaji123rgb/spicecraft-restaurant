import { getOrderById } from "../../../actions/orders";
import { getCurrentUser } from "@/app/actions/authActions";
import SuccessClient from "@/components/SuccessClient";
import { notFound } from "next/navigation";

export const revalidate = 0;

interface SuccessPageProps {
  params: Promise<{
    id: string;
  }>;
}

export default async function SuccessPage({ params }: SuccessPageProps) {
  const resolvedParams = await params;
  const [order, user] = await Promise.all([
    getOrderById(resolvedParams.id),
    getCurrentUser(),
  ]);

  if (!order) {
    notFound();
  }

  return (
    <main className="flex-1 bg-slate-50/50 dark:bg-slate-950/30 py-4">
      <SuccessClient order={order} user={user} />
    </main>
  );
}

