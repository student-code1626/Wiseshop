"use client";

import { ArrowLeft, CircleAlert, CircleUserRound, Mail, MailCheck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore, type FormEvent } from "react";
import { afterSignIn } from "@/lib/access-paths";
import { authClient } from "@/lib/auth-client";
import { authInput, authLink, authPrimary, authSecondary, AuthShell } from "./auth-shell";

type StartMode = "login" | "register" | "reset";
type Mode = StartMode | "verify";
type Challenge = { email: string; name?: string; mode: StartMode; destination: string; resendAt: number };

const storageKey = "wiseshop.auth.otp";
const subscribe = () => () => {};
const readChallenge = () => sessionStorage.getItem(storageKey);
const startPaths = { login: "/masuk", register: "/daftar", reset: "/lupa-kata-sandi" };
const titles = { login: "Masuk ke WiseShop", register: "Daftar WiseShop", reset: "Lupa kata sandi", verify: "Masukkan kode OTP" };

function requestCode(email: string, mode: StartMode) {
  if (mode === "reset") return authClient.emailOtp.requestPasswordReset({ email });
  return authClient.emailOtp.sendVerificationOtp({ email, type: "sign-in" });
}

function errorMessage(status: number, fallback: string) {
  return status === 429 ? "Terlalu banyak percobaan. Coba lagi sebentar." : fallback;
}

export function AuthForm({ mode, next, google, notice }: {
  mode: Mode;
  next?: string;
  google?: boolean;
  notice?: string;
}) {
  const router = useRouter();
  const stored = useSyncExternalStore(subscribe, readChallenge, () => null);
  const challenge: Challenge | null = mode === "verify" && stored ? JSON.parse(stored) : null;
  const [passwordLogin, setPasswordLogin] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [resentAt, setResentAt] = useState(0);
  const [now, setNow] = useState(0);
  const destination = afterSignIn(next ?? null);
  const resendAt = resentAt || challenge?.resendAt || 0;
  const seconds = Math.min(60, Math.max(0, Math.ceil((resendAt - now) / 1000)));

  useEffect(() => {
    if (!seconds) return;
    const timer = window.setTimeout(() => setNow(Date.now()), now ? 1000 : 0);
    return () => window.clearTimeout(timer);
  }, [now, seconds]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const fields = new FormData(event.currentTarget);
    const email = String(fields.get("email") ?? "").trim().toLowerCase();
    const name = String(fields.get("name") ?? "").trim();
    const password = String(fields.get("password") ?? "");
    const otp = String(fields.get("otp") ?? "").trim();
    setError("");
    setPending(true);

    try {
      if (mode === "verify") {
        if (!challenge) return;
        const { error } = challenge.mode === "reset"
          ? await authClient.emailOtp.resetPassword({ email: challenge.email, otp, password })
          : await authClient.signIn.emailOtp({ email: challenge.email, otp, name: challenge.name });

        if (error) {
          setError(errorMessage(error.status, error.code === "NAME_REQUIRED"
            ? "Untuk membuat akun, isi nama di halaman daftar."
            : "Kode tidak valid atau sudah kedaluwarsa. Periksa kode atau minta kode baru."));
          return;
        }

        sessionStorage.removeItem(storageKey);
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
        const challenge: Challenge = { email, name: name || undefined, mode, destination, resendAt: Date.now() + 60_000 };
        sessionStorage.setItem(storageKey, JSON.stringify(challenge));
        router.push("/verifikasi-otp");
      }
    } catch {
      setError("Ada gangguan. Coba lagi.");
    } finally {
      setPending(false);
    }
  }

  async function resend() {
    if (!challenge || pending || seconds) return;
    setError("");
    setMessage("");
    setPending(true);
    try {
      const { error } = await requestCode(challenge.email, challenge.mode);
      if (error) {
        setError(errorMessage(error.status, "Kode belum bisa dikirim. Coba lagi."));
        return;
      }
      const sent = Date.now();
      setNow(sent);
      setResentAt(sent + 60_000);
      sessionStorage.setItem(storageKey, JSON.stringify({ ...challenge, resendAt: sent + 60_000 }));
      setMessage("Jika permintaan dapat diproses, kode baru akan dikirim.");
    } catch {
      setError("Ada gangguan. Coba lagi.");
    } finally {
      setPending(false);
    }
  }

  async function signInWithGoogle() {
    if (!google || pending) return;
    setError("");
    setPending(true);
    try {
      const { error } = await authClient.signIn.social({
        provider: "google",
        callbackURL: destination,
        errorCallbackURL: "/masuk?gagal=google",
      });
      if (error) {
        setError(errorMessage(error.status, "Tidak dapat masuk dengan Google. Coba lagi."));
        setPending(false);
      }
    } catch {
      setError("Tidak dapat masuk dengan Google. Coba lagi.");
      setPending(false);
    }
  }

  const changingPassword = challenge?.mode === "reset";
  const submitLabel = mode === "verify"
    ? changingPassword ? "Simpan kata sandi baru" : "Verifikasi dan masuk"
    : mode === "login" && passwordLogin ? "Masuk" : "Kirim kode OTP ke email";

  return (
    <AuthShell back={mode === "verify" && challenge && (
      <Link href={startPaths[challenge.mode]} className={authLink}>
        <ArrowLeft className="mr-2" aria-hidden="true" size={16} /> Ubah email
      </Link>
    )}>
      <div className="space-y-6">
        <div className="space-y-2 text-center">
          {mode === "verify" && (
            <span className="mx-auto mb-3 grid size-14 place-items-center rounded-full bg-brand-tint text-brand-dark">
              <MailCheck aria-hidden="true" size={28} />
            </span>
          )}
          <h1 className="font-heading text-2xl font-extrabold tracking-tight">{titles[mode]}</h1>
          {mode === "register" && <p className="text-sm text-muted-foreground">Siapkan akun dengan memverifikasi email.</p>}
          {mode === "reset" && <p className="text-sm text-muted-foreground">Gunakan kode email untuk mengatur kata sandi baru.</p>}
          {challenge && (
            <p className="text-sm text-muted-foreground">
              Jika permintaan dapat diproses, kode 6 digit dikirim ke{" "}
              <strong className="break-all text-foreground">{challenge.email}</strong>.
            </p>
          )}
        </div>

        {mode === "login" && (
          <>
            <button type="button" className={authSecondary + " w-full"} onClick={signInWithGoogle} disabled={!google || pending}>
              <CircleUserRound aria-hidden="true" size={20} />
              {google ? "Lanjutkan dengan Google" : "Google belum tersedia"}
            </button>
            <div className="flex items-center gap-3 text-sm text-muted-foreground before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">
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
          <form onSubmit={submit} className="space-y-4" aria-busy={pending}>
            {mode === "register" && (
              <label className="block space-y-1.5 text-sm font-semibold">
                <span>Nama</span>
                <input className={authInput} name="name" autoComplete="name" maxLength={100} required />
              </label>
            )}
            {mode === "verify" ? (
              <label className="block space-y-1.5 text-sm font-semibold">
                <span>Kode OTP</span>
                <input className={authInput + " text-center font-heading tracking-[0.65em] tabular-nums"} name="otp" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required />
              </label>
            ) : (
              <label className="block space-y-1.5 text-sm font-semibold">
                <span>Alamat email</span>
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
            {(error || notice) && (
              <p role="alert" className={error ? "flex gap-2 text-sm text-destructive" : "text-sm text-foreground"}>
                {error && <CircleAlert aria-hidden="true" size={18} className="shrink-0" />}
                {error || notice}
              </p>
            )}
            <button type="submit" className={authPrimary} disabled={pending}>{pending ? "Memproses…" : submitLabel}</button>
          </form>
        )}

        {mode === "verify" && challenge && (
          <div className="text-center text-sm text-muted-foreground">
            <p>{message || "Kode berlaku selama 5 menit."}</p>
            <button type="button" className={authLink + " disabled:text-muted-foreground disabled:no-underline"} disabled={!!seconds || pending} onClick={resend}>
              {seconds ? `Kirim ulang dalam ${seconds} detik` : "Kirim ulang kode"}
            </button>
          </div>
        )}

        {mode === "login" && !passwordLogin && (
          <p className="flex items-start gap-2 rounded-md bg-brand-tint p-3 text-sm">
            <Mail aria-hidden="true" size={18} className="shrink-0 text-brand-dark" />
            Gunakan kode 6 digit dari email untuk masuk.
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
