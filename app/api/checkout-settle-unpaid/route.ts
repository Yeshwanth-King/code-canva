import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import prisma from "@/lib/prisma";
import { getStripe } from "@/lib/stripe";

const HOURLY_RATE = 500;

function currentMonth() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export async function POST() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const profile = await prisma.profile.findUnique({
    where: { id: user.id },
    include: { client: true },
  });

  if (!profile?.clientId || !profile.client) {
    return NextResponse.json({ error: "No client linked" }, { status: 400 });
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
  const settledAmount = Number(usage?.overServiceSettledAmount ?? 0);
  const effectiveUnpaid = Math.max(0, unpaidValue - settledAmount);

  if (effectiveUnpaid <= 0) {
    return NextResponse.json({ error: "No unpaid balance to settle" }, { status: 400 });
  }

  const amountPaise = Math.round(effectiveUnpaid * 100);
  const origin = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const successUrl = `${origin}/client-dashboard?settled=1&amount=${effectiveUnpaid}`;
  const cancelUrl = `${origin}/client-dashboard`;

  const session = await getStripe().checkout.sessions.create({
    mode: "payment",
    line_items: [
      {
        price_data: {
          currency: "inr",
          unit_amount: amountPaise,
          product_data: {
            name: "Settle unpaid balance (over-service)",
            description: `Unpaid value for work beyond contract this month: ₹${effectiveUnpaid.toLocaleString("en-IN")}`,
          },
        },
        quantity: 1,
      },
    ],
    success_url: successUrl,
    cancel_url: cancelUrl,
  });

  if (!session.url) {
    return NextResponse.json({ error: "Failed to create session" }, { status: 500 });
  }

  return NextResponse.json({ url: session.url });
}
