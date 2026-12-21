import { access, readFile } from "node:fs/promises";
import { z } from "zod";
import { catalogDetails } from "./catalog-details.ts";

const categorySlugs = ["laptop", "hp", "tablet", "gadget", "buku", "komik", "novel", "jam-tangan"] as const;
const approvedCatalog = z.object({
  status: z.literal("APPROVED"),
  categories: z.record(z.enum(categorySlugs), z.array(z.object({
    name: z.string().trim().min(1).max(255),
    source: z.enum(["stitch", "usulan"]),
  })).min(1)),
});
const stitchAssets = z.record(z.string(), z.object({
  screen: z.string(),
  images: z.array(z.object({ url: z.string().startsWith("/products/stitch/"), altText: z.string().min(1).max(255) })).min(1),
}));

const bookFields = ["author", "publisher", "pages", "isbn", "language"];
const mobileFields = ["chipset", "ram_gb", "storage_gb", "screen", "battery_mah", "battery", "camera"];
const categoryInfo = {
  laptop: {
    name: "Laptop", parent: "elektronik", store: "ruang-komputasi",
    fields: ["cpu", "ram_gb", "storage_gb", "panel", "resolution", "screen_in", "weight_kg", "battery_wh", "gpu"],
  },
  hp: { name: "HP", parent: "elektronik", store: "gawai-kota", fields: mobileFields },
  tablet: { name: "Tablet", parent: "elektronik", store: "gawai-kota", fields: mobileFields },
  gadget: {
    name: "Gadget", parent: "elektronik", store: "peranti-studio",
    fields: ["type", "connection", "dpi", "battery_hours", "battery_mah", "driver_mm", "power_w",
      "ports", "resolution", "screen_in", "refresh_hz", "capacity_l", "storage_gb"],
  },
  buku: { name: "Buku Umum", parent: "buku-dan-bacaan", store: "teras-bacaan", fields: bookFields },
  komik: { name: "Komik", parent: "buku-dan-bacaan", store: "teras-bacaan", fields: bookFields },
  novel: { name: "Novel", parent: "buku-dan-bacaan", store: "teras-bacaan", fields: bookFields },
  "jam-tangan": {
    name: "Jam Tangan", parent: null, store: "ruang-waktu",
    fields: ["movement", "diameter_mm", "material", "water_resistance_m"],
  },
};

type Field = { key: string; label: string; type: "text" | "number"; unit?: string };

const fields: Record<string, Omit<Field, "key">> = {
  cpu: { label: "Prosesor", type: "text" },
  chipset: { label: "Chipset", type: "text" },
  ram_gb: { label: "RAM", type: "number", unit: "GB" },
  storage_gb: { label: "Penyimpanan", type: "number", unit: "GB" },
  panel: { label: "Panel", type: "text" },
  resolution: { label: "Resolusi", type: "text" },
  screen: { label: "Layar", type: "text" },
  screen_in: { label: "Ukuran layar", type: "number", unit: "inci" },
  weight_kg: { label: "Berat", type: "number", unit: "kg" },
  battery_wh: { label: "Kapasitas baterai", type: "number", unit: "Wh" },
  battery_mah: { label: "Kapasitas baterai", type: "number", unit: "mAh" },
  battery_hours: { label: "Daya tahan baterai", type: "number", unit: "jam" },
  battery: { label: "Baterai", type: "text" },
  gpu: { label: "GPU", type: "text" },
  camera: { label: "Kamera", type: "text" },
  type: { label: "Jenis perangkat", type: "text" },
  connection: { label: "Koneksi", type: "text" },
  dpi: { label: "Sensitivitas", type: "number", unit: "dpi" },
  driver_mm: { label: "Driver", type: "number", unit: "mm" },
  power_w: { label: "Daya", type: "number", unit: "W" },
  ports: { label: "Jumlah port", type: "number" },
  refresh_hz: { label: "Refresh rate", type: "number", unit: "Hz" },
  capacity_l: { label: "Kapasitas", type: "number", unit: "L" },
  author: { label: "Penulis", type: "text" },
  publisher: { label: "Penerbit", type: "text" },
  pages: { label: "Halaman", type: "number" },
  isbn: { label: "ISBN", type: "text" },
  language: { label: "Bahasa", type: "text" },
  movement: { label: "Mesin jam", type: "text" },
  diameter_mm: { label: "Lebar atau diameter kotak", type: "number", unit: "mm" },
  material: { label: "Material kotak", type: "text" },
  water_resistance_m: { label: "Rating ketahanan air", type: "number", unit: "m" },
};

export const demoCategories = [
  { name: "Elektronik", slug: "elektronik", parent: null, specFields: null },
  { name: "Buku dan Bacaan", slug: "buku-dan-bacaan", parent: null, specFields: null },
  ...categorySlugs.map((slug) => ({
    name: categoryInfo[slug].name,
    slug,
    parent: categoryInfo[slug].parent,
    specFields: categoryInfo[slug].fields.map((key): Field => ({ key, ...fields[key] })),
  })),
];

export const demoStores = [
  { owner: "seller", name: "Ruang Komputasi", slug: "ruang-komputasi", city: "Bandung", description: "Laptop kerja, kuliah, dan gaming dengan pilihan konfigurasi yang jelas." },
  { owner: "gawai", name: "Gawai Kota", slug: "gawai-kota", city: "Jakarta Barat", description: "Ponsel dan tablet dari berbagai kelas, termasuk pilihan perangkat impor." },
  { owner: "peranti", name: "Peranti Studio", slug: "peranti-studio", city: "Tangerang", description: "Aksesori meja kerja, audio, serta elektronik rumah dan kantor." },
  { owner: "bacaan", name: "Teras Bacaan", slug: "teras-bacaan", city: "Yogyakarta", description: "Buku, komik, dan novel berbahasa Indonesia serta edisi impor." },
  { owner: "waktu", name: "Ruang Waktu", slug: "ruang-waktu", city: "Semarang", description: "Jam analog, mekanis, dan jam olahraga untuk berbagai kegiatan." },
];

export const demoPassword = "WiseShop-Demo-2026!";

export function slugify(name: string) {
  return name.toLowerCase().replaceAll("×", "x").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export async function loadDemoProducts() {
  const file = await readFile(new URL("./approved-catalog.json", import.meta.url), "utf8");
  const catalog = approvedCatalog.safeParse(JSON.parse(file));

  if (!catalog.success) {
    throw new Error("Katalog demo harus berstatus APPROVED dan semua kategori wajib terisi.");
  }

  const detailsByName = new Map(catalogDetails.map((details) => [details.name, details]));
  const assets = stitchAssets.parse(JSON.parse(await readFile(new URL("./stitch-product-images.json", import.meta.url), "utf8")));
  const products = categorySlugs.flatMap((category) =>
    catalog.data.categories[category].filter(({ source }) => source === "stitch").map(({ name }) => {
      const details = detailsByName.get(name);
      if (!details) {
        throw new Error(`Detail demo belum tersedia untuk ${name}.`);
      }

      const specFields = categoryInfo[category].fields;
      for (const [key, value] of Object.entries(details.specs)) {
        const expected = fields[key]?.type;
        if (!specFields.includes(key) || typeof value !== (expected === "text" ? "string" : "number")) {
          throw new Error(`Spesifikasi ${key} tidak valid untuk ${name}.`);
        }
      }

      const slug = slugify(name);
      const gallery = assets[name]?.images;
      if (!gallery) throw new Error(`Foto Stitch belum tersedia untuk ${name}.`);
      return {
        ...details, slug, category, store: categoryInfo[category].store,
        gallery,
      };
    }),
  );

  if (products.length !== Object.keys(assets).length ||
      new Set(products.map(({ slug }) => slug)).size !== products.length) {
    throw new Error("Katalog harus cocok dengan produk unik di ekspor Stitch.");
  }

  const images = [...products.flatMap(({ gallery }) => gallery.map(({ url }) => url)), ...demoStores.map(({ slug }) => `/products/${slug}-logo.webp`)];
  await Promise.all(images.map(async (path) => {
    try {
      await access(new URL(`../public${path}`, import.meta.url));
    } catch {
      throw new Error(`Aset demo tidak tersedia: ${path}.`);
    }
  }));

  return products;
}
