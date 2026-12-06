// server/src/services/recurringSchedule.service.js
// OWNER: Member 2

const prisma = require("../config/db");
const ApiError = require("../utils/ApiError");
const { COMMUTE_STATUS, BOOKING_STATUS } = require("../config/constants");

const normalizeDays = (daysOfWeek) => {
  const arr = Array.isArray(daysOfWeek) ? daysOfWeek : JSON.parse(daysOfWeek);
  // Convert Sunday 0 -> 7 so 1=Mon..7=Sun matches ISO weekday
  return arr.map((d) => (d === 0 ? 7 : d));
};

const getIsoWeekday = (date) => {
  const day = date.getDay();
  return day === 0 ? 7 : day;
};

const buildUpcomingInstances = (schedule, daysAhead = 7) => {
  const days = normalizeDays(schedule.daysOfWeek);
  const [hours, minutes] = schedule.departureTime.split(":").map(Number);
  const now = new Date();
  const instances = [];

  for (let offset = 0; offset < daysAhead; offset++) {
    const candidate = new Date(now);
    candidate.setDate(now.getDate() + offset);
    candidate.setHours(hours, minutes, 0, 0);

    if (candidate > now && days.includes(getIsoWeekday(candidate))) {
      instances.push({
        driverId: schedule.driverId,
        origin: schedule.origin,
        destination: schedule.destination,
        departureTime: candidate,
        vehicleType: schedule.vehicleType,
        totalSeats: schedule.totalSeats,
        availableSeats: schedule.totalSeats,
        contributionPerSeat: schedule.contributionPerSeat,
        status: COMMUTE_STATUS.SCHEDULED,
        notes: schedule.notes || null,
        recurringScheduleId: schedule.id,
      });
    }
  }

  return instances;
};

const listSchedules = async (driverId) => {
  return prisma.recurringSchedule.findMany({
    where: { driverId },
    orderBy: { createdAt: "desc" },
    include: {
      commutes: {
        where: { departureTime: { gte: new Date() } },
        orderBy: { departureTime: "asc" },
      },
    },
  });
};

const createSchedule = async (driverId, payload) => {
  const daysArray = normalizeDays(payload.daysOfWeek);

  const schedule = await prisma.recurringSchedule.create({
    data: {
      driverId,
      origin: payload.origin,
      destination: payload.destination,
      departureTime: payload.departureTime,
      vehicleType: payload.vehicleType,
      totalSeats: payload.totalSeats,
      contributionPerSeat: payload.contributionPerSeat,
      daysOfWeek: JSON.stringify(daysArray),
      isActive: true,
      notes: payload.notes || null,
    },
  });

  const instances = buildUpcomingInstances(schedule, 7);
  if (instances.length > 0 && typeof prisma.commute?.createMany === "function") {
    await prisma.commute.createMany({ data: instances });
  }

  return prisma.recurringSchedule.findUnique({
    where: { id: schedule.id },
    include: { commutes: { orderBy: { departureTime: "asc" } } },
  });
};

const getScheduleById = async (id, userId) => {
  const schedule = await prisma.recurringSchedule.findUnique({
    where: { id },
    include: {
      commutes: { orderBy: { departureTime: "asc" } },
    },
  });

  if (!schedule) {
    throw ApiError.notFound("Recurring schedule not found");
  }

  if (userId && schedule.driverId !== userId) {
    throw ApiError.forbidden("You are not authorized to view this recurring schedule");
  }

  return schedule;
};

const cancelSchedule = async (id, driverId) => {
  const schedule = await prisma.recurringSchedule.findUnique({
    where: { id },
    include: {
      commutes: {
        where: {
          status: COMMUTE_STATUS.SCHEDULED,
          departureTime: { gt: new Date() },
        },
        select: { id: true },
      },
    },
  });

  if (!schedule) {
    throw ApiError.notFound("Recurring schedule not found");
  }

  if (schedule.driverId !== driverId) {
    throw ApiError.forbidden("You are not authorized to cancel this recurring schedule");
  }

  const futureCommuteIds = (schedule.commutes || []).map((c) => c.id);

  const steps = [
    prisma.recurringSchedule.update({
      where: { id },
      data: { isActive: false },
    }),
  ];

  if (futureCommuteIds.length > 0) {
    steps.push(
      prisma.commute.updateMany({
        where: { id: { in: futureCommuteIds } },
        data: { status: COMMUTE_STATUS.CANCELLED },
      }),
      prisma.booking.updateMany({
        where: {
          commuteId: { in: futureCommuteIds },
          status: { in: [BOOKING_STATUS.PENDING, BOOKING_STATUS.ACCEPTED] },
        },
        data: {
          status: BOOKING_STATUS.CANCELLED,
          cancelledAt: new Date(),
        },
      })
    );
  }

  const [updatedSchedule] = await prisma.$transaction(steps);
  return updatedSchedule;
};

const cancelInstance = async (scheduleId, driverId, dateStr) => {
  const schedule = await prisma.recurringSchedule.findUnique({
    where: { id: scheduleId },
  });

  if (!schedule) {
    throw ApiError.notFound("Recurring schedule not found");
  }

  if (schedule.driverId !== driverId) {
    throw ApiError.forbidden("You are not authorized to modify this recurring schedule");
  }

  const startOfDay = new Date(`${dateStr}T00:00:00.000Z`);
  const endOfDay = new Date(`${dateStr}T23:59:59.999Z`);

  const instance = await prisma.commute.findFirst({
    where: {
      recurringScheduleId: scheduleId,
      departureTime: { gte: startOfDay, lte: endOfDay },
      status: COMMUTE_STATUS.SCHEDULED,
    },
  });

  if (!instance) {
    throw ApiError.notFound(`No scheduled commute instance found for ${dateStr}`);
  }

  const [cancelledCommute] = await prisma.$transaction([
    prisma.commute.update({
      where: { id: instance.id },
      data: { status: COMMUTE_STATUS.CANCELLED },
    }),
    prisma.booking.updateMany({
      where: {
        commuteId: instance.id,
        status: { in: [BOOKING_STATUS.PENDING, BOOKING_STATUS.ACCEPTED] },
      },
      data: {
        status: BOOKING_STATUS.CANCELLED,
        cancelledAt: new Date(),
      },
    }),
  ]);

  return cancelledCommute;
};

module.exports = {
  listSchedules,
  createSchedule,
  getScheduleById,
  cancelSchedule,
  cancelInstance,
};
