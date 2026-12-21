"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore, type FormEvent, type ReactNode } from "react";
import { afterSignIn } from "@/lib/access-paths";
import { authClient } from "@/lib/auth-client";
import { otpResendDelayMs, otpRetryAt, otpWaitSeconds } from "@/lib/otp-retry";
import { Icon } from "@/components/ui/icon";
import { authInput, authLink, authPrimary, AuthShell } from "./auth-shell";
import { OtpField } from "./otp-field";

type StartMode = "login" | "register" | "reset";
type Mode = StartMode | "verify";
type Challenge = {
  email: string; name?: string; mode: StartMode; destination: string;
  resendAt: number; verifyAt?: number; requiresNewCode?: boolean;
};

const storageKey = "wiseshop.auth.otp";
const challengeChanged = "wiseshop:otp-challenge";
function subscribe(callback: () => void) {
  window.addEventListener(challengeChanged, callback);
  return () => window.removeEventListener(challengeChanged, callback);
}
const readChallenge = () => sessionStorage.getItem(storageKey);
const startPaths = { login: "/masuk", register: "/daftar", reset: "/lupa-kata-sandi" };
const titles = { login: "Masuk ke WiseShop", register: "Daftar WiseShop", reset: "Lupa kata sandi", verify: "Masukkan Kode OTP" };

function storeChallenge(challenge: Challenge | null) {
  if (challenge) sessionStorage.setItem(storageKey, JSON.stringify(challenge));
  else sessionStorage.removeItem(storageKey);
  window.dispatchEvent(new Event(challengeChanged));
}

function retryOptions(onRetry: (deadline: number) => void) {
  return { onError({ response }: { response: Response }) {
    if (response.status === 429) onRetry(otpRetryAt(response.headers, Date.now()));
  } };
}

function requestCode(email: string, mode: StartMode, onRetry?: (deadline: number) => void) {
  const fetchOptions = onRetry ? retryOptions(onRetry) : undefined;
  if (mode === "reset") return authClient.emailOtp.requestPasswordReset({ email, fetchOptions });
  return authClient.emailOtp.sendVerificationOtp({ email, type: "sign-in", fetchOptions });
}

function errorMessage(status: number, fallback: string) {
  if (status === 503) return "Email OTP belum berhasil dikirim. Periksa alamat email lalu coba lagi.";
  return status === 429 ? "Terlalu banyak percobaan. Coba lagi sebentar." : fallback;
}

export function AuthForm({ mode, next, googleSignIn, notice }: {
  mode: Mode;
  next?: string;
  googleSignIn?: ReactNode;
  notice?: string;
}) {
  const router = useRouter();
  const stored = useSyncExternalStore(subscribe, readChallenge, () => null);
  const challenge: Challenge | null = mode === "verify" && stored ? JSON.parse(stored) : null;
  const [passwordLogin, setPasswordLogin] = useState(false);
  const [pending, setPending] = useState(false);
  const running = useRef(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [now, setNow] = useState(0);
  const destination = afterSignIn(next ?? null);
  const resendAt = challenge?.resendAt ?? 0;
  const verifyAt = challenge?.verifyAt ?? 0;
  const resendSeconds = now ? otpWaitSeconds(resendAt, now) : Number(resendAt > 0);
  const verifySeconds = now ? otpWaitSeconds(verifyAt, now) : Number(verifyAt > 0);

  useEffect(() => {
    if (!resendSeconds && !verifySeconds) return;
    const delay = now ? Math.max(0, Math.min(1000, Math.max(resendAt, verifyAt) - Date.now())) : 0;
    const timer = window.setTimeout(() => setNow(Date.now()), delay);
    return () => window.clearTimeout(timer);
  }, [now, resendAt, resendSeconds, verifyAt, verifySeconds]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (running.current || (mode === "verify" && (!challenge || verifyAt > Date.now() || challenge.requiresNewCode))) return;
    const fields = new FormData(event.currentTarget);
    const email = String(fields.get("email") ?? "").trim().toLowerCase();
    const name = String(fields.get("name") ?? "").trim();
    const password = String(fields.get("password") ?? "");
    const otp = String(fields.get("otp") ?? "").trim();
    setError("");
    running.current = true;
    setPending(true);

    try {
      if (mode === "verify") {
        if (!challenge) return;
        const fetchOptions = retryOptions((deadline) => {
          setNow(Date.now());
          storeChallenge({ ...challenge, verifyAt: deadline });
        });
        const { error } = challenge.mode === "reset"
          ? await authClient.emailOtp.resetPassword({ email: challenge.email, otp, password, fetchOptions })
          : await authClient.signIn.emailOtp({ email: challenge.email, otp, name: challenge.name, fetchOptions });

        if (error) {
          if (error.code === "TOO_MANY_ATTEMPTS" || error.code === "OTP_EXPIRED") {
            storeChallenge({ ...challenge, requiresNewCode: true });
            setError(error.code === "OTP_EXPIRED"
              ? "Kode sudah kedaluwarsa. Kirim ulang untuk mendapatkan kode baru."
              : "Batas percobaan untuk kode ini habis. Kirim ulang untuk mendapatkan kode baru.");
            return;
          }
          if (error.status === 429) {
            setError("Verifikasi dibatasi sementara. Coba lagi setelah hitung mundur selesai.");
            return;
          }
          setError(errorMessage(error.status, error.code === "NAME_REQUIRED"
            ? "Untuk membuat akun, isi nama di halaman daftar."
            : "Kode tidak valid atau sudah kedaluwarsa. Periksa kode atau minta kode baru."));
          return;
        }

        storeChallenge(null);
        router.replace(challenge.mode === "reset" ? "/masuk?status=sandi" : afterSignIn(challenge.destination));
        router.refresh();
      } else if (mode === "login" && passwordLogin) {
        const { error } = await authClient.signIn.email({ email, password });
        if (error) {
          setError(errorMessage(error.status, "Tidak dapat masuk. Periksa email dan kata sandi, atau gunakan kode OTP."));
          return;
        }
        router.replace(destination);
        router.refresh();
      } else {
        const { error } = await requestCode(email, mode);
        if (error) {
          setError(errorMessage(error.status, "Kode belum bisa dikirim. Coba lagi."));
          return;
        }
        const challenge: Challenge = { email, name: name || undefined, mode, destination, resendAt: Date.now() + otpResendDelayMs };
        storeChallenge(challenge);
        router.push("/verifikasi-otp");
      }
    } catch {
      setError("Ada gangguan. Coba lagi.");
    } finally {
      running.current = false;
      setPending(false);
    }
  }

  async function resend() {
    if (!challenge || running.current || resendAt > Date.now()) return;
    setError("");
    setMessage("");
    running.current = true;
    setPending(true);
    try {
      const { error } = await requestCode(challenge.email, challenge.mode, (deadline) => {
        setNow(Date.now());
        storeChallenge({ ...challenge, resendAt: deadline });
      });
      if (error) {
        setError(errorMessage(error.status, "Kode belum bisa dikirim. Coba lagi."));
        return;
      }
      const sent = Date.now();
      setNow(sent);
      setOtpCode("");
      storeChallenge({ ...challenge, resendAt: sent + otpResendDelayMs, requiresNewCode: false });
      setMessage(challenge.mode === "reset" ? "Jika permintaan dapat diproses, kode baru akan dikirim." : "Gunakan kode dari email terbaru. Kode sebelumnya tidak berlaku.");
    } catch {
      setError("Ada gangguan. Coba lagi.");
    } finally {
      running.current = false;
      setPending(false);
    }
  }

  const changingPassword = challenge?.mode === "reset";
  const needsNewCode = Boolean(challenge?.requiresNewCode);
  const displayedError = error || (needsNewCode ? "Kode ini tidak dapat digunakan lagi. Kirim ulang untuk mendapatkan kode baru." : "");
  const submitLabel = mode === "verify"
    ? changingPassword ? "Simpan kata sandi baru" : "Verifikasi & Masuk"
    : mode === "login" && passwordLogin ? "Masuk" : "Kirim Kode OTP ke Email";

  return (
    <AuthShell back={mode === "verify" && challenge && (
      <Link href={startPaths[challenge.mode]} className={authLink}>
        <Icon name="arrow_back" className="mr-1 !text-base" /> Ubah Email
      </Link>
    )}>
      <div className="space-y-4">
        <div className="space-y-1 text-center">
          {mode === "verify" && (
            <span className="mx-auto mb-2 grid size-14 place-items-center rounded-full bg-brand-tint text-brand-dark">
              <Icon name="mark_email_read" className="!text-[1.75rem]" />
            </span>
          )}
          <h1 className="font-heading text-headline font-extrabold">{titles[mode]}</h1>
          {mode === "login" && <p className="text-detail text-muted-foreground">Belanja laptop, gadget, buku, dan jam tangan terkurasi dengan bantuan WiseAI.</p>}
          {mode === "register" && <p className="text-sm text-muted-foreground">Siapkan akun dengan memverifikasi email.</p>}
          {mode === "reset" && <p className="text-sm text-muted-foreground">Gunakan kode email untuk mengatur kata sandi baru.</p>}
          {challenge && (
            <p className="text-sm text-muted-foreground">
              {challenge.mode === "reset" ? "Jika permintaan dapat diproses, kode 6 digit dikirim ke " : "Kode 6 digit ditujukan ke "}
              <strong className="wrap-anywhere text-foreground">{challenge.email}</strong>.
            </p>
          )}
        </div>

        {mode === "login" && googleSignIn && (
          <>
            {googleSignIn}
            <div className="flex items-center gap-3 text-xs text-muted-foreground before:h-[var(--stitch-line)] before:flex-1 before:bg-border after:h-[var(--stitch-line)] after:flex-1 after:bg-border">
              atau masuk dengan email
            </div>
          </>
        )}

        {mode === "verify" && !challenge ? (
          <div className="space-y-2 text-center">
            <p className="text-sm text-muted-foreground">Minta kode terlebih dahulu untuk melanjutkan.</p>
            <Link href="/masuk" className={authLink}>Kembali ke halaman masuk</Link>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-3" aria-busy={pending}>
            {mode === "register" && (
              <label className="block space-y-1 text-xs font-medium">
                <span>Nama</span>
                <input className={authInput} name="name" autoComplete="name" maxLength={100} required />
              </label>
            )}
            {mode === "verify" ? (
              <OtpField code={otpCode} setCode={setOtpCode} />
            ) : (
              <label className="block space-y-1 text-xs font-medium">
                <span>Alamat Email</span>
                <input className={authInput} name="email" type="email" autoComplete="email" maxLength={254} placeholder="nama@email.com" required />
              </label>
            )}
            {(passwordLogin || changingPassword) && (
              <label className="block space-y-1.5 text-sm font-semibold">
                <span>{changingPassword ? "Kata sandi baru" : "Kata sandi"}</span>
                <input className={authInput} name="password" type="password" autoComplete={changingPassword ? "new-password" : "current-password"} minLength={8} maxLength={128} required />
                {changingPassword && <span className="block font-normal text-muted-foreground">Minimal 8 karakter.</span>}
              </label>
            )}
            {(displayedError || notice) && (
              <p role="alert" className={displayedError ? "flex gap-2 text-sm text-destructive" : "text-sm text-foreground"}>
                {displayedError && <Icon name="error" className="shrink-0" />}
                {displayedError || notice}
              </p>
            )}
            <button type="submit" className={authPrimary} disabled={pending || !!verifySeconds || needsNewCode || (mode === "verify" && otpCode.length !== 6)}>
              {pending ? "Memproses…" : verifySeconds ? `Verifikasi lagi dalam ${verifySeconds} detik` : submitLabel}
            </button>
          </form>
        )}

        {mode === "verify" && challenge && (
          <div className="text-center text-sm text-muted-foreground">
            <p>{message || "Kode berlaku selama 5 menit."}</p>
            <p className="mt-1">Jika email belum masuk, periksa folder Spam atau Junk dan pastikan alamat di atas benar.</p>
            <button type="button" className={authLink + " disabled:text-muted-foreground disabled:no-underline"} disabled={!!resendSeconds || pending} onClick={resend}>
              {resendSeconds ? `Kirim ulang dalam ${resendSeconds} detik` : "Kirim ulang kode"}
            </button>
          </div>
        )}

        {mode === "login" && !passwordLogin && (
          <p className="flex items-start gap-2 rounded-md bg-brand-tint p-3 text-xs">
            <Icon name="mail" className="shrink-0 text-brand-dark" />
            Kami akan mengirim kode OTP 6 digit ke alamat email kamu.
          </p>
        )}

        {mode === "login" && (
          <div className="flex flex-wrap justify-center gap-x-4 text-sm">
            <button type="button" className={authLink} disabled={pending} onClick={() => { setError(""); setPasswordLogin(!passwordLogin); }}>
              {passwordLogin ? "Masuk dengan kode OTP" : "Masuk dengan kata sandi"}
            </button>
            <Link href="/lupa-kata-sandi" className={authLink}>Lupa kata sandi?</Link>
            <Link href="/daftar" className={authLink}>Daftar</Link>
          </div>
        )}
        {(mode === "register" || mode === "reset") && (
          <p className="text-center text-sm"><Link href="/masuk" className={authLink}>Kembali ke halaman masuk</Link></p>
        )}
      </div>
    </AuthShell>
  );
}
