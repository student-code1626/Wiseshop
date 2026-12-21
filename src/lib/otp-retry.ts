export const otpResendDelayMs = 60_000;

export function otpRetryAt(headers: Headers, now: number) {
  const seconds = headers.get("X-Retry-After") ?? headers.get("Retry-After");
  return now + (seconds !== null && /^\d{1,6}$/.test(seconds) ? Math.max(1, Number(seconds)) * 1000 : otpResendDelayMs);
}

export function otpWaitSeconds(deadline: number, now: number) {
  return Math.max(0, Math.ceil((deadline - now) / 1000));
}
