import { createHash, randomUUID } from "node:crypto";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";
import { profilePhotoFilename, profilePhotoLimit, profilePhotoMaxPixels, profilePhotoRoute, profilePhotoSize } from "@/lib/profile-image";

export class InvalidProfilePhoto extends Error {}

function ownerDirectory(userId: string) {
  return join(process.cwd(), "data", "uploads", "profiles", createHash("sha256").update(userId).digest("hex"));
}

export async function saveProfilePhoto(userId: string, file: File) {
  if (file.size === 0 || file.size > profilePhotoLimit) throw new InvalidProfilePhoto("Invalid profile photo size.");
  let bytes: Buffer;
  try {
    const image = sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: profilePhotoMaxPixels });
    const { format } = await image.metadata();
    if (format !== "jpeg" && format !== "png" && format !== "webp") throw new InvalidProfilePhoto("Unsupported profile photo format.");
    bytes = await image.rotate().resize(profilePhotoSize, profilePhotoSize, { fit: "cover" }).webp({ quality: 82 }).toBuffer();
  } catch (error) {
    throw new InvalidProfilePhoto("Could not read the profile photo.", { cause: error });
  }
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
