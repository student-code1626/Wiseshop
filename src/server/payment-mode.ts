export const demoPaymentPrefix = "demo-";

export function midtransEndpoints() {
  return process.env.MIDTRANS_ENVIRONMENT === "production"
    ? { snap: "https://app.midtrans.com", core: "https://api.midtrans.com", merchant: "production" as const }
    : { snap: "https://app.sandbox.midtrans.com", core: "https://api.sandbox.midtrans.com", merchant: "sandbox" as const };
}

export function demoPaymentsEnabled() {
  const local = process.env.BETTER_AUTH_URL;
  return process.env.PAYMENT_DEMO_MODE === "true" && Boolean(local && URL.canParse(local)
    && ["localhost", "127.0.0.1", "[::1]"].includes(new URL(local).hostname));
}

export function paymentMode() {
  if (process.env.MIDTRANS_SERVER_KEY) return "midtrans";
  return demoPaymentsEnabled() ? "demo" : null;
}

export function isDemoPayment(reference: string) {
  return reference.startsWith(demoPaymentPrefix);
}
