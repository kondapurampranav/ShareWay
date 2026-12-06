// tests/unit/matching.service.test.js
// OWNER: Member 2

const matchingService = require("../../src/services/matching.service");
const prisma = require("../../src/config/db");
const { COMMUTE_STATUS, MEMBERSHIP_STATUS } = require("../../src/config/constants");

jest.mock("../../src/config/db", () => ({
  membership: {
    findMany: jest.fn(),
  },
  commute: {
    findMany: jest.fn(),
  },
  rideRequest: {
    findUnique: jest.fn(),
  },
}));

describe("matching.service", () => {
  const userId = "passenger-uuid-1";

  beforeEach(() => {
    jest.clearAllMocks();
    prisma.membership.findMany.mockResolvedValue([]);
    prisma.commute.findMany.mockResolvedValue([]);
  });

  test("matches commutes with same origin and destination", async () => {
    const mockMatches = [{ id: "commute-1", origin: "Jayanagar", destination: "DSCE" }];
    prisma.commute.findMany.mockResolvedValue(mockMatches);

    const results = await matchingService.findMatchingCommutes({
      origin: "Jayanagar",
      destination: "DSCE",
    });

    expect(prisma.commute.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          origin: { contains: "Jayanagar" },
          destination: { contains: "DSCE" },
        }),
      })
    );
    expect(results).toEqual(mockMatches);
  });

  test("filters out commutes outside time window", async () => {
    const desired = new Date(Date.now() + 24 * 60 * 60 * 1000);
    await matchingService.findMatchingCommutes({
      origin: "Jayanagar",
      destination: "DSCE",
      desiredDeparture: desired.toISOString(),
      windowHours: 2,
    });

    const queryWhere = prisma.commute.findMany.mock.calls[0][0].where;
    expect(queryWhere.departureTime.gte).toBeInstanceOf(Date);
    expect(queryWhere.departureTime.lte).toBeInstanceOf(Date);
    expect(queryWhere.departureTime.lte.getTime() - desired.getTime()).toBe(2 * 60 * 60 * 1000);
  });

  test("filters out commutes with no available seats", async () => {
    await matchingService.findMatchingCommutes({
      origin: "Jayanagar",
      destination: "DSCE",
      minSeats: 2,
    });

    expect(prisma.commute.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          status: COMMUTE_STATUS.SCHEDULED,
          availableSeats: { gte: 2 },
        }),
      })
    );
  });

  test("only returns commutes from same community", async () => {
    prisma.membership.findMany.mockResolvedValue([{ communityId: "comm-dsce" }]);

    await matchingService.findMatchingCommutes({
      userId,
      origin: "Jayanagar",
      destination: "DSCE",
    });

    expect(prisma.commute.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          driver: {
            memberships: {
              some: {
                communityId: { in: ["comm-dsce"] },
                status: MEMBERSHIP_STATUS.APPROVED,
              },
            },
          },
        }),
      })
    );
  });
});
