import { AdminSection } from "@/components/dashboard/admin-section";
import { Button, Input, Select } from "@/components/ui/controls";
import { requireRole } from "@/lib/access";
import { sellerCategories } from "@/server/seller";
import { saveCategory } from "../actions";

type Category = Awaited<ReturnType<typeof sellerCategories>>[number];
type Props = { searchParams: Promise<{ status?: string }> };

export default function CategoriesPage(props: Props) {
  return <AdminSection title="Kategori dan Atribut"><CategoryList {...props} /></AdminSection>;
}

function CategoryForm({ category, entries }: { category?: Category; entries: Category[] }) {
  const fields = category?.specFields?.map(({ key, label, type, unit }) => [key, label, type, unit].filter(Boolean).join(" | ")).join("\n");
  return <form action={saveCategory} className="grid gap-3 sm:grid-cols-2">
    {category && <input type="hidden" name="id" value={category.id} />}
    <label className="grid gap-1 text-sm">Nama <Input name="name" required maxLength={120} defaultValue={category?.name} /></label>
    <label className="grid gap-1 text-sm">Slug <Input name="slug" required maxLength={160} defaultValue={category?.slug} /></label>
    {!category && <label className="grid gap-1 text-sm">Kategori induk <Select name="parentId">
      <option value="">Kategori utama</option>
      {entries.map((entry) => <option key={entry.id} value={entry.id}>{entry.name}</option>)}
    </Select></label>}
    <label className="grid gap-1 text-sm sm:col-span-2">Atribut
      <span className="text-muted-foreground">Satu atribut per baris. Gunakan format kode | label | text atau number | satuan.</span>
      <textarea name="specFields" maxLength={6000} defaultValue={fields} rows={3} className="rounded-md border border-border p-2" />
    </label>
    <Button className="justify-self-start" type="submit">Simpan Kategori</Button>
  </form>;
}

async function CategoryList({ searchParams }: Props) {
  await requireRole("admin");
  const [entries, { status }] = await Promise.all([sellerCategories(), searchParams]);
  return <div className="grid gap-3">
    {status === "invalid" && <p role="alert" className="text-promo">Periksa slug unik dan format atribut.</p>}
    <section className="grid gap-3 rounded-card border border-border bg-card p-4">
      <h2 className="font-bold">Tambah Kategori</h2><CategoryForm entries={entries} />
    </section>
    {entries.map((category) => <details key={category.id} className="rounded-card border border-border bg-card p-4">
      <summary className="cursor-pointer font-bold">{category.name}</summary>
      <div className="mt-3"><CategoryForm category={category} entries={entries} /></div>
    </details>)}
  </div>;
}
