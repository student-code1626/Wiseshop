const task = process.argv[2];

const message =
  task === "seed"
    ? "Seed data demo tersedia pada T02 setelah katalog disetujui."
    : "Reset basis data demo memerlukan migrasi T01 dan seed T02.";

console.error(message);
process.exitCode = 1;
