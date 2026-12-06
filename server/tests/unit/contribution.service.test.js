// tests/unit/contribution.service.test.js
// OWNER: Member 3

const contributionService = require("../../src/services/contribution.service");
const prisma = require("../../src/config/db");
const { BOOKING_STATUS, CONTRIBUTION_PROPOSAL_STATUS } = require("../../src/config/constants");

jest.mock("../../src/config/db", () => ({
  booking: {
    findUnique: jest.fn(),
    update: jest.fn(),
  },
  contributionProposal: {
    findFirst: jest.fn(),
    findUnique: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
  },
  notification: {
    create: jest.fn(),
  },
  $transaction: jest.fn((promises) => Promise.all(promises)),
}));

describe("contribution.service", () => {
  const bookingId = "booking-uuid-1";
  const passengerId = "passenger-uuid-1";
  const driverId = "driver-uuid-1";
  const proposalId = "proposal-uuid-1";

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("passenger can propose lower contribution", async () => {
    prisma.booking.findUnique.mockResolvedValue({
      id: bookingId,
      passengerId,
      driverId,
      status: BOOKING_STATUS.PENDING,
      agreedContribution: 100,
    });
    prisma.contributionProposal.findFirst.mockResolvedValue(null);
    prisma.contributionProposal.create.mockResolvedValue({
      id: proposalId,
      bookingId,
      proposedBy: passengerId,
      amount: 70,
      status: CONTRIBUTION_PROPOSAL_STATUS.PENDING,
    });

    const proposal = await contributionService.proposeContribution(bookingId, passengerId, 70);

    expect(proposal.amount).toBe(70);
    expect(proposal.status).toBe(CONTRIBUTION_PROPOSAL_STATUS.PENDING);
  });

  test("driver can accept proposal — agreed amount is updated", async () => {
    const mockBooking = {
      id: bookingId,
      passengerId,
      driverId,
      agreedContribution: 100,
    };
    prisma.contributionProposal.findUnique.mockResolvedValue({
      id: proposalId,
      bookingId,
      proposedBy: passengerId,
      amount: 70,
      status: CONTRIBUTION_PROPOSAL_STATUS.PENDING,
      booking: mockBooking,
    });
    prisma.contributionProposal.update.mockReturnValue(
      Promise.resolve({ id: proposalId, status: CONTRIBUTION_PROPOSAL_STATUS.ACCEPTED })
    );
    prisma.booking.update.mockReturnValue(
      Promise.resolve({ ...mockBooking, agreedContribution: 70 })
    );

    const result = await contributionService.respondToProposal(
      bookingId,
      proposalId,
      driverId,
      CONTRIBUTION_PROPOSAL_STATUS.ACCEPTED
    );

    expect(result.proposal.status).toBe(CONTRIBUTION_PROPOSAL_STATUS.ACCEPTED);
    expect(result.booking.agreedContribution).toBe(70);
  });

  test("driver can reject proposal — original amount retained", async () => {
    const mockBooking = {
      id: bookingId,
      passengerId,
      driverId,
      agreedContribution: 100,
    };
    prisma.contributionProposal.findUnique.mockResolvedValue({
      id: proposalId,
      bookingId,
      proposedBy: passengerId,
      amount: 70,
      status: CONTRIBUTION_PROPOSAL_STATUS.PENDING,
      booking: mockBooking,
    });
    prisma.contributionProposal.update.mockResolvedValue({
      id: proposalId,
      status: CONTRIBUTION_PROPOSAL_STATUS.REJECTED,
    });

    const result = await contributionService.respondToProposal(
      bookingId,
      proposalId,
      driverId,
      CONTRIBUTION_PROPOSAL_STATUS.REJECTED
    );

    expect(result.proposal.status).toBe(CONTRIBUTION_PROPOSAL_STATUS.REJECTED);
    expect(result.booking.agreedContribution).toBe(100);
    expect(prisma.booking.update).not.toHaveBeenCalled();
  });

  test("cannot propose while another proposal is PENDING", async () => {
    prisma.booking.findUnique.mockResolvedValue({
      id: bookingId,
      passengerId,
      driverId,
      status: BOOKING_STATUS.PENDING,
    });
    prisma.contributionProposal.findFirst.mockResolvedValue({
      id: proposalId,
      status: CONTRIBUTION_PROPOSAL_STATUS.PENDING,
    });

    await expect(
      contributionService.proposeContribution(bookingId, passengerId, 60)
    ).rejects.toMatchObject({
      statusCode: 409,
    });
  });
});
