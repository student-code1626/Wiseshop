import { randomUUID } from "node:crypto";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import { join } from "node:path";

const directory = join(process.cwd(), "data", "uploads");
const mime = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" };

export async function saveProductImage(file: File) {
  if (file.size === 0 || file.size > 750_000) throw new Error("Ukuran foto maksimal 750 KB.");
  const data = Buffer.from(await file.arrayBuffer());
  let extension: keyof typeof mime | undefined;
  if (data.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) extension = "jpg";
  if (data.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) extension = "png";
  if (data.toString("ascii", 0, 4) === "RIFF" && data.toString("ascii", 8, 12) === "WEBP") extension = "webp";
  if (!extension || mime[extension] !== file.type) throw new Error("Pilih foto JPEG, PNG, atau WebP.");
  const filename = randomUUID() + "." + extension;
  await mkdir(directory, { recursive: true });
  await writeFile(join(directory, filename), data, { flag: "wx" });
  return filename;
}

export async function readProductImage(filename: string) {
  if (!/^[\da-f-]{36}\.(jpg|png|webp)$/.test(filename)) return null;
  const bytes = await readFile(join(directory, filename)).catch(() => null);
  if (!bytes) return null;
  const extension = filename.split(".").at(-1) as keyof typeof mime;
  return { bytes, contentType: mime[extension] };
}

export async function discardProductImage(filename: string) {
  await unlink(join(directory, filename)).catch(() => undefined);
}
