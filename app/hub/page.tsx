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
    <div className="min-h-screen bg-gradient-to-br from-zinc-50 via-white to-zinc-50">
      <DashboardHeader title="Scope Guard" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <div className="flex items-center gap-4 mb-2">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-zinc-900 to-zinc-800 flex items-center justify-center shadow-lg">
              <TrendingUp className="w-7 h-7 text-amber-50" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-zinc-900 mb-1">Scope Guard</h1>
              <p className="text-zinc-500">Service Transparency Hub</p>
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
          <div className="mb-6">
            <h2 className="text-2xl font-bold text-zinc-900 mb-1">All Clients</h2>
            <p className="text-sm text-zinc-500">Manage and monitor client service delivery</p>
          </div>
          <HubClientList clients={clients} />
        </div>
      </div>
    </div>
  );
}
