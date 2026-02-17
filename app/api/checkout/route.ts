import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import prisma from "@/lib/prisma";
import { getStripe } from "@/lib/stripe";

const EXTRA_REQUEST_PRICE_ID = process.env.STRIPE_EXTRA_REQUEST_PRICE_ID;
const EXTRA_REQUEST_AMOUNT = Number(process.env.STRIPE_EXTRA_REQUEST_AMOUNT ?? 1500);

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

  const extraRequest = await prisma.extraRequest.create({
    data: {
      clientId: profile.clientId,
      type: "extra_work",
      cost: EXTRA_REQUEST_AMOUNT,
      status: "pending",
    },
  });

  const origin = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const successUrl = `${origin}/client-dashboard?paid=true&requestId=${extraRequest.id}`;
  const cancelUrl = `${origin}/client-dashboard`;

  const session = await getStripe().checkout.sessions.create({
    mode: "payment",
    line_items: [
      EXTRA_REQUEST_PRICE_ID
        ? { price: EXTRA_REQUEST_PRICE_ID, quantity: 1 }
        : {
            price_data: {
              currency: "inr",
              unit_amount: EXTRA_REQUEST_AMOUNT * 100,
              product_data: { name: "Extra Work" },
            },
            quantity: 1,
          },
    ],
    success_url: successUrl,
    cancel_url: cancelUrl,
    client_reference_id: extraRequest.id,
  });

  if (!session.url) {
    return NextResponse.json({ error: "Failed to create session" }, { status: 500 });
  }

  return NextResponse.json({ url: session.url });
}
