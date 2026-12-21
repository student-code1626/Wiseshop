import { Suspense } from "react";
import { connection } from "next/server";
import { AuthForm } from "@/components/auth/auth-form";
import { AuthLoading, authSecondary } from "@/components/auth/auth-shell";
import { googleEnabled } from "@/lib/auth";
import { signInWithGoogle } from "./google-action";

async function Login({ searchParams }: PageProps<"/masuk">) {
  await connection();
  const query = await searchParams;
  const next = typeof query.lanjut === "string" ? query.lanjut : undefined;
  const notice = query.gagal === "google" ? "Tidak dapat masuk dengan Google. Coba lagi."
    : query.status === "sandi" ? "Kata sandi sudah disimpan. Silakan masuk." : undefined;
  return <AuthForm mode="login" next={next} notice={notice} googleSignIn={googleEnabled() ? (
    <form action={signInWithGoogle.bind(null, next ?? null)}>
      <button type="submit" className={authSecondary + " w-full bg-white hover:bg-slate-50"}>
        <svg aria-hidden="true" className="size-[18px] shrink-0" viewBox="0 0 48 48">
          <path fill="#4285F4" d="M43.61 24.46c0-1.36-.12-2.66-.34-3.92H24v7.42h11.02a9.42 9.42 0 0 1-4.09 6.18v5.13h6.62c3.87-3.56 6.06-8.8 6.06-14.81Z" />
          <path fill="#34A853" d="M24 44c5.51 0 10.14-1.83 13.53-4.73l-6.62-5.13c-1.83 1.23-4.17 1.96-6.91 1.96-5.33 0-9.85-3.6-11.47-8.43H5.7v5.3A20 20 0 0 0 24 44Z" />
          <path fill="#FBBC05" d="M12.53 27.67a12.02 12.02 0 0 1 0-7.34v-5.3H5.7a20 20 0 0 0 0 17.94l6.83-5.3Z" />
          <path fill="#EA4335" d="M24 11.9c3 0 5.69 1.03 7.81 3.05l5.85-5.85C34.13 5.83 29.5 4 24 4A20 20 0 0 0 5.7 15.03l6.83 5.3C14.15 15.5 18.67 11.9 24 11.9Z" />
        </svg>
        Masuk dengan Google
      </button>
    </form>
  ) : undefined} />;
}

export default function LoginPage(props: PageProps<"/masuk">) {
  return <Suspense fallback={<AuthLoading />}><Login {...props} /></Suspense>;
}
