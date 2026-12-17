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

function smtpSettings() {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM } = process.env;
  const logOnly = process.env.NODE_ENV === "development" && ![SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM].some(Boolean);
  const config = smtpInput.safeParse({ host: SMTP_HOST, port: SMTP_PORT, user: SMTP_USER, pass: SMTP_PASS, from: SMTP_FROM });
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
    return;
  }
  if (!config.success) {
    throw new APIError("SERVICE_UNAVAILABLE", { message: "Pengiriman email OTP belum dikonfigurasi." });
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
  try {
    await transporter.sendMail({
      from: { name: "WiseShop", address: from }, to: email,
      subject: "Kode OTP WiseShop",
      text: `Kode OTP ${purpose}: ${otp}\n\nKode berlaku selama 5 menit. Jika Anda tidak meminta kode ini, abaikan email ini.`,
    });
  } catch (error) {
    const result = z.object({ code: z.string().regex(/^[A-Z0-9_]+$/), responseCode: z.number().optional() }).safeParse(error);
    console.error("WiseShop SMTP delivery failed", result.success ? result.data : undefined);
    throw new APIError("SERVICE_UNAVAILABLE", { message: "Email OTP belum bisa dikirim. Coba lagi nanti." });
  }
}
