import { getUser } from "@/lib/access";
import { profilePhotoRoute } from "@/lib/profile-image";
import { readProfilePhoto } from "@/server/profile-photo";

export async function GET(request: Request, { params }: { params: Promise<{ filename: string }> }) {
  const account = await getUser(request.headers);
  const { filename } = await params;
  const path = profilePhotoRoute + filename;
  const bytes = account?.image === path ? await readProfilePhoto(account.id, path) : null;
  if (!bytes) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(bytes), { headers: {
    "Content-Type": "image/webp",
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
  } });
}
