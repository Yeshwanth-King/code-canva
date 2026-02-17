"use client";

import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Props = {
  title: string;
};

export function DashboardHeader({ title }: Props) {
  const router = useRouter();

  async function signOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <header className="border-b border-zinc-200 bg-white px-6 py-4">
      <div className="mx-auto flex max-w-4xl items-center justify-between">
        <h1 className="text-lg font-semibold text-zinc-900">{title}</h1>
        <button
          type="button"
          onClick={signOut}
          className="text-sm text-zinc-600 hover:text-zinc-900"
        >
          Sign out
        </button>
      </div>
    </header>
  );
}
