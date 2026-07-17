import { redirect } from "next/navigation";

interface TablePageProps {
  params: Promise<{
    id: string;
  }>;
}

export default async function TableQRRoute({ params }: TablePageProps) {
  const { id } = await params;

  // Route customer to the menu with the active table context
  redirect(`/menu?table=${id}`);
}
