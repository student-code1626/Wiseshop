"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { afterSignIn } from "@/lib/access-paths";
import { getAuth, googleEnabled } from "@/lib/auth";

export async function signInWithGoogle(next: string | null) {
  if (!googleEnabled()) redirect("/masuk?gagal=google");

  let url: string | undefined;
  try {
    const result = await getAuth().api.signInSocial({
      headers: await headers(),
      body: {
        provider: "google",
        callbackURL: afterSignIn(next),
        errorCallbackURL: "/masuk?gagal=google",
        disableRedirect: true,
      },
    });
    url = result.url;
  } catch {
    redirect("/masuk?gagal=google");
  }
  redirect(url ?? "/masuk?gagal=google");
}
