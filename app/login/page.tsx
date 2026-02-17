"use client";

import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  async function signInWithGoogle() {
    const supabase = createClient();
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    });
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-zinc-100 p-8">
      <h1 className="text-2xl font-semibold text-zinc-900">
        Transparency Dashboard
      </h1>
      <p className="text-zinc-600">Sign in to continue</p>
      <button
        type="button"
        onClick={signInWithGoogle}
        className="rounded-lg bg-zinc-900 px-6 py-3 text-white hover:bg-zinc-800"
      >
        Sign in with Google
      </button>
    </div>
  );
}
