"use client";

import { useActionState, useId } from "react";
import { deleteProfilePhoto, uploadProfilePhoto } from "@/app/akun/actions";
import { Button, Input } from "@/components/ui/controls";
import { profilePhotoLimit, profilePhotoMaxPixels, profilePhotoSize } from "@/lib/profile-image";

const maxOriginalSize = 15_000_000;

async function preparePhoto(file: File): Promise<Blob> {
  const image = await createImageBitmap(file);
  try {
    if (file.size <= profilePhotoLimit && image.width * image.height <= profilePhotoMaxPixels) return file;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = profilePhotoSize;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Image processing is unavailable.");
    const crop = Math.min(image.width, image.height);
    const x = (image.width - crop) / 2;
    const y = (image.height - crop) / 2;
    context.drawImage(image, x, y, crop, crop, 0, 0, canvas.width, canvas.height);
    const resized = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", .9));
    if (!resized || resized.size > profilePhotoLimit) throw new Error("Image could not be resized.");
    return resized;
  } finally {
    image.close();
  }
}

async function submitPhoto(_state: string, formData: FormData) {
  const file = formData.get("photo");
  if (!(file instanceof File) || file.size === 0) return "Pilih foto yang ingin diunggah.";
  if (file.size > maxOriginalSize) return "Ukuran foto melebihi 15 MB. Pilih foto yang lebih kecil.";
  try {
    const photo = await preparePhoto(file);
    if (photo !== file) formData.set("photo", photo, file.name);
  } catch {
    return "Foto tidak bisa dibuka. Coba pilih gambar JPEG, PNG, atau WebP.";
  }
  await uploadProfilePhoto(formData);
  return "";
}

export function ProfilePhotoForm({ canRemove }: { canRemove: boolean }) {
  const help = useId();
  const [error, submit, pending] = useActionState(submitPhoto, "");
  return <div className="grid w-full max-w-xs gap-2 text-left">
    <form action={submit} className="grid gap-2">
      <label className="grid gap-1 text-sm font-medium">Pilih foto
        <Input type="file" name="photo" accept="image/jpeg,image/png,image/webp" aria-describedby={help} required className="py-2" />
      </label>
      <p id={help} className="text-xs text-muted-foreground">JPEG, PNG, atau WebP. Maksimal 15 MB sebelum diperkecil.</p>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <Button type="submit" variant="outline" className="justify-self-start" loading={pending}>{pending ? "Menyimpan Foto…" : "Simpan Foto"}</Button>
    </form>
    {canRemove && <form action={deleteProfilePhoto}>
      <Button type="submit" variant="ghost" disabled={pending}>Hapus Foto</Button>
    </form>}
  </div>;
}
