export function shippingCity(value: string) {
  return value.trim().toLowerCase().replace(/\s+/g, " ").replace(/^(?:kabupaten |kab\.? |kota )bogor$/, "bogor");
}
