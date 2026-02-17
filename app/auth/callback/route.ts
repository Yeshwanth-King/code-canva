import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import prisma from "@/lib/prisma";
import { MANAGER_EMAIL, CLIENT_EMAIL, OVER_SERVICED_CLIENT_ID } from "@/lib/auth-constants";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/";

  if (code) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) {
      return NextResponse.redirect(`${origin}/login?error=auth`);
    }
    const user = data.user;
    if (!user?.email) {
      return NextResponse.redirect(`${origin}/login?error=no_email`);
    }

    const role = user.email === MANAGER_EMAIL ? "manager" : "client";
    const clientId = user.email === CLIENT_EMAIL ? OVER_SERVICED_CLIENT_ID : null;

    await prisma.profile.upsert({
      where: { id: user.id },
      update: { email: user.email, role, clientId },
      create: {
        id: user.id,
        email: user.email,
        role,
        clientId,
      },
    });

    const redirect =
      role === "manager" ? "/manager-dashboard" : "/client-dashboard";
    return NextResponse.redirect(`${origin}${redirect}`);
  }

  return NextResponse.redirect(`${origin}${next}`);
}
