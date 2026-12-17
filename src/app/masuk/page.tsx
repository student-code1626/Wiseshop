import { Suspense } from "react";
import { AuthForm } from "@/components/auth/auth-form";
import { AuthLoading } from "@/components/auth/auth-shell";
import { googleEnabled } from "@/lib/auth";

async function Login({ searchParams }: PageProps<"/masuk">) {
  const query = await searchParams;
  const notice = query.gagal === "google" ? "Tidak dapat masuk dengan Google. Coba lagi."
    : query.status === "sandi" ? "Kata sandi sudah disimpan. Silakan masuk." : undefined;
  return <AuthForm mode="login" next={typeof query.lanjut === "string" ? query.lanjut : undefined}
    google={googleEnabled()} notice={notice} />;
}

export default function LoginPage(props: PageProps<"/masuk">) {
  return <Suspense fallback={<AuthLoading />}><Login {...props} /></Suspense>;
}
