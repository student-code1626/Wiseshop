type Specs = Record<string, string | number>;

export type CatalogDetails = {
  name: string;
  price: number;
  variant: string;
  specs: Specs;
  description: string;
  colors?: string[];
};

function laptop(
  name: string, price: number, variant: string, cpu: string, ram: number,
  storage: number, panel: string, resolution: string, inches: number,
  weight: number, battery: number, gpu: string, description: string,
): CatalogDetails {
  return {
    name, price, variant, description,
    specs: {
      cpu, ram_gb: ram, storage_gb: storage, panel, resolution, screen_in: inches,
      weight_kg: weight, battery_wh: battery, gpu,
    },
  };
}

function mobile(
  name: string, price: number, variant: string, chipset: string, ram: number,
  storage: number, screen: string, battery: number | string, camera: string,
  description: string, colors?: string[],
): CatalogDetails {
  return {
    name, price, variant, description, colors,
    specs: {
      chipset, ram_gb: ram, storage_gb: storage, screen,
      ...(typeof battery === "number" ? { battery_mah: battery } : { battery: battery }),
      camera,
    },
  };
}

function book(
  name: string, price: number, author: string, publisher: string, pages: number,
  isbn: string, language: string, binding: string, description: string,
): CatalogDetails {
  return {
    name, price, variant: `${binding} · ${language}`, description,
    specs: { author, publisher, pages, isbn, language },
  };
}

function watch(
  name: string, price: number, variant: string, movement: string, diameter: number,
  material: string, resistance: number, description: string,
): CatalogDetails {
  return {
    name, price, variant, description,
    specs: { movement, diameter_mm: diameter, material, water_resistance_m: resistance },
  };
}

function gadget(
  name: string, price: number, variant: string, specs: Specs, description: string,
): CatalogDetails {
  return { name, price, variant, specs, description };
}

export const catalogDetails = [
  laptop("Apple MacBook Neo", 10_749_000, "8 GB / 256 GB · Silver", "Apple A18 Pro", 8, 256, "IPS", "2408 × 1506", 13, 1.23, 36.5, "Apple GPU 5-core", "Laptop 13 inci dengan penyimpanan SSD dan bodi aluminium untuk kerja harian."),
  laptop("ASUS Vivobook S 14 OLED", 16_349_000, "S5406SA · 16 GB / 512 GB", "Intel Core Ultra 5 226V", 16, 512, "OLED", "1920 × 1200", 14, 1.3, 75, "Intel Arc 130V", "Laptop ringkas berbodi logam dengan layar OLED 16:10 dan pengisian USB-C."),
  laptop("Acer Aspire Lite 14 (AL14-31P)", 4_879_000, "AL14-31P-C3MH · 8 GB / 256 GB", "Intel N100", 8, 256, "IPS", "1920 × 1200", 14, 1.35, 45.6, "Intel UHD Graphics", "Notebook 14 inci yang ringan untuk dokumen, kelas daring, dan penelusuran web."),
  laptop("Acer Nitro V 16S (ANV16S-41)", 18_749_000, "ANV16S-41-A76Y56 · 16 GB / 512 GB", "AMD Ryzen 7 260", 16, 512, "IPS", "1920 × 1200", 16, 2.1, 76, "NVIDIA GeForce RTX 5060 Laptop", "Laptop gaming dengan layar IPS 180 Hz, grafis diskret, dan pendingin kipas ganda."),
  laptop("Lenovo IdeaPad Slim 5 14 OLED", 13_729_000, "14IMH9 · 16 GB / 512 GB", "Intel Core Ultra 5 125H", 16, 512, "OLED", "1920 × 1200", 14, 1.46, 57, "Intel Arc Graphics", "Laptop 14 inci dengan layar OLED dan penyimpanan NVMe untuk produktivitas."),
  laptop("Lenovo ThinkPad E14 Gen 6", 13_479_000, "Intel · 16 GB / 512 GB", "Intel Core Ultra 5 125U", 16, 512, "IPS", "1920 × 1200", 14, 1.42, 57, "Intel Graphics", "Laptop bisnis dengan keyboard ThinkPad, port Ethernet, dan layar IPS antirefleksi."),
  laptop("Lenovo ThinkBook 14 G7", 10_849_000, "21MV001HGE · 16 GB / 512 GB", "AMD Ryzen 5 7535HS", 16, 512, "IPS", "1920 × 1200", 14, 1.36, 45, "AMD Radeon 660M", "Laptop kerja dengan layar 16:10 serta konektivitas USB-C dan HDMI."),
  laptop("Dell Inspiron 14 5440", 12_649_000, "Core 5 · 16 GB / 512 GB", "Intel Core 5 120U", 16, 512, "WVA", "1920 × 1200", 14, 1.56, 54, "Intel Graphics", "Laptop 14 inci dengan panel sudut pandang lebar untuk kerja sehari-hari."),

  mobile("Samsung Galaxy A57 5G", 7_349_000, "8 GB / 256 GB", "Exynos 1680", 8, 256, "6,7 inci Super AMOLED Plus 120 Hz", 5000, "50 MP OIS + 12 MP ultrawide + 5 MP macro", "Ponsel 5G dengan layar 120 Hz dan kamera utama berstabilisasi optik."),
  mobile("Apple iPhone 17", 16_849_000, "8 GB / 256 GB", "Apple A19", 8, 256, "6,3 inci Super Retina XDR, hingga 120 Hz", 3692, "48 MP utama + 48 MP ultrawide", "iPhone dengan ProMotion, kamera ganda 48 MP, dan USB-C.", ["Black", "Lavender"]),
  mobile("Xiaomi 15 Ultra 5G", 17_749_000, "16 GB / 512 GB", "Snapdragon 8 Elite", 16, 512, "6,73 inci AMOLED LTPO 120 Hz", 5410, "50 MP utama + 50 MP ultrawide + 50 MP telefoto + 200 MP telefoto", "Ponsel untuk fotografi dengan empat kamera belakang, termasuk dua telefoto."),
  mobile("Samsung Galaxy A56 5G", 5_689_000, "8 GB / 128 GB", "Exynos 1580", 8, 128, "6,7 inci Super AMOLED 120 Hz", 5000, "50 MP OIS + 12 MP ultrawide + 5 MP macro", "Ponsel kelas menengah dengan layar FHD+ dan pengisian hingga 45 W."),
  mobile("Google Pixel 9a", 7_849_000, "8 GB / 128 GB", "Google Tensor G4", 8, 128, "6,3 inci Actua pOLED hingga 120 Hz", 5100, "48 MP utama + 13 MP ultrawide", "Pixel edisi impor dengan kamera utama berstabilisasi optik dan penyimpanan 128 GB."),
  mobile("Xiaomi Redmi Note 14 Pro 5G", 4_399_000, "8 GB / 256 GB", "MediaTek Dimensity 7300-Ultra", 8, 256, "6,67 inci AMOLED 120 Hz", 5110, "200 MP OIS + 8 MP ultrawide + 2 MP macro", "Ponsel 5G dengan panel AMOLED dan kamera utama 200 MP pada edisi global."),
  mobile("POCO X7 Pro", 4_769_000, "12 GB / 256 GB", "MediaTek Dimensity 8400-Ultra", 12, 256, "6,67 inci AMOLED 120 Hz", 6000, "50 MP OIS + 8 MP ultrawide", "Ponsel versi global dengan penyimpanan UFS 4.0 dan pengisian hingga 90 W."),

  mobile("Apple iPad Air 11 inci (M2)", 9_249_000, "Wi-Fi · 8 GB / 128 GB", "Apple M2", 8, 128, "11 inci Liquid Retina IPS", "28,93 Wh", "12 MP belakang + 12 MP ultrawide depan", "Tablet Wi-Fi dengan dukungan Apple Pencil Pro dan kamera depan pada sisi lanskap.", ["Space Gray", "Blue"]),
  mobile("Samsung Galaxy Tab S10 FE", 7_489_000, "Wi-Fi · 8 GB / 128 GB", "Exynos 1580", 8, 128, "10,9 inci TFT 90 Hz", 8000, "13 MP belakang + 12 MP ultrawide depan", "Tablet Wi-Fi dengan S Pen dan penyimpanan yang bisa diperluas melalui microSD."),
  mobile("Xiaomi Pad 7", 5_129_000, "8 GB / 256 GB", "Snapdragon 7+ Gen 3", 8, 256, "11,2 inci LCD 3.2K 144 Hz", 8850, "13 MP belakang + 8 MP depan", "Tablet dengan layar 3:2 dan empat speaker untuk membaca dan menonton."),
  mobile("Lenovo Tab P12", 5_579_000, "TB370FU · 8 GB / 128 GB", "MediaTek Dimensity 7050", 8, 128, "12,7 inci LTPS LCD 2944 × 1840", 10200, "8 MP belakang + 13 MP ultrawide depan", "Tablet layar besar dengan empat speaker dan slot microSD."),

  gadget("Logitech MX Master 3S", 1_429_000, "Graphite", { type: "Mouse", connection: "Bluetooth LE / Logi Bolt", dpi: 8000 }, "Mouse ergonomis tangan kanan dengan roda MagSpeed dan sensor 8.000 DPI."),
  gadget("JBL Tune 520BT", 569_000, "Black", { type: "Headphone on-ear", connection: "Bluetooth 5.3", battery_hours: 57, driver_mm: 33 }, "Headphone nirkabel model on-ear, dengan desain lipat dan koneksi multipoint."),
  gadget("Keychron K2 Pro", 1_469_000, "Hot-swappable · RGB · K Pro Brown", { type: "Keyboard mekanis 75%", connection: "Bluetooth 5.1 / USB-C", battery_mah: 4000 }, "Keyboard mekanis 84 tombol dengan pemetaan QMK/VIA dan pilihan koneksi kabel."),
  gadget("Sony WH-1000XM5", 4_639_000, "Black", { type: "Headphone over-ear ANC", connection: "Bluetooth 5.2 / 3,5 mm", battery_hours: 30, driver_mm: 30 }, "Headphone over-ear dengan peredam bising aktif dan daya tahan hingga 30 jam saat ANC aktif."),
  gadget("UGREEN Nexode 100W", 759_000, "100 W · 3 USB-C + 1 USB-A", { type: "Pengisi daya GaN", power_w: 100, ports: 4 }, "Pengisi daya dinding GaN untuk laptop dan perangkat USB, dengan empat port."),
  gadget("Anker PowerCore 20000mAh", 649_000, "A1281 · 18 W", { type: "Power bank", battery_mah: 20000, power_w: 18, ports: 2, connection: "USB-C Power Delivery (masuk/keluar), USB-A (keluar)" }, "PowerCore Essential 20.000 mAh dengan output hingga 18 W dari satu port dan 15 W total saat kedua port digunakan."),
  gadget("TP-Link Tapo C210", 419_000, "C210 · 3 MP", { type: "Kamera pan/tilt dalam ruang", connection: "Wi-Fi 2,4 GHz", resolution: "2304 × 1296" }, "Kamera dalam ruangan dengan kontrol pan/tilt dan perekaman ke microSD."),
  gadget("LG UltraGear 27 inci 180 Hz", 3_389_000, "27GS75Q-B · QHD", { type: "Monitor IPS", screen_in: 27, refresh_hz: 180, resolution: "2560 × 1440" }, "Monitor gaming QHD dengan panel IPS dan refresh rate asli 180 Hz."),
  gadget("Philips Air Fryer 4,1 L", 1_289_000, "HD9200/91 · Black", { type: "Air fryer", capacity_l: 4.1, power_w: 1400 }, "Air fryer dengan pengatur suhu dan timer manual serta keranjang lepas-pasang."),
  gadget("Epson EcoTank L3210", 2_259_000, "L3210 · USB", { type: "Printer tangki tinta multifungsi", connection: "USB", resolution: "5760 × 1440 dpi" }, "Printer tangki tinta yang juga mendukung pemindaian dan penyalinan dokumen."),
  gadget("Logitech G304 LIGHTSPEED", 509_000, "Black", { type: "Mouse gaming", connection: "USB receiver LIGHTSPEED", dpi: 12000 }, "Mouse gaming nirkabel dengan sensor HERO dan daya dari satu baterai AA."),
  gadget("Samsung Portable SSD T7 Shield", 1_739_000, "1 TB · Black", { type: "SSD eksternal", connection: "USB 3.2 Gen 2", storage_gb: 1000 }, "SSD eksternal 1 TB dengan bodi berlapis karet dan rating IP65."),

  book("Funiculi Funicula", 79_500, "Toshikazu Kawaguchi", "Gramedia Pustaka Utama", 224, "9786020651927", "Indonesia", "Sampul lunak", "Novel tentang kedai kopi di Tokyo dan kesempatan singkat untuk kembali ke masa lalu."),
  book("Atomic Habits", 103_500, "James Clear", "Gramedia Pustaka Utama", 352, "9786020633176", "Indonesia", "Sampul lunak", "Buku pengembangan diri tentang perubahan kecil dan cara membangun kebiasaan harian."),
  book("Filosofi Teras", 96_500, "Henry Manampiring", "Penerbit Buku Kompas", 320, "9786024125189", "Indonesia", "Sampul lunak", "Pengantar filsafat Stoa dengan contoh penerapan pada masalah sehari-hari."),
  book("The Psychology of Money", 234_500, "Morgan Housel", "Harriman House", 256, "9780857197689", "Inggris", "Sampul lunak", "Kumpulan esai tentang perilaku, risiko, dan keputusan keuangan."),
  book("Sapiens", 259_500, "Yuval Noah Harari", "Harper Perennial", 464, "9780062316110", "Inggris", "Sampul lunak", "Riwayat Homo sapiens dari masyarakat pemburu-peramu hingga dunia modern."),
  book("Designing Data-Intensive Applications", 849_000, "Martin Kleppmann", "O’Reilly Media", 616, "9781449373320", "Inggris", "Sampul lunak", "Edisi pertama tentang penyimpanan, replikasi, dan sistem data terdistribusi."),
  book("Deep Work", 419_500, "Cal Newport", "Grand Central Publishing", 304, "9781455586691", "Inggris", "Sampul keras", "Buku tentang kerja dengan fokus mendalam di tengah gangguan digital."),
  book("The Design of Everyday Things", 309_500, "Don Norman", "Basic Books", 368, "9780465050659", "Inggris", "Sampul lunak", "Edisi revisi tentang rancangan benda sehari-hari dan cara pengguna memahami fungsinya."),

  book("One Piece Vol. 108", 172_500, "Eiichiro Oda", "VIZ Media", 224, "9781974752225", "Inggris", "Sampul lunak", "Volume 108 edisi cetak VIZ dari petualangan kru Topi Jerami."),
  book("Jujutsu Kaisen Vol. 26", 166_500, "Gege Akutami", "VIZ Media", 192, "9781974754977", "Inggris", "Sampul lunak", "Volume 26 edisi cetak VIZ yang melanjutkan pertarungan Gojo dan Sukuna."),
  book("Kimetsu no Yaiba Vol. 23", 169_500, "Koyoharu Gotouge", "VIZ Media", 232, "9781974723638", "Inggris", "Sampul lunak", "Volume penutup seri Demon Slayer dalam edisi cetak berbahasa Inggris."),
  book("Spy × Family Vol. 13", 164_500, "Tatsuya Endo", "VIZ Media", 200, "9781974751983", "Inggris", "Sampul lunak", "Volume 13 edisi VIZ yang mengikuti keluarga Forger dan misi para mata-mata."),
  book("Detektif Conan Vol. 104", 114_500, "Gosho Aoyama", "Shogakukan", 192, "9784098528509", "Jepang", "Sampul lunak", "Volume ke-104 dari seri misteri Detektif Conan dalam edisi cetak Jepang."),
  book("Doraemon Vol. 1", 109_500, "Fujiko F. Fujio", "Shogakukan", 192, "9784091400017", "Jepang", "Sampul lunak", "Volume pertama edisi Jepang, berisi cerita awal Doraemon dan Nobita."),

  book("Laut Bercerita", 105_500, "Leila S. Chudori", "Kepustakaan Populer Gramedia", 400, "9786024246945", "Indonesia", "Sampul lunak", "Novel tentang aktivisme, kehilangan, dan keluarga yang mencari jawaban."),
  book("Bumi", 89_500, "Tere Liye", "Gramedia Pustaka Utama", 440, "9786020301129", "Indonesia", "Sampul lunak", "Buku pertama seri fantasi Bumi yang memperkenalkan Raib dan dunia paralel."),
  book("Cantik Itu Luka", 128_500, "Eka Kurniawan", "Gramedia Pustaka Utama", 489, "9786020312583", "Indonesia", "Sampul lunak", "Novel berlatar kota fiktif Halimunda yang memadukan sejarah dan realisme magis."),
  book("Yellowface", 349_500, "R. F. Kuang", "William Morrow", 336, "9780063250833", "Inggris", "Sampul keras", "Novel satir tentang ambisi, kepengarangan, dan industri penerbitan."),
  book("Pulang — Leila S. Chudori", 119_500, "Leila S. Chudori", "Kepustakaan Populer Gramedia", 460, "9789799105158", "Indonesia", "Sampul lunak", "Novel tentang eksil Indonesia yang membangun kehidupan baru di Paris."),

  watch("Casio G-Shock GA-700-1B", 1_659_000, "GA-700-1B · Black", "Kuarsa analog-digital", 53.4, "Resin", 200, "Jam analog-digital dengan stopwatch, lampu LED, dan konstruksi tahan guncangan."),
  watch("Casio Baby-G BA-110X", 1_539_000, "BA-110X-7A1 · White", "Kuarsa analog-digital", 43.4, "Resin", 100, "Jam analog-digital berwarna putih dengan stopwatch dan waktu dunia."),
  watch("Seiko 5 Sports", 3_879_000, "SRPD55K1 · Black", "Otomatis 4R36", 42.5, "Baja tahan karat", 100, "Jam mekanis otomatis dengan bezel putar searah dan penunjuk hari-tanggal."),
  watch("Casio Edifice Slim", 2_029_000, "EFR-S108D-1AV · Black", "Kuarsa analog", 39.9, "Baja tahan karat", 100, "Jam analog tipis dengan kaca safir serta tampilan tanggal."),
  watch("Garmin Forerunner 165", 4_169_000, "43 mm · Black/Slate Gray", "Digital GPS", 43, "Polimer diperkuat serat", 50, "Jam lari GPS dengan layar AMOLED serta metrik latihan."),
  watch("Alba Prestige Chrono", 1_479_000, "AM3413X1 · Silver", "Kuarsa kronograf", 42, "Baja tahan karat", 100, "Jam analog kronograf dengan gelang logam dan jendela tanggal."),
  watch("Daniel Wellington Quadro Melrose", 2_249_000, "Quadro Pressed Melrose · 20 × 26 mm", "Kuarsa analog", 20, "Baja tahan karat berlapis warna rose gold", 30, "Jam dengan kotak persegi panjang dan gelang jala warna rose gold."),
  watch("Casio Sheen Rose Gold", 1_929_000, "SHE-4056PG-4A · Pink Gold", "Kuarsa analog", 32, "Baja tahan karat", 50, "Jam analog berwarna rose gold dengan gelang baja tahan karat."),
  watch("Fossil Jacqueline", 1_689_000, "ES3435 · Rose Gold", "Kuarsa analog", 36, "Baja tahan karat", 30, "Jam analog dengan kotak bundar dan gelang logam warna rose gold."),
  watch("Apple Watch SE Gen 2", 3_879_000, "GPS · 40 mm · Midnight", "Digital S8 SiP", 40, "Aluminium", 50, "Jam pintar GPS dengan pemantauan aktivitas dan notifikasi dari iPhone."),
];
