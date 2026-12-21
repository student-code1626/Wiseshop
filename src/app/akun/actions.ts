"use server";

import { and, eq, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getDb } from "@/db";
import { notifications, user } from "@/db/schema";
import { requireUser } from "@/lib/access";
import { nameInput } from "@/lib/auth-input";
import { InvalidProfilePhoto, removeProfilePhoto, saveProfilePhoto } from "@/server/profile-photo";

export async function updateProfileName(formData: FormData) {
  const account = await requireUser();
  const name = nameInput.safeParse(formData.get("name"));
  if (!name.success) redirect("/akun?profil=nama-invalid");
  await getDb().update(user).set({ name: name.data }).where(eq(user.id, account.id));
  revalidatePath("/akun");
  redirect("/akun?profil=nama");
}

async function replacePhoto(userId: string, image: string | null) {
  const previous = await getDb().transaction(async (tx) => {
    const [current] = await tx.select({ image: user.image }).from(user).where(eq(user.id, userId)).for("update");
    if (!current) throw new Error("Account unavailable.");
    await tx.update(user).set({ image }).where(eq(user.id, userId));
    return current.image;
  });
  await removeProfilePhoto(userId, previous);
}

export async function uploadProfilePhoto(formData: FormData) {
  const account = await requireUser();
  const file = formData.get("photo");
  if (!(file instanceof File)) redirect("/akun?profil=foto-invalid");
  let photo: string | undefined;
  try {
    photo = await saveProfilePhoto(account.id, file);
    await replacePhoto(account.id, photo);
  } catch (error) {
    if (photo) await removeProfilePhoto(account.id, photo);
    redirect(error instanceof InvalidProfilePhoto ? "/akun?profil=foto-invalid" : "/akun?profil=foto-gagal");
  }
  revalidatePath("/", "layout");
  redirect("/akun?profil=foto");
}

export async function deleteProfilePhoto() {
  const account = await requireUser();
  await replacePhoto(account.id, null);
  revalidatePath("/", "layout");
  redirect("/akun?profil=foto-dihapus");
}

export async function markNotificationsRead() {
  const account = await requireUser();
  await getDb().update(notifications).set({ readAt: new Date() })
    .where(and(eq(notifications.userId, account.id), isNull(notifications.readAt)));
  revalidatePath("/akun");
  redirect("/akun#notifikasi");
}
