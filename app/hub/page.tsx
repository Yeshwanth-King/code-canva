import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import prisma from "@/lib/prisma";
import { getHubClients, getOverServicedHubClients, getTotalUnpaidFromHub } from "@/lib/hub-data";
import { DashboardHeader } from "@/components/dashboard-header";
import { StatCard } from "@/components/hub/StatCard";
import { RedFlagPanel } from "@/components/hub/RedFlagPanel";
import { ClientCard } from "@/components/hub/ClientCard";
import { HubClientList } from "./hub-client-list";
import { TrendingUp } from "lucide-react";

export default async function HubPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const profile = await prisma.profile.findUnique({
    where: { id: user.id },
  });

  if (!profile || profile.role !== "manager") redirect("/");

  const clients = await getHubClients();
  const overServiced = getOverServicedHubClients(clients);
  const totalUnpaid = Number(getTotalUnpaidFromHub(clients)) || 0;

  return (
    <div className="min-h-screen bg-zinc-50">
      <DashboardHeader title="Scope Guard" />
      <div className="max-w-6xl mx-auto px-4 py-8">
        <p className="mb-4 text-sm text-zinc-500">
          <a href="/manager-dashboard" className="text-zinc-900 underline hover:no-underline">
            Manager Dashboard
          </a>{" "}
          — table, chart, alerts.
        </p>
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-1">
            <div className="w-10 h-10 rounded-xl bg-zinc-900 flex items-center justify-center">
              <TrendingUp className="w-5 h-5 text-amber-50" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-zinc-900">Scope Guard</h1>
              <p className="text-sm text-zinc-500">Service Transparency Hub</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <StatCard
            icon="users"
            label="Total Clients"
            value={String(clients.length)}
            sub="Across all tiers"
            index={0}
          />
          <StatCard
            icon="alertTriangle"
            label="Over-Serviced"
            value={String(overServiced.length)}
            sub="Need attention"
            variant={overServiced.length > 0 ? "danger" : "default"}
            index={1}
          />
          <StatCard
            icon="indianRupee"
            label="Unpaid Value"
            value={`₹${totalUnpaid.toLocaleString("en-IN")}`}
            sub="This month"
            variant={totalUnpaid > 0 ? "danger" : "default"}
            index={2}
          />
          <StatCard
            icon="trendingUp"
            label="Posts (used/limit)"
            value={`${clients.reduce((s, c) => s + (Number(c.postsUsed) || 0), 0)} / ${clients.reduce((s, c) => s + (Number(c.postsLimit) || 0), 0)}`}
            sub="All clients"
            index={3}
          />
        </div>

        {overServiced.length > 0 && (
          <div className="mb-8">
            <RedFlagPanel clients={overServiced} totalUnpaid={totalUnpaid} />
          </div>
        )}

        <div className="mb-6">
          <h2 className="text-lg font-semibold text-zinc-900 mb-4">All Clients</h2>
          <HubClientList clients={clients} />
        </div>
      </div>
    </div>
  );
}
