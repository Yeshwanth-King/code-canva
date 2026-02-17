import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import prisma from "@/lib/prisma";

function currentMonth() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const profile = await prisma.profile.findUnique({
    where: { id: user.id },
  });
  if (!profile || profile.role !== "manager") {
    return NextResponse.json({ error: "Manager only" }, { status: 403 });
  }

  const body = await request.json();
  const clientId = typeof body?.clientId === "string" ? body.clientId : null;
  const message = typeof body?.message === "string" ? body.message.trim() || null : null;

  if (!clientId) {
    return NextResponse.json({ error: "Missing clientId" }, { status: 400 });
  }

  const month = currentMonth();
  const usage = await prisma.serviceUsage.findFirst({
    where: { clientId, month },
  });

  if (usage) {
    await prisma.serviceUsage.update({
      where: { id: usage.id },
      data: {
        chargeRequestedAt: new Date(),
        chargeMessage: message,
      },
    });
  } else {
    await prisma.serviceUsage.create({
      data: {
        clientId,
        month,
        postsUsed: 0,
        hoursSpent: 0,
        extraPostsPurchased: 0,
        chargeRequestedAt: new Date(),
        chargeMessage: message,
      },
    });
  }

  return NextResponse.json({ ok: true });
}
