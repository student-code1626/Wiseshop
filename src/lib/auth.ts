import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { emailOTP } from "better-auth/plugins";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { account, session, user, verification } from "@/db/schema";
import { emailInput, nameInput, otpInput, passwordInput } from "./auth-input";
import { otpEmailAvailable, sendOtpEmail } from "./otp-email";

export function googleEnabled() {
  return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
}

const inputs = new Map<string, z.ZodType>([
  ["/email-otp/send-verification-otp", z.object({ email: emailInput, type: z.literal("sign-in") })],
  ["/sign-in/email-otp", z.object({ email: emailInput, otp: otpInput, name: nameInput.optional() })],
  ["/sign-in/email", z.object({ email: emailInput, password: passwordInput })],
  ["/email-otp/request-password-reset", z.object({ email: emailInput })],
  ["/email-otp/reset-password", z.object({ email: emailInput, otp: otpInput, password: passwordInput })],
]);

function createAuth() {
  const secret = z.string().min(32).parse(process.env.BETTER_AUTH_SECRET);
  const baseURL = z.url({ protocol: /^https?$/ }).parse(process.env.BETTER_AUTH_URL);

  return betterAuth({
    appName: "WiseShop",
    baseURL,
    secret,
    database: drizzleAdapter(getDb(), {
      provider: "mysql",
      schema: { user, session, account, verification },
      transaction: true,
    }),
    account: { accountLinking: { disableImplicitLinking: true } },
    user: {
      additionalFields: {
        role: { type: ["buyer", "seller", "admin"], defaultValue: "buyer", input: false },
        suspendedAt: { type: "date", required: false, input: false },
      },
    },
    emailAndPassword: {
      enabled: true,
      disableSignUp: true,
      requireEmailVerification: true,
      revokeSessionsOnPasswordReset: true,
    },
    socialProviders: {
      google: {
        enabled: googleEnabled(),
        clientId: process.env.GOOGLE_CLIENT_ID ?? "",
        clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? "",
      },
    },
    disabledPaths: [
      "/email-otp/check-verification-otp",
      "/email-otp/verify-email",
      "/email-otp/request-email-change",
      "/email-otp/change-email",
      "/forget-password/email-otp",
    ],
    onAPIError: { errorURL: "/masuk?gagal=google" },
    verification: { storeIdentifier: "hashed" },
    rateLimit: {
      enabled: true,
      window: 60,
      max: 30,
      customRules: {
        "/sign-in/email": { window: 60, max: 5 },
        "/sign-in/social": { window: 60, max: 5 },
      },
    },
    hooks: {
      before: createAuthMiddleware(async (ctx) => {
        const schema = inputs.get(ctx.path);
        if (!schema) return;
        const result = schema.safeParse(ctx.body);
        if (!result.success) {
          throw new APIError("BAD_REQUEST", { message: "Periksa kembali isian formulir." });
        }
        if ((ctx.path === "/email-otp/send-verification-otp" || ctx.path === "/email-otp/request-password-reset") && !otpEmailAvailable()) {
          throw new APIError("SERVICE_UNAVAILABLE", { message: "Pengiriman email OTP belum dikonfigurasi." });
        }
        return { context: { body: result.data } };
      }),
    },
    databaseHooks: {
      user: {
        create: {
          async before(newUser, context) {
            if (context?.path !== "/sign-in/email-otp") return;
            if (!nameInput.safeParse(newUser.name).success) {
              throw new APIError("BAD_REQUEST", { code: "NAME_REQUIRED", message: "Isi nama di halaman daftar." });
            }
          },
        },
      },
      session: {
        create: {
          async before(newSession) {
            const [accountUser] = await getDb().select({ suspendedAt: user.suspendedAt })
              .from(user).where(eq(user.id, newSession.userId)).limit(1);
            if (accountUser?.suspendedAt) {
              throw new APIError("FORBIDDEN", { message: "Tidak dapat masuk." });
            }
          },
        },
      },
    },
    plugins: [
      emailOTP({
        expiresIn: 300,
        allowedAttempts: 3,
        storeOTP: "encrypted",
        rateLimit: { window: 60, max: 3 },
        async sendVerificationOTP({ email, otp, type }) {
          await sendOtpEmail(email, otp, type);
        },
      }),
      nextCookies(),
    ],
  });
}

let auth: ReturnType<typeof createAuth> | undefined;

export function getAuth() {
  return (auth ??= createAuth());
}
