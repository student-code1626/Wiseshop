import { createHash, randomUUID } from "node:crypto";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";
import { profilePhotoFilename, profilePhotoLimit, profilePhotoRoute } from "@/lib/profile-image";

function ownerDirectory(userId: string) {
  return join(process.cwd(), "data", "uploads", "profiles", createHash("sha256").update(userId).digest("hex"));
}

export async function saveProfilePhoto(userId: string, file: File) {
  if (file.size === 0 || file.size > profilePhotoLimit) throw new Error("Invalid profile photo size.");
  const image = sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 16_000_000 });
  const { format } = await image.metadata();
  if (format !== "jpeg" && format !== "png" && format !== "webp") throw new Error("Unsupported profile photo format.");
  const bytes = await image.rotate().resize(320, 320, { fit: "cover" }).webp({ quality: 82 }).toBuffer();
  const name = randomUUID() + ".webp";
  const directory = ownerDirectory(userId);
  await mkdir(directory, { recursive: true });
  await writeFile(join(directory, name), bytes, { flag: "wx" });
  return profilePhotoRoute + name;
}

export async function readProfilePhoto(userId: string, path: string) {
  const filename = profilePhotoFilename(path);
  return filename ? readFile(join(ownerDirectory(userId), filename)).catch(() => null) : null;
}

export async function removeProfilePhoto(userId: string, path: string | null) {
  const filename = profilePhotoFilename(path);
  if (filename) await unlink(join(ownerDirectory(userId), filename)).catch(() => undefined);
}
