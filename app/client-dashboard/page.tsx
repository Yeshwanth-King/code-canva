import { Suspense } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import prisma from "@/lib/prisma";
import { DashboardHeader } from "@/components/dashboard-header";
import { ClientDashboardClient } from "./client-dashboard-client";

function currentMonth() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export default async function ClientDashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const profile = await prisma.profile.findUnique({
    where: { id: user.id },
    include: {
      client: {
        include: {
          extraRequests: { orderBy: { createdAt: "desc" }, take: 10 },
        },
      },
    },
  });

  if (!profile || profile.role !== "client") {
    redirect("/");
  }

  // Client with no linked client: show message instead of redirecting to / (avoids redirect loop)
  if (!profile.client) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-zinc-50 via-white to-zinc-50">
        <DashboardHeader title="Client Dashboard" />
        <main className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-8">
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-6 text-center">
            <p className="font-medium text-amber-900">No client assigned</p>
            <p className="mt-1 text-sm text-amber-800">
              Your account is not linked to a client yet. Please contact your manager or use Sign out above to try again.
            </p>
          </div>
        </main>
      </div>
    );
  }

  const clientId = profile.clientId!;
  const month = currentMonth();
  const usage = await prisma.serviceUsage.findFirst({
    where: { clientId, month },
  });

  const client = profile.client;
  const postsUsed = usage?.postsUsed ?? 0;
  const hoursSpent = Number(usage?.hoursSpent ?? 0);
  const monthlyPrice = Number(client.monthlyPrice);
  const baseLimit = client.monthlyPostLimit;
  const extraPurchased = usage?.extraPostsPurchased ?? 0;
  const effectiveLimit = baseLimit + extraPurchased;
  const overLimit = Math.max(0, postsUsed - effectiveLimit);

  const HOURLY_RATE = 500;
  const cost = hoursSpent * HOURLY_RATE;
  const overServicedHours =
    monthlyPrice > 0 && cost > monthlyPrice
      ? Math.round(((cost - monthlyPrice) / HOURLY_RATE) * 10) / 10
      : 0;
  const unpaidValue = Math.round(overServicedHours * 2000);
  const settledAmount = Number(usage?.overServiceSettledAmount ?? 0);
  const effectiveUnpaid = Math.max(0, unpaidValue - settledAmount);
  const chargeRequestedAt = usage?.chargeRequestedAt ?? null;
  const chargeMessage = usage?.chargeMessage ?? null;
  const breakEvenHours = monthlyPrice > 0 ? monthlyPrice / HOURLY_RATE : 0;

  const extraRequests = client.extraRequests.map((r) => ({
    id: r.id,
    type: r.type,
    cost: Number(r.cost),
    status: r.status,
  }));

  const extraRequestAmount = Number(process.env.STRIPE_EXTRA_REQUEST_AMOUNT ?? 1500);

  const contentTypes = [
    "Instagram Reel",
    "LinkedIn Post",
    "Campaign Banner",
    "Story Set",
    "Email Graphic",
  ];
  const activityLength = Math.min(Math.max(postsUsed + 2, 1), baseLimit + 4);
  const statuses = ["Delivered", "Scheduled", "In Review", "Pending Approval"] as const;
  const activityItems = Array.from({ length: activityLength }, (_, i) => {
    const label = contentTypes[i % contentTypes.length];
    let status: (typeof statuses)[number];
    if (i >= activityLength - 3) {
      status = statuses[i - (activityLength - 3)];
    } else {
      status = "Delivered";
    }
    return { label, status };
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-zinc-50 via-white to-zinc-50">
      <DashboardHeader title="Client Dashboard" />
      <main className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-8">
        <Suspense fallback={<div className="text-zinc-500">Loading…</div>}>
          <ClientDashboardClient
            postsUsed={postsUsed}
            monthlyPostLimit={effectiveLimit}
            baseLimit={baseLimit}
            extraPurchased={extraPurchased}
            overLimit={overLimit}
            planType={client.planType}
            clientName={client.name}
            extraRequests={extraRequests}
            extraRequestAmount={extraRequestAmount}
            activityItems={activityItems}
            overServicedHours={overServicedHours}
            unpaidValue={unpaidValue}
            settledAmount={settledAmount}
            effectiveUnpaid={effectiveUnpaid}
            chargeRequested={!!chargeRequestedAt}
            chargeMessage={chargeMessage}
            hoursSpent={hoursSpent}
            breakEvenHours={breakEvenHours}
          />
        </Suspense>
      </main>
    </div>
  );
}
