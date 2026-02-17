import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import prisma from "@/lib/prisma";

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { requestId } = await request.json();
  if (!requestId || typeof requestId !== "string") {
    return NextResponse.json({ error: "Missing requestId" }, { status: 400 });
  }

  const profile = await prisma.profile.findUnique({
    where: { id: user.id },
  });
  if (!profile?.clientId) {
    return NextResponse.json({ error: "Not a client" }, { status: 403 });
  }

  const extraRequest = await prisma.extraRequest.findFirst({
    where: { id: requestId, clientId: profile.clientId },
  });

  if (!extraRequest) {
    return NextResponse.json({ error: "Request not found" }, { status: 404 });
  }

  if (extraRequest.status === "paid") {
    return NextResponse.json({ ok: true });
  }

  const month = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, "0")}`;
  const EXTRA_POSTS_PER_PURCHASE = 5;

  await prisma.extraRequest.update({
    where: { id: requestId },
    data: { status: "paid" },
  });

  const usage = await prisma.serviceUsage.findFirst({
    where: { clientId: profile.clientId, month },
  });
  if (usage) {
    await prisma.serviceUsage.update({
      where: { id: usage.id },
      data: { extraPostsPurchased: { increment: EXTRA_POSTS_PER_PURCHASE } },
    });
  } else {
    await prisma.serviceUsage.create({
      data: {
        clientId: profile.clientId,
        month,
        postsUsed: 0,
        hoursSpent: 0,
        extraPostsPurchased: EXTRA_POSTS_PER_PURCHASE,
      },
    });
  }

  return NextResponse.json({ ok: true });
}
