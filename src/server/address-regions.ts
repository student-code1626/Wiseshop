import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";
import type { AddressRegion } from "@/lib/address-region";

type RegionRow = [string, string, string, string, string, string];

function normalize(value: string) {
  return value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

let directory: ReturnType<typeof loadRegions> | undefined;

async function loadRegions() {
  const source = await readFile(join(process.cwd(), "data", "address-regions.json.gz"));
  const rows = JSON.parse(gunzipSync(source).toString("utf8")) as RegionRow[];
  const items = rows.map(([code, village, district, city, province, postalCode]) => {
    const region: AddressRegion = { code, village, district, city, province, postalCode };
    return { region, village: normalize(village), district: normalize(district), search: normalize([village, district, city, province, postalCode].join(" ")) };
  });
  return { items, byCode: new Map(items.map(({ region }) => [region.code, region])) };
}

function regions() {
  return directory ??= loadRegions().catch((error) => {
    directory = undefined;
    throw error;
  });
}

export async function regionByCode(code: string) {
  return (await regions()).byCode.get(code);
}

export async function searchAddressRegions(query: string) {
  const normalized = normalize(query);
  if (normalized.length < 2) return [];
  const words = normalized.split(" ");
  const matches: AddressRegion[][] = [[], [], []];
  for (const item of (await regions()).items) {
    if (!words.every((word) => item.search.includes(word))) continue;
    const exact = normalized === item.village || normalized === item.district || normalized === item.region.postalCode;
    const bucket = matches[exact ? 0 : item.village.startsWith(normalized) || item.district.startsWith(normalized) ? 1 : 2];
    if (bucket.length < 12) bucket.push(item.region);
    if (matches[0].length === 12) break;
  }
  return matches.flat().slice(0, 12);
}
