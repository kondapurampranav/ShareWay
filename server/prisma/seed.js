// server/prisma/seed.js
// Seed file for development data across all 12 models.
// Run with: node prisma/seed.js  OR  npx prisma db seed

const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcrypt");

const prisma = new PrismaClient();

const DEV_DRIVER_ID = "11111111-1111-4111-8111-111111111111";
const DEV_PASSENGER_ID = "22222222-2222-4222-8222-222222222222";
const DEV_OTHER_DRIVER_ID = "33333333-3333-4333-8333-333333333333";
const DEV_ADMIN_ID = "44444444-4444-4444-8444-444444444444";

async function main() {
  console.log("🌱 Seeding database (full schema)...");

  // ── Community ──────────────────────────────────────────────────────────────
  const community = await prisma.community.upsert({
    where: { name: "DSCE College" },
    update: {},
    create: {
      name: "DSCE College",
      description: "Dayananda Sagar College of Engineering",
      domain: "@dsce.edu.in",
    },
  });

  // ── Users ──────────────────────────────────────────────────────────────────
  const passwordHash = await bcrypt.hash("password123", 12);

  const driver = await prisma.user.upsert({
    where: { email: "rahul@dsce.edu.in" },
    update: {},
    create: {
      id: DEV_DRIVER_ID,
      name: "Rahul Kumar",
      email: "rahul@dsce.edu.in",
      passwordHash,
      phone: "9876543210",
      role: "MEMBER",
    },
  });

  const passenger = await prisma.user.upsert({
    where: { email: "priya@dsce.edu.in" },
    update: {},
    create: {
      id: DEV_PASSENGER_ID,
      name: "Priya Sharma",
      email: "priya@dsce.edu.in",
      passwordHash,
      phone: "9876543211",
      role: "MEMBER",
    },
  });

  const otherDriver = await prisma.user.upsert({
    where: { email: "arjun@dsce.edu.in" },
    update: {},
    create: {
      id: DEV_OTHER_DRIVER_ID,
      name: "Arjun Verma",
      email: "arjun@dsce.edu.in",
      passwordHash,
      phone: "9876543212",
      role: "MEMBER",
    },
  });

  const admin = await prisma.user.upsert({
    where: { email: "admin@dsce.edu.in" },
    update: {},
    create: {
      id: DEV_ADMIN_ID,
      name: "Admin User",
      email: "admin@dsce.edu.in",
      passwordHash,
      phone: "9876543299",
      role: "COMMUNITY_ADMIN",
    },
  });

  // ── Memberships ────────────────────────────────────────────────────────────
  for (const userId of [driver.id, passenger.id, otherDriver.id, admin.id]) {
    await prisma.membership.upsert({
      where: { userId_communityId: { userId, communityId: community.id } },
      update: {},
      create: {
        userId,
        communityId: community.id,
        status: "APPROVED",
        joinedAt: new Date(),
      },
    });
  }

  // ── Sample Commute ─────────────────────────────────────────────────────────
  const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);
  const existingCommutes = await prisma.commute.count({
    where: { driverId: driver.id },
  });

  if (existingCommutes === 0) {
    await prisma.commute.create({
      data: {
        driverId: driver.id,
        origin: "Kumaraswamy Layout",
        destination: "DSCE Campus",
        departureTime: tomorrow,
        vehicleType: "CAR",
        totalSeats: 3,
        availableSeats: 3,
        contributionPerSeat: 50,
        status: "SCHEDULED",
        notes: "Daily morning commute from KS Layout",
      },
    });
  }

  // ── Sample Ride Request ────────────────────────────────────────────────────
  const existingRequests = await prisma.rideRequest.count({
    where: { passengerId: passenger.id },
  });

  if (existingRequests === 0) {
    await prisma.rideRequest.create({
      data: {
        passengerId: passenger.id,
        origin: "Banashankari",
        destination: "DSCE Campus",
        desiredDeparture: new Date(Date.now() + 26 * 60 * 60 * 1000),
        maxContribution: 60,
        vehiclePreference: "CAR",
        status: "OPEN",
        notes: "Morning ride to campus",
      },
    });
  }

  console.log("✅ Seeding complete.");
  console.log(`   Community: ${community.name} (${community.id})`);
  console.log("   Users:     rahul@dsce.edu.in, priya@dsce.edu.in, arjun@dsce.edu.in, admin@dsce.edu.in");
  console.log("   Password:  password123");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
