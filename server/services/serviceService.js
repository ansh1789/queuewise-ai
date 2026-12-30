const { Service } = require('../models/Service');
const { User } = require('../models/User');
const { Appointment } = require('../models/Appointment');
const ApiError = require('../utils/ApiError');
const {
  generateServiceSlots,
  getTodayDateString,
  isValidDateString,
  isPastDate,
  isSlotInPast,
  timeToMinutes,
  formatTimeLabel,
} = require('../utils/dateUtils');

const listServices = async ({ search = '', category = '', includeInactive = false, assignedTo = null } = {}) => {
  const filter = {};
  if (!includeInactive) filter.isActive = true;
  if (category && category !== 'All') filter.category = category;
  if (assignedTo) filter.assignedStaff = assignedTo;
  if (search && search.trim()) {
    const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ name: regex }, { description: regex }, { category: regex }];
  }

  return Service.find(filter)
    .populate('assignedStaff', 'name email phone isActive')
    .sort({ name: 1 })
    .lean();
};

const getServiceById = async (id) => {
  const service = await Service.findById(id)
    .populate('assignedStaff', 'name email phone isActive')
    .lean();
  if (!service) throw new ApiError(404, 'Service not found.');
  return service;
};

const validateOperatingHours = (openingTime, closingTime, slotDuration) => {
  const openMins = timeToMinutes(openingTime);
  const closeMins = timeToMinutes(closingTime);
  if (closeMins <= openMins) {
    throw new ApiError(400, 'Closing time must be later than opening time.');
  }
  if (closeMins - openMins < slotDuration) {
    throw new ApiError(400, 'Operating hours must fit at least one appointment slot.');
  }
};

const validateStaffIds = async (staffIds) => {
  if (!Array.isArray(staffIds) || staffIds.length === 0) return [];
  const validStaff = await User.find({
    _id: { $in: staffIds },
    role: 'STAFF',
  }).select('_id');
  return validStaff.map((s) => s._id);
};

const createService = async (payload) => {
  validateOperatingHours(payload.openingTime, payload.closingTime, payload.slotDuration);
  const assignedStaff = await validateStaffIds(payload.assignedStaff);
  const service = await Service.create({ ...payload, assignedStaff });
  return Service.findById(service._id).populate('assignedStaff', 'name email phone isActive');
};

const updateService = async (id, payload) => {
  const existing = await Service.findById(id);
  if (!existing) throw new ApiError(404, 'Service not found.');

  const openingTime = payload.openingTime ?? existing.openingTime;
  const closingTime = payload.closingTime ?? existing.closingTime;
  const slotDuration = payload.slotDuration ?? existing.slotDuration;
  validateOperatingHours(openingTime, closingTime, slotDuration);

  const updates = { ...payload };
  if (payload.assignedStaff !== undefined) {
    updates.assignedStaff = await validateStaffIds(payload.assignedStaff);
  }

  return Service.findByIdAndUpdate(id, { $set: updates }, { returnDocument: 'after', runValidators: true })
    .populate('assignedStaff', 'name email phone isActive');
};

const deleteService = async (id) => {
  const service = await Service.findById(id);
  if (!service) throw new ApiError(404, 'Service not found.');

  // Soft-deactivate so historical appointments, tokens, and analytics remain intact.
  service.isActive = false;
  await service.save();
  return service;
};

/**
 * Returns real-time slot availability for a given service and date based on MongoDB bookings.
 */
const getAvailableSlots = async (serviceId, dateStr = getTodayDateString()) => {
  if (!isValidDateString(dateStr)) {
    throw new ApiError(400, 'Date must be in YYYY-MM-DD format.');
  }
  const service = await Service.findById(serviceId).lean();
  if (!service) throw new ApiError(404, 'Service not found.');
  if (!service.isActive) {
    return { serviceId, date: dateStr, dailyCapacity: service.dailyCapacity, dailyBooked: 0, slots: [], isServiceActive: false };
  }

  const allSlots = generateServiceSlots(service.openingTime, service.closingTime, service.slotDuration);
  const slotCapacity = service.slotCapacity || 1;

  if (isPastDate(dateStr)) {
    return {
      serviceId,
      date: dateStr,
      dailyCapacity: service.dailyCapacity,
      dailyBooked: 0,
      isServiceActive: true,
      slots: allSlots.map((time) => ({
        time,
        label: formatTimeLabel(time),
        booked: 0,
        capacity: slotCapacity,
        remaining: 0,
        available: false,
        reason: 'PAST',
      })),
    };
  }

  const activeBookings = await Appointment.aggregate([
    {
      $match: {
        service: service._id,
        appointmentDate: dateStr,
        status: { $in: ['CONFIRMED', 'IN_PROGRESS', 'COMPLETED'] },
      },
    },
    {
      $group: {
        _id: '$appointmentTime',
        count: { $sum: 1 },
      },
    },
  ]);

  const bookedBySlot = new Map(activeBookings.map((b) => [b._id, b.count]));
  const dailyBooked = activeBookings.reduce((sum, b) => sum + b.count, 0);
  const dailyFull = dailyBooked >= service.dailyCapacity;

  const slots = allSlots.map((time) => {
    const booked = bookedBySlot.get(time) || 0;
    const past = isSlotInPast(dateStr, time);
    const full = booked >= slotCapacity || dailyFull;
    return {
      time,
      label: formatTimeLabel(time),
      booked,
      capacity: slotCapacity,
      remaining: Math.max(0, slotCapacity - booked),
      available: !past && !full,
      reason: past ? 'PAST' : dailyFull ? 'DAILY_FULL' : booked >= slotCapacity ? 'BOOKED' : null,
    };
  });

  return {
    serviceId,
    serviceName: service.name,
    date: dateStr,
    dailyCapacity: service.dailyCapacity,
    dailyBooked,
    dailyRemaining: Math.max(0, service.dailyCapacity - dailyBooked),
    averageServiceDuration: service.averageServiceDuration,
    isServiceActive: true,
    slots,
  };
};

module.exports = {
  listServices,
  getServiceById,
  createService,
  updateService,
  deleteService,
  getAvailableSlots,
};
