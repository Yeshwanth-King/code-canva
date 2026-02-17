import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import prisma from "@/lib/prisma";

const HOURLY_RATE = 500;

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

  const body = await request.json();
  const amount = typeof body?.amount === "number" ? body.amount : Number(body?.amount);
  if (!Number.isFinite(amount) || amount <= 0) {
    return NextResponse.json({ error: "Invalid amount" }, { status: 400 });
  }

  const profile = await prisma.profile.findUnique({
    where: { id: user.id },
    include: { client: true },
  });
  if (!profile?.clientId || !profile.client) {
    return NextResponse.json({ error: "Not a client" }, { status: 403 });
  }

  const month = currentMonth();
  const usage = await prisma.serviceUsage.findFirst({
    where: { clientId: profile.clientId, month },
  });

  const hoursSpent = Number(usage?.hoursSpent ?? 0);
  const monthlyPrice = Number(profile.client.monthlyPrice);
  const cost = hoursSpent * HOURLY_RATE;
  const overServicedHours =
    monthlyPrice > 0 && cost > monthlyPrice ? (cost - monthlyPrice) / HOURLY_RATE : 0;
  const unpaidValue = Math.round(overServicedHours * 2000);
  const settledSoFar = Number(usage?.overServiceSettledAmount ?? 0);
  const effectiveUnpaid = Math.max(0, unpaidValue - settledSoFar);

  if (amount > effectiveUnpaid) {
    return NextResponse.json({ error: "Amount exceeds unpaid balance" }, { status: 400 });
  }

  if (usage) {
    await prisma.serviceUsage.update({
      where: { id: usage.id },
      data: {
        overServiceSettledAmount: { increment: amount },
      },
    });
  } else {
    await prisma.serviceUsage.create({
      data: {
        clientId: profile.clientId,
        month,
        postsUsed: 0,
        hoursSpent: 0,
        extraPostsPurchased: 0,
        overServiceSettledAmount: amount,
      },
    });
  }

  return NextResponse.json({ ok: true });
}
