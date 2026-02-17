import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import prisma from "@/lib/prisma";
import { DashboardHeader } from "@/components/dashboard-header";
import { UsageMeterHub } from "@/components/hub/UsageMeterHub";
import { HubSendChargeNotice } from "@/components/hub/HubSendChargeNotice";
import { ArrowLeft } from "lucide-react";

function currentMonth() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export default async function HubClientDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const profile = await prisma.profile.findUnique({
    where: { id: user.id },
  });

  if (!profile || profile.role !== "manager") redirect("/");

  const client = await prisma.client.findUnique({
    where: { id },
    include: {
      serviceUsages: {
        where: { month: currentMonth() },
        take: 1,
      },
      extraRequests: { orderBy: { createdAt: "desc" }, take: 10 },
    },
  });

  if (!client) notFound();

  const usage = client.serviceUsages[0];
  const postsUsed = usage?.postsUsed ?? 0;
  const extraPurchased = usage?.extraPostsPurchased ?? 0;
  const baseLimit = client.monthlyPostLimit;
  const effectiveLimit = baseLimit + extraPurchased;
  const hoursSpent = Number(usage?.hoursSpent ?? 0);
  const monthlyPrice = Number(client.monthlyPrice);
  const overServicedHours = monthlyPrice < hoursSpent * 500 ? (hoursSpent * 500 - monthlyPrice) / 500 : 0;
  const settledAmount = Number(usage?.overServiceSettledAmount ?? 0);
  const unpaidValue = Math.max(0, Math.round(overServicedHours * 2000) - settledAmount);
  const chargeRequestedAt = !!usage?.chargeRequestedAt;
  const chargeMessage = usage?.chargeMessage ?? null;
  const initials = client.name.split(/\s+/).map((n) => n[0]).join("").slice(0, 2).toUpperCase() || "C";

  const tierColors: Record<string, string> = {
    Basic: "bg-zinc-200 text-zinc-800",
    Premium: "bg-amber-100 text-amber-900",
    Enterprise: "bg-zinc-900 text-amber-50",
  };
  const tierClass = tierColors[client.planType] ?? "bg-zinc-200 text-zinc-800";

  return (
    <div className="min-h-screen bg-zinc-50">
      <DashboardHeader title="Scope Guard" />
      <div className="max-w-4xl mx-auto px-4 py-8">
        <Link
          href="/hub"
          className="inline-flex items-center gap-2 text-zinc-500 hover:text-zinc-900 mb-6"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Dashboard
        </Link>

        <div className="flex items-center gap-4 mb-8">
          <div className="w-14 h-14 rounded-xl bg-zinc-900 flex items-center justify-center text-amber-50 font-bold text-lg">
            {initials}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold text-zinc-900">{client.name}</h1>
              <span className={`rounded-md px-2 py-0.5 text-xs font-medium ${tierClass}`}>
                {client.planType}
              </span>
            </div>
            <p className="text-zinc-500">
              ₹{monthlyPrice.toLocaleString("en-IN")}/mo
            </p>
          </div>
        </div>

        {overServicedHours > 0 && unpaidValue > 0 && (
          <div className="mb-4 p-4 rounded-lg bg-red-50 border border-red-200">
            <p className="text-sm text-zinc-900">
              <strong className="text-red-600">{overServicedHours.toFixed(1)} hours</strong> of
              work beyond contract. Unpaid value:{" "}
              <strong className="text-red-600">₹{unpaidValue.toLocaleString("en-IN")}</strong>
            </p>
            <p className="mt-1 text-xs text-zinc-500">
              This is based on hours of work delivered (vs. contract value), not post usage — so a client can have post credits left and still show unpaid if hours exceeded.
            </p>
          </div>
        )}

        {overServicedHours > 0 && unpaidValue === 0 && (
          <div className="mb-4 p-4 rounded-lg bg-emerald-50 border border-emerald-200">
            <p className="text-sm text-zinc-900">
              <strong className="text-emerald-700">{overServicedHours.toFixed(1)} hours</strong> of
              work beyond contract — <strong className="text-emerald-700">all settled</strong>.
            </p>
            <p className="mt-1 text-xs text-zinc-500">
              Based on hours delivered (vs. contract value). This client has paid the balance.
            </p>
          </div>
        )}

        {overServicedHours > 0 && unpaidValue > 0 && (
          <HubSendChargeNotice
            clientId={client.id}
            clientName={client.name}
            unpaidValue={unpaidValue}
            chargeRequestedAt={chargeRequestedAt}
            chargeMessage={chargeMessage}
          />
        )}

        <section className="mb-8">
          <h2 className="text-lg font-semibold text-zinc-900 mb-4">
            Service Usage This Month
          </h2>
          <div className="glass-card rounded-lg p-5 space-y-4">
            <UsageMeterHub
              name="Posts"
              used={postsUsed}
              limit={effectiveLimit}
              unit="posts"
            />
          </div>
        </section>

        {client.extraRequests.length > 0 && (
          <section>
            <h2 className="text-lg font-semibold text-zinc-900 mb-4">Extra Requests</h2>
            <div className="space-y-2">
              {client.extraRequests.map((r) => (
                <div
                  key={r.id}
                  className="glass-card rounded-lg p-4 flex items-center justify-between"
                >
                  <div>
                    <p className="font-medium text-zinc-900">{r.type}</p>
                    <p className="text-sm text-zinc-500">
                      ₹{Number(r.cost).toLocaleString("en-IN")} ·{" "}
                      {r.status}
                    </p>
                  </div>
                  <span
                    className={`rounded-md px-2 py-0.5 text-xs font-medium ${
                      r.status === "paid"
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {r.status}
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
