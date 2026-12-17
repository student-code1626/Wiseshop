import Image from "next/image";
import { profilePhotoFilename } from "@/lib/profile-image";
import { cn } from "@/lib/utils";

export function ProfileAvatar({ name, image, className }: { name: string; image?: string | null; className?: string }) {
  const initials = name.trim().split(/\s+/).slice(0, 2).map((word) => Array.from(word)[0]).join("").toUpperCase();
  return <span className={cn("relative grid shrink-0 place-items-center overflow-hidden rounded-full bg-brand-tint font-heading font-bold text-brand-dark", className)}>
    <span aria-hidden="true">{initials}</span>
    {image && profilePhotoFilename(image) && <Image src={image} alt="" fill unoptimized className="rounded-full object-cover" />}
  </span>;
}
