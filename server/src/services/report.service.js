// server/src/services/report.service.js
// OWNER: Member 4

const prisma = require("../config/db");
const ApiError = require("../utils/ApiError");
const { REPORT_STATUS } = require("../config/constants");

const submitReport = async (reporterId, { reportedId, reason, description }) => {
  if (reporterId === reportedId) {
    throw ApiError.badRequest("You cannot report yourself");
  }

  const reportedUser = await prisma.user.findUnique({
    where: { id: reportedId },
    select: { id: true },
  });

  if (!reportedUser) {
    throw ApiError.notFound("Reported user not found");
  }

  return prisma.report.create({
    data: {
      reporterId,
      reportedId,
      reason: reason.trim(),
      description: description || null,
      status: REPORT_STATUS.OPEN,
    },
    include: {
      reported: {
        select: { id: true, name: true, email: true },
      },
    },
  });
};

const getMyReports = async (reporterId) => {
  return prisma.report.findMany({
    where: { reporterId },
    orderBy: { createdAt: "desc" },
    include: {
      reported: {
        select: { id: true, name: true, email: true, avatarUrl: true },
      },
    },
  });
};

module.exports = {
  submitReport,
  getMyReports,
};
