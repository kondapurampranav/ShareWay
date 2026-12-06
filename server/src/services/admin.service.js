// server/src/services/admin.service.js
// OWNER: Member 4

const prisma = require("../config/db");
const ApiError = require("../utils/ApiError");
const { COMMUTE_STATUS, BOOKING_STATUS, REPORT_STATUS } = require("../config/constants");

const getPlatformStats = async () => {
  const [
    totalUsers,
    activeUsers,
    totalCommunities,
    totalCommutes,
    scheduledCommutes,
    totalBookings,
    completedBookings,
    openReports,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { isActive: true } }),
    prisma.community.count(),
    prisma.commute.count(),
    prisma.commute.count({ where: { status: COMMUTE_STATUS.SCHEDULED } }),
    prisma.booking.count(),
    prisma.booking.count({ where: { status: BOOKING_STATUS.COMPLETED } }),
    prisma.report.count({ where: { status: REPORT_STATUS.OPEN } }),
  ]);

  return {
    totalUsers,
    activeUsers,
    totalCommunities,
    totalCommutes,
    scheduledCommutes,
    totalBookings,
    completedBookings,
    openReports,
  };
};

const listMembers = async (filters = {}) => {
  const where = {};

  if (filters.role) {
    where.role = filters.role;
  }

  if (filters.isActive !== undefined) {
    where.isActive = filters.isActive === "true" || filters.isActive === true;
  }

  if (filters.search && filters.search.trim()) {
    const q = filters.search.trim();
    where.OR = [{ name: { contains: q } }, { email: { contains: q } }];
  }

  return prisma.user.findMany({
    where,
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      role: true,
      isActive: true,
      avatarUrl: true,
      createdAt: true,
      memberships: {
        include: {
          community: { select: { id: true, name: true } },
        },
      },
    },
  });
};

const updateMember = async (memberId, adminId, updateData) => {
  const member = await prisma.user.findUnique({
    where: { id: memberId },
  });

  if (!member) {
    throw ApiError.notFound("Member not found");
  }

  if (memberId === adminId && updateData.isActive === false) {
    throw ApiError.badRequest("Admins cannot deactivate their own account");
  }

  const data = {};
  if (updateData.isActive !== undefined) data.isActive = updateData.isActive;
  if (updateData.role !== undefined) data.role = updateData.role;

  return prisma.user.update({
    where: { id: memberId },
    data,
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      role: true,
      isActive: true,
      avatarUrl: true,
      createdAt: true,
      updatedAt: true,
    },
  });
};

const listReports = async (filters = {}) => {
  const where = {};
  if (filters.status) {
    where.status = filters.status;
  }

  return prisma.report.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: {
      reporter: { select: { id: true, name: true, email: true } },
      reported: { select: { id: true, name: true, email: true, isActive: true } },
    },
  });
};

const updateReport = async (reportId, { status, adminNotes }) => {
  const report = await prisma.report.findUnique({
    where: { id: reportId },
  });

  if (!report) {
    throw ApiError.notFound("Report not found");
  }

  const data = {};
  if (status !== undefined) {
    data.status = status;
    if ([REPORT_STATUS.RESOLVED, REPORT_STATUS.DISMISSED].includes(status)) {
      data.resolvedAt = new Date();
    }
  }
  if (adminNotes !== undefined) {
    data.adminNotes = adminNotes;
  }

  return prisma.report.update({
    where: { id: reportId },
    data,
    include: {
      reporter: { select: { id: true, name: true, email: true } },
      reported: { select: { id: true, name: true, email: true, isActive: true } },
    },
  });
};

const listCommutes = async (filters = {}) => {
  const where = {};
  if (filters.status) {
    where.status = filters.status;
  }

  return prisma.commute.findMany({
    where,
    orderBy: { departureTime: "desc" },
    include: {
      driver: { select: { id: true, name: true, email: true } },
      _count: { select: { bookings: true } },
    },
  });
};

module.exports = {
  getPlatformStats,
  listMembers,
  updateMember,
  listReports,
  updateReport,
  listCommutes,
};
