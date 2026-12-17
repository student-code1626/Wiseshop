import { desc } from "drizzle-orm";
import { AdminSection } from "@/components/dashboard/admin-section";
import { Button, Select } from "@/components/ui/controls";
import { getDb } from "@/db";
import { user } from "@/db/schema";
import { requireRole } from "@/lib/access";
import { manageUser } from "../actions";

export default function AdminUsersPage() {
  return <AdminSection title="Pengguna"><UserList /></AdminSection>;
}

async function UserList() {
  await requireRole("admin");
  const users = await getDb().select().from(user).orderBy(desc(user.createdAt));
  return users.map((entry) => <article key={entry.id} className="grid gap-3 rounded-card border border-border bg-card p-4">
    <div className="flex flex-wrap justify-between gap-2">
      <h2 className="font-bold">{entry.name}</h2>
      <p>{entry.suspendedAt ? "Ditangguhkan" : entry.emailVerified ? "Aktif" : "Belum terverifikasi"}</p>
    </div>
    <p className="break-all text-sm">{entry.email} · {{ buyer: "Pembeli", seller: "Penjual", admin: "Admin" }[entry.role]}</p>
    {entry.role !== "admin" && <form action={manageUser} className="flex flex-wrap items-end gap-2">
      <input type="hidden" name="id" value={entry.id} />
      <label className="grid gap-1 text-sm">Peran
        <Select name="role" defaultValue={entry.role}>
          <option value="buyer">Pembeli</option><option value="seller">Penjual</option><option value="admin">Admin</option>
        </Select>
      </label>
      <Button type="submit" name="intent" value="role" variant="outline">Simpan Peran</Button>
      <Button type="submit" name="intent" value={entry.suspendedAt ? "restore" : "suspend"} variant="outline">
        {entry.suspendedAt ? "Aktifkan Kembali" : "Tangguhkan"}
      </Button>
    </form>}
  </article>);
}
