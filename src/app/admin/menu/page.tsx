import { getCategories, getProducts } from "../../actions/menu";
import AdminMenuClient from "@/components/AdminMenuClient";

export const revalidate = 0;

export default async function AdminMenuPage() {
  const [categories, products] = await Promise.all([
    getCategories(),
    getProducts(),
  ]);

  return (
    <main className="flex-1 bg-slate-50/50 dark:bg-slate-950/30 py-4">
      <AdminMenuClient products={products} categories={categories} />
    </main>
  );
}
