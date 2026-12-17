export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || !process.env.MIDTRANS_SERVER_KEY || !process.env.DATABASE_URL) return;
  const { updateExpiredPayments } = await import("./server/payment");
  const run = async () => {
    try {
      await updateExpiredPayments();
    } catch {
      console.error("WiseShop could not reconcile expired payments.");
    } finally {
      setTimeout(run, 60_000).unref();
    }
  };
  setTimeout(run, 60_000).unref();
}
