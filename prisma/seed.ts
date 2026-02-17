import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";

const pool = new Pool({
  connectionString: process.env.DATABASE_URL!,
  ssl: process.env.DATABASE_URL?.includes("supabase")
    ? { rejectUnauthorized: false }
    : undefined,
});
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

// Fixed IDs so auth can link client user to ABC Corp (id 1)
const ID = {
  ABC_CORP: "00000000-0000-0000-0000-000000000001",
  XYZ_LTD: "00000000-0000-0000-0000-000000000002",
  BLOOMTECH: "00000000-0000-0000-0000-000000000003",
  GREENLEAF: "00000000-0000-0000-0000-000000000004",
  URBANNEST: "00000000-0000-0000-0000-000000000005",
};
const ALL_IDS = Object.values(ID);

async function main() {
  const now = new Date();
  const month = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;

  // ----- 1. Drop ALL data (order matters for FKs) -----
  await prisma.extraRequest.deleteMany({});
  await prisma.serviceUsage.deleteMany({});
  await prisma.profile.updateMany({ data: { clientId: null } });
  await prisma.client.deleteMany({});
  console.log("Dropped all clients, service usage, extra requests; unlinked profiles.");

  // ----- 2. Clients -----
  const clients = [
    { id: ID.ABC_CORP, name: "ABC Corp", planType: "Premium", monthlyPostLimit: 10, monthlyPrice: 15000 },
    { id: ID.XYZ_LTD, name: "XYZ Ltd", planType: "Basic", monthlyPostLimit: 5, monthlyPrice: 5000 },
    { id: ID.BLOOMTECH, name: "BloomTech Solutions", planType: "Premium", monthlyPostLimit: 12, monthlyPrice: 85000 },
    { id: ID.GREENLEAF, name: "GreenLeaf Organics", planType: "Basic", monthlyPostLimit: 4, monthlyPrice: 35000 },
    { id: ID.URBANNEST, name: "UrbanNest Interiors", planType: "Enterprise", monthlyPostLimit: 20, monthlyPrice: 150000 },
  ];
  for (const c of clients) {
    await prisma.client.create({ data: c });
  }

  // ----- 3. Service usage (current month) -----
  // ABC Corp: 12 posts, 35h → 5h over, ₹10k unpaid. NO charge notice seeded — you send it live in the demo so the red block appears.
  // XYZ Ltd, BloomTech, GreenLeaf, UrbanNest: variety for hub/admin view only.
  const usages = [
    {
      clientId: ID.ABC_CORP,
      month,
      postsUsed: 12,
      hoursSpent: 35,
      extraPostsPurchased: 10,
      overServiceSettledAmount: 0,
      chargeRequestedAt: null,
      chargeMessage: null,
    },
    {
      clientId: ID.XYZ_LTD,
      month,
      postsUsed: 3,
      hoursSpent: 4,
      extraPostsPurchased: 0,
      overServiceSettledAmount: 0,
      chargeRequestedAt: null,
      chargeMessage: null,
    },
    {
      clientId: ID.BLOOMTECH,
      month,
      postsUsed: 14,
      hoursSpent: 22,
      extraPostsPurchased: 0,
      overServiceSettledAmount: 0,
      chargeRequestedAt: null,
      chargeMessage: null,
    },
    {
      clientId: ID.GREENLEAF,
      month,
      postsUsed: 2,
      hoursSpent: 5,
      extraPostsPurchased: 0,
      overServiceSettledAmount: 0,
      chargeRequestedAt: null,
      chargeMessage: null,
    },
    {
      clientId: ID.URBANNEST,
      month,
      postsUsed: 18,
      hoursSpent: 38,
      extraPostsPurchased: 5,
      overServiceSettledAmount: 0,
      chargeRequestedAt: null,
      chargeMessage: null,
    },
  ];
  for (const u of usages) {
    await prisma.serviceUsage.create({
      data: {
        clientId: u.clientId,
        month: u.month,
        postsUsed: u.postsUsed,
        hoursSpent: u.hoursSpent,
        extraPostsPurchased: u.extraPostsPurchased,
        overServiceSettledAmount: u.overServiceSettledAmount,
        chargeRequestedAt: u.chargeRequestedAt,
        chargeMessage: u.chargeMessage,
      },
    });
  }

  // ----- 4. Extra requests -----
  const extraRequests = [
    { clientId: ID.ABC_CORP, type: "Extra Work", cost: 1500, status: "paid" as const },
    { clientId: ID.ABC_CORP, type: "Extra Work", cost: 1500, status: "paid" as const },
    { clientId: ID.ABC_CORP, type: "Extra Social Post", cost: 5000, status: "paid" as const },
    { clientId: ID.ABC_CORP, type: "Rush Design (1h)", cost: 3000, status: "paid" as const },
    { clientId: ID.ABC_CORP, type: "Extra Work", cost: 1500, status: "pending" as const },
    { clientId: ID.BLOOMTECH, type: "Additional Reel", cost: 8000, status: "pending" as const },
    { clientId: ID.URBANNEST, type: "Video Edit (30s)", cost: 12000, status: "paid" as const },
  ];
  for (const e of extraRequests) {
    await prisma.extraRequest.create({ data: e });
  }

  console.log("Seed complete (from scratch).");
  console.log("  Clients: 5 (ABC Corp, XYZ Ltd, BloomTech, GreenLeaf, UrbanNest)");
  console.log("  Service usage: current month, varied. ABC Corp has over-service but NO charge notice — send it live in the demo.");
  console.log("  Extra requests: 7");
  console.log("");
  console.log("Log in as:");
  console.log("  Manager: " + (process.env.NEXT_PUBLIC_MANAGER_EMAIL || "NEXT_PUBLIC_MANAGER_EMAIL"));
  console.log("  Client (ABC Corp): " + (process.env.NEXT_PUBLIC_CLIENT_EMAIL || "NEXT_PUBLIC_CLIENT_EMAIL"));
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
