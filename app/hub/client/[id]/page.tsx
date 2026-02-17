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
    <div className="min-h-screen bg-gradient-to-br from-zinc-50 via-white to-zinc-50">
      <DashboardHeader title="Scope Guard" />
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Link
          href="/hub"
          className="inline-flex items-center gap-2 text-zinc-600 hover:text-zinc-900 mb-8 font-medium transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Dashboard
        </Link>

        <div className="flex items-center gap-5 mb-8 p-6 rounded-xl bg-white border border-zinc-200 shadow-sm">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-zinc-900 to-zinc-800 flex items-center justify-center text-amber-50 font-bold text-xl shadow-lg">
            {initials}
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-2">
              <h1 className="text-3xl font-bold text-zinc-900">{client.name}</h1>
              <span className={`rounded-lg px-3 py-1 text-xs font-semibold ${tierClass}`}>
                {client.planType}
              </span>
            </div>
            <p className="text-zinc-600 font-medium">
              ₹{monthlyPrice.toLocaleString("en-IN")}/mo
            </p>
          </div>
        </div>

        {overServicedHours > 0 && unpaidValue > 0 && (
          <div className="mb-6 p-5 rounded-xl bg-gradient-to-br from-red-50 to-orange-50 border-2 border-red-200 shadow-sm">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-full bg-red-100 flex items-center justify-center shrink-0 mt-0.5">
                <svg className="w-5 h-5 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
              </div>
              <div>
                <p className="text-base font-semibold text-zinc-900 mb-1">
                  <span className="text-red-600">{overServicedHours.toFixed(1)} hours</span> of
                  work beyond contract. Unpaid value:{" "}
                  <span className="text-red-600 font-bold">₹{unpaidValue.toLocaleString("en-IN")}</span>
                </p>
                <p className="text-xs text-zinc-600 leading-relaxed">
                  This is based on hours of work delivered (vs. contract value), not post usage — so a client can have post credits left and still show unpaid if hours exceeded.
                </p>
              </div>
            </div>
          </div>
        )}

        {overServicedHours > 0 && unpaidValue === 0 && (
          <div className="mb-6 p-5 rounded-xl bg-gradient-to-br from-emerald-50 to-green-50 border-2 border-emerald-200 shadow-sm">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center shrink-0 mt-0.5">
                <svg className="w-5 h-5 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div>
                <p className="text-base font-semibold text-zinc-900">
                  <span className="text-emerald-700">{overServicedHours.toFixed(1)} hours</span> of
                  work beyond contract — <span className="text-emerald-700 font-bold">all settled</span>.
                </p>
                <p className="text-xs text-zinc-600 mt-1 leading-relaxed">
                  Based on hours delivered (vs. contract value). This client has paid the balance.
                </p>
              </div>
            </div>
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
          <div className="mb-6">
            <h2 className="text-2xl font-bold text-zinc-900 mb-1">
              Service Usage This Month
            </h2>
            <p className="text-sm text-zinc-500">Current month's service consumption</p>
          </div>
          <div className="modern-card p-6">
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
            <div className="mb-6">
              <h2 className="text-2xl font-bold text-zinc-900 mb-1">Extra Requests</h2>
              <p className="text-sm text-zinc-500">Additional work requests and payments</p>
            </div>
            <div className="space-y-3">
              {client.extraRequests.map((r) => (
                <div
                  key={r.id}
                  className="modern-card p-4 flex items-center justify-between"
                >
                  <div>
                    <p className="font-semibold text-zinc-900">{r.type}</p>
                    <p className="text-sm text-zinc-500 mt-0.5">
                      ₹{Number(r.cost).toLocaleString("en-IN")} ·{" "}
                      {r.status}
                    </p>
                  </div>
                  <span
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold border ${
                      r.status === "paid"
                        ? "bg-emerald-100 text-emerald-800 border-emerald-200"
                        : "bg-amber-100 text-amber-800 border-amber-200"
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
