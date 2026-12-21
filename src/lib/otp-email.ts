import { AsyncLocalStorage } from "node:async_hooks";
import { randomUUID } from "node:crypto";
import { APIError } from "better-auth/api";
import nodemailer from "nodemailer";
import { z } from "zod";

const smtpInput = z.object({
  host: z.string().trim().min(1),
  port: z.coerce.number().int().min(1).max(65_535),
  user: z.string().min(1),
  pass: z.string().min(1),
  from: z.email(),
});

const otpDelivery = new AsyncLocalStorage<{ status: "pending" | "accepted" | "failed" }>();

export function withOtpDeliveryStatus(handler: () => Promise<Response>, requireDelivery = false) {
  const delivery: { status: "pending" | "accepted" | "failed" } = { status: "pending" };
  return otpDelivery.run(delivery, async () => {
    const response = await handler();
    // Better Auth can report success even after logging a rejected delivery promise.
    if (response.ok && (delivery.status === "failed" || (requireDelivery && delivery.status !== "accepted"))) {
      return Response.json({ message: "Email OTP belum bisa dikirim. Coba lagi nanti." }, { status: 503 });
    }
    return response;
  });
}

function setDeliveryStatus(status: "accepted" | "failed") {
  const delivery = otpDelivery.getStore();
  if (delivery) delivery.status = status;
}

function deliveryError(message: string) {
  setDeliveryStatus("failed");
  return new APIError("SERVICE_UNAVAILABLE", { message });
}

function smtpSettings() {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM } = process.env;
  const logOnly = process.env.NODE_ENV === "development" && ![SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM].some(Boolean);
  const from = SMTP_FROM?.trim();
  const address = from?.match(/^[^<>\r\n]*<([^<>\r\n]+)>$/)?.[1].trim() ?? from;
  const config = smtpInput.safeParse({ host: SMTP_HOST, port: SMTP_PORT, user: SMTP_USER, pass: SMTP_PASS, from: address });
  return { logOnly, config };
}

export function otpEmailAvailable() {
  const { logOnly, config } = smtpSettings();
  return logOnly || config.success;
}

export async function sendOtpEmail(email: string, otp: string, type: string) {
  const { logOnly, config } = smtpSettings();
  if (logOnly) {
    console.info(`[WiseShop OTP] ${type} ${email} ${otp}`);
    setDeliveryStatus("accepted");
    return;
  }
  if (!config.success) {
    throw deliveryError("Pengiriman email OTP belum dikonfigurasi.");
  }
  const { host, port, user, pass, from } = config.data;
  const transporter = nodemailer.createTransport({
    host, port, secure: port === 465, requireTLS: port !== 465,
    auth: { user, pass },
    connectionTimeout: 8_000,
    greetingTimeout: 8_000,
    socketTimeout: 12_000,
  });
  const purpose = type === "forget-password" ? "untuk mengatur ulang kata sandi" : "untuk masuk ke WiseShop";
  const messageReference = randomUUID().slice(0, 8).toUpperCase();
  try {
    const result = await transporter.sendMail({
      from: { name: "WiseShop", address: from }, to: email,
      envelope: { from, to: [email] },
      subject: `Kode OTP WiseShop #${messageReference}`,
      text: `Kode OTP ${purpose}: ${otp}\n\nKode berlaku selama 5 menit. Jika Anda tidak meminta kode ini, abaikan email ini.`,
    });
    if (!result.accepted.length) throw new Error("SMTP did not accept the recipient.");
    setDeliveryStatus("accepted");
    const smtpStatus = result.response?.match(/^\d{3}\b/)?.[0];
    console.info("WiseShop SMTP OTP accepted", { smtpStatus });
  } catch (error) {
    const result = z.object({ code: z.string().regex(/^[A-Z0-9_]+$/), responseCode: z.number().optional() }).safeParse(error);
    console.error("WiseShop SMTP delivery failed", result.success ? result.data : undefined);
    throw deliveryError("Email OTP belum bisa dikirim. Coba lagi nanti.");
  }
}
