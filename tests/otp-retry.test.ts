import assert from "node:assert/strict";
import test from "node:test";
import { otpResendDelayMs, otpRetryAt, otpWaitSeconds } from "../src/lib/otp-retry.ts";

test("OTP cooldown follows the server's retry header", () => {
  const now = 1_000;
  const deadline = otpRetryAt(new Headers({ "X-Retry-After": "38", "Retry-After": "60" }), now);
  assert.equal(otpWaitSeconds(deadline, now), 38);
  assert.equal(otpWaitSeconds(deadline, now + 37_001), 1);
  assert.equal(otpWaitSeconds(deadline, now + 38_000), 0);
});

test("OTP cooldown handles absent or invalid retry headers", () => {
  const now = 1_000;
  assert.equal(otpRetryAt(new Headers({ "Retry-After": "12" }), now), 13_000);
  assert.equal(otpRetryAt(new Headers(), now), now + otpResendDelayMs);
  assert.equal(otpRetryAt(new Headers({ "X-Retry-After": "-1" }), now), now + otpResendDelayMs);
  assert.equal(otpRetryAt(new Headers({ "X-Retry-After": "0" }), now), now + 1_000);
});
