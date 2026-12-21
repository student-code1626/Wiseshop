import { getAuth } from "@/lib/auth";
import { withOtpDeliveryStatus } from "@/lib/otp-email";

function handler(request: Request) {
  return getAuth().handler(request);
}

export { handler as GET };

export function POST(request: Request) {
  const path = new URL(request.url).pathname;
  return withOtpDeliveryStatus(() => handler(request), path.replace(/\/$/, "").endsWith("/email-otp/send-verification-otp"));
}
