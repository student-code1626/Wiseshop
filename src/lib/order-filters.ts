export const orderFilters = {
  "belum-bayar": { label: "Belum Bayar", icon: "account_balance_wallet", statuses: ["pending"] },
  dikemas: { label: "Dikemas", icon: "package_2", statuses: ["paid", "processing"] },
  dikirim: { label: "Dikirim", icon: "local_shipping", statuses: ["shipped"] },
  selesai: { label: "Selesai", icon: "star", statuses: ["delivered", "completed"] },
} as const;
