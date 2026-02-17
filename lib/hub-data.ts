import prisma from "@/lib/prisma";

const HOURLY_RATE = 500;

function currentMonth() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export type HubClient = {
  id: string;
  name: string;
  company: string;
  avatar: string;
  tier: string;
  monthlyFee: number;
  overServicedHours: number;
  postsUsed: number;
  postsLimit: number;
  extraPurchased: number;
  hoursSpent: number;
  unpaidValue: number;
  nextAvailability: string;
};

export async function getHubClients(): Promise<HubClient[]> {
  const month = currentMonth();
  const clients = await prisma.client.findMany();

  const clientIds = clients.map((c) => c.id);
  const usagesThisMonth = await prisma.serviceUsage.findMany({
    where: { clientId: { in: clientIds }, month },
  });
  const allUsages = await prisma.serviceUsage.findMany({
    where: { clientId: { in: clientIds } },
    orderBy: { month: "desc" },
  });

  const usageByClient = new Map<string, { postsUsed: number; extraPostsPurchased: number; hoursSpent: unknown; overServiceSettledAmount: unknown }>();
  for (const u of usagesThisMonth) {
    usageByClient.set(u.clientId, {
      postsUsed: u.postsUsed,
      extraPostsPurchased: u.extraPostsPurchased,
      hoursSpent: u.hoursSpent,
      overServiceSettledAmount: u.overServiceSettledAmount,
    });
  }
  for (const u of allUsages) {
    if (!usageByClient.has(u.clientId)) {
      usageByClient.set(u.clientId, {
        postsUsed: u.postsUsed,
        extraPostsPurchased: u.extraPostsPurchased,
        hoursSpent: u.hoursSpent,
        overServiceSettledAmount: u.overServiceSettledAmount,
      });
    }
  }

  return clients.map((c) => {
    const usage = usageByClient.get(c.id);
    const postsUsed = Number(usage?.postsUsed ?? 0);
    const extraPurchased = Number(usage?.extraPostsPurchased ?? 0);
    const baseLimit = Number(c.monthlyPostLimit) || 0;
    const postsLimit = baseLimit + extraPurchased;
    const hoursSpent = Number(usage?.hoursSpent ?? 0);
    const monthlyPrice = Number(c.monthlyPrice) || 0;
    const cost = hoursSpent * HOURLY_RATE;
    const overServicedHoursRaw = monthlyPrice > 0 && cost > monthlyPrice ? (cost - monthlyPrice) / HOURLY_RATE : 0;
    const overServicedHours = Math.round(overServicedHoursRaw * 10) / 10;
    const settledAmount = Number(usage?.overServiceSettledAmount ?? 0);
    const unpaidValue = Math.max(0, Math.round(overServicedHours * 2000) - settledAmount);
    const initials = c.name.split(/\s+/).map((n) => n[0]).join("").slice(0, 2).toUpperCase() || "C";

    return {
      id: c.id,
      name: c.name,
      company: c.name,
      avatar: initials,
      tier: c.planType,
      monthlyFee: monthlyPrice,
      overServicedHours,
      postsUsed,
      postsLimit,
      extraPurchased,
      hoursSpent,
      unpaidValue,
      nextAvailability: "—",
    };
  });
}

export function getOverServicedHubClients(clients: HubClient[]) {
  return clients
    .filter((c) => c.unpaidValue > 0)
    .sort((a, b) => b.unpaidValue - a.unpaidValue);
}

export function getTotalUnpaidFromHub(clients: HubClient[]) {
  return clients.reduce((sum, c) => sum + c.unpaidValue, 0);
}
