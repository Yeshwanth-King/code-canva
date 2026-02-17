import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const MANAGER_EMAIL = "manager@example.com"; // change to your Google email for manager login

async function main() {
  const now = new Date();
  const month = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;

  // 1. Clients
  const clientOver = await prisma.client.upsert({
    where: { id: "00000000-0000-0000-0000-000000000001" },
    update: {},
    create: {
      id: "00000000-0000-0000-0000-000000000001",
      name: "ABC Corp",
      planType: "Premium",
      monthlyPostLimit: 10,
      monthlyPrice: 15000, // ₹15k
    },
  });

  const clientUnder = await prisma.client.upsert({
    where: { id: "00000000-0000-0000-0000-000000000002" },
    update: {},
    create: {
      id: "00000000-0000-0000-0000-000000000002",
      name: "XYZ Ltd",
      planType: "Basic",
      monthlyPostLimit: 5,
      monthlyPrice: 5000,
    },
  });

  // 2. Service usage – ABC Corp at 120% and negative profit (hours so that profit < 0)
  // 120% of 10 = 12 posts. Profit = 15000 - (hours * 500) < 0 => hours > 30
  await prisma.serviceUsage.upsert({
    where: {
      id: "00000000-0000-0000-0000-000000000011",
    },
    update: {},
    create: {
      id: "00000000-0000-0000-0000-000000000011",
      clientId: clientOver.id,
      month,
      postsUsed: 12,
      hoursSpent: 35,
    },
  });

  await prisma.serviceUsage.upsert({
    where: {
      id: "00000000-0000-0000-0000-000000000012",
    },
    update: {},
    create: {
      id: "00000000-0000-0000-0000-000000000012",
      clientId: clientUnder.id,
      month,
      postsUsed: 3,
      hoursSpent: 4,
    },
  });

  // 3. Manager profile (use your Google email for manager)
  await prisma.profile.upsert({
    where: { email: MANAGER_EMAIL },
    update: { role: "manager" },
    create: {
      email: MANAGER_EMAIL,
      role: "manager",
    },
  });

  // 4. Client profile linked to over-serviced client (for client dashboard demo)
  const clientUserEmail = "client@example.com"; // change to second Google account for client login
  await prisma.profile.upsert({
    where: { email: clientUserEmail },
    update: { clientId: clientOver.id, role: "client" },
    create: {
      email: clientUserEmail,
      role: "client",
      clientId: clientOver.id,
    },
  });

  console.log("Seed done: 1 manager, 2 clients, ABC Corp at 120% usage + negative profit.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
