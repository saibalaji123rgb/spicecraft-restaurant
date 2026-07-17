import { getCurrentUser } from "@/app/actions/authActions";
import { getCustomerTickets } from "@/app/actions/support";
import SupportClient from "@/components/SupportClient";
import Header from "@/components/Header";

export const revalidate = 0;

export default async function SupportPage() {
  const user = await getCurrentUser();
  const tickets = await getCustomerTickets();

  return (
    <div className="flex flex-col min-h-screen">
      <Header />
      <main className="flex-1 min-h-screen bg-slate-50/50 dark:bg-slate-950/30 py-8 px-4">
        <SupportClient
          initialTickets={tickets as any}
          user={user}
        />
      </main>
    </div>
  );
}

