import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import prisma from "@/lib/prisma";
import { DashboardHeader } from "@/components/dashboard-header";
import { ManagerDashboardClient } from "./manager-dashboard-client";
import { profit, revenueLeakagePercent, usagePercent } from "@/lib/analytics";

function currentMonth() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export default async function ManagerDashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const profile = await prisma.profile.findUnique({
    where: { id: user.id },
  });

  if (!profile || profile.role !== "manager") {
    redirect("/");
  }

  const month = currentMonth();

  const clients = await prisma.client.findMany({
    include: {
      serviceUsages: {
        where: { month },
        take: 1,
      },
    },
  });

  const rows = clients.map((c) => {
    const usage = c.serviceUsages[0];
    const postsUsed = usage?.postsUsed ?? 0;
    const extraPurchased = usage?.extraPostsPurchased ?? 0;
    const hoursSpent = Number(usage?.hoursSpent ?? 0);
    const monthlyPrice = Number(c.monthlyPrice);
    const baseLimit = c.monthlyPostLimit;
    const effectiveLimit = baseLimit + extraPurchased;
    const usagePct = usagePercent(postsUsed, effectiveLimit);
    const profitValue = profit(monthlyPrice, hoursSpent);
    const leakagePct = revenueLeakagePercent(monthlyPrice, hoursSpent);
    return {
      id: c.id,
      name: c.name,
      planType: c.planType,
      postsUsed,
      monthlyPostLimit: effectiveLimit,
      usagePct,
      monthlyPrice,
      hoursSpent,
      profit: profitValue,
      leakagePct,
      overLimit: postsUsed > effectiveLimit,
      chargeRequestedAt: usage?.chargeRequestedAt ?? null,
      chargeMessage: usage?.chargeMessage ?? null,
    };
  });

  const over100 = rows.filter((r) => r.usagePct > 100).length;
  const over80Under100 = rows.filter((r) => r.usagePct > 80 && r.usagePct <= 100).length;

  const totalRevenue = rows.reduce((s, r) => s + r.monthlyPrice, 0);
  const totalUnpaid = rows.reduce(
    (s, r) => s + (r.monthlyPrice * r.leakagePct) / 100,
    0
  );
  const revenueLeakagePercentAggregate =
    totalRevenue > 0 ? (totalUnpaid / totalRevenue) * 100 : 0;

  return (
    <div className="min-h-screen bg-zinc-50">
      <DashboardHeader title="Manager Dashboard" />
      <main className="mx-auto max-w-4xl px-6 py-8">
        <p className="mb-4 text-sm text-zinc-500">
          <a href="/hub" className="text-zinc-900 underline hover:no-underline">
            Scope Guard Hub
          </a>{" "}
          — client cards, red flags, search.
        </p>
        <ManagerDashboardClient
          rows={rows}
          over100Count={over100}
          over80Count={over80Under100}
          revenueLeakagePercent={revenueLeakagePercentAggregate}
          totalUnpaidRupees={Math.round(totalUnpaid)}
        />
      </main>
    </div>
  );
}
