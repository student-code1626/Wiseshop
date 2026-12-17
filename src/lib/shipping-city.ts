export function shippingCity(value: string) {
  return value.trim().toLowerCase().replace(/\s+/g, " ").replace(/^kota (?!administrasi )/, "")
    .replace(/^(?:kabupaten |kab\.? )bogor$/, "bogor");
}
