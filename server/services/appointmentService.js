const { Appointment } = require('../models/Appointment');
const { QueueToken } = require('../models/QueueToken');
const { Service } = require('../models/Service');
const ApiError = require('../utils/ApiError');
const {
  isValidDateString,
  isValidTimeString,
  isPastDate,
  isSlotInPast,
  generateServiceSlots,
  formatTimeLabel,
} = require('../utils/dateUtils');
const { generateNextToken, recalculatePositions, broadcastQueueState } = require('./queueService');
const { calculateQueueEstimate } = require('./waitTimeService');
const { createNotification } = require('./notificationService');

const validateSlotSelection = async (service, appointmentDate, appointmentTime, excludeAppointmentId = null) => {
  if (!service.isActive) {
    throw new ApiError(400, 'This service is currently inactive and cannot accept bookings.');
  }
  if (!isValidDateString(appointmentDate)) {
    throw new ApiError(400, 'Invalid appointment date format. Use YYYY-MM-DD.');
  }
  if (!isValidTimeString(appointmentTime)) {
    throw new ApiError(400, 'Invalid appointment time format. Use HH:mm.');
  }
  if (isPastDate(appointmentDate)) {
    throw new ApiError(400, 'Cannot book an appointment on a past date.');
  }
  if (isSlotInPast(appointmentDate, appointmentTime)) {
    throw new ApiError(400, 'Selected time slot has already passed. Please choose a future slot.');
  }

  const validSlots = generateServiceSlots(service.openingTime, service.closingTime, service.slotDuration);
  if (!validSlots.includes(appointmentTime)) {
    throw new ApiError(
      400,
      `Selected time slot is outside operating hours (${service.openingTime} - ${service.closingTime}) or does not match slot intervals.`
    );
  }

  const baseFilter = {
    service: service._id,
    appointmentDate,
    status: { $in: ['CONFIRMED', 'IN_PROGRESS', 'COMPLETED'] },
  };
  if (excludeAppointmentId) {
    baseFilter._id = { $ne: excludeAppointmentId };
  }

  const [dailyCount, slotCount] = await Promise.all([
    Appointment.countDocuments(baseFilter),
    Appointment.countDocuments({ ...baseFilter, appointmentTime }),
  ]);

  if (dailyCount >= service.dailyCapacity) {
    throw new ApiError(409, 'Daily appointment capacity for this service has been reached on the selected date.');
  }
  if (slotCount >= (service.slotCapacity || 1)) {
    throw new ApiError(409, 'The selected time slot is already booked. Please choose another available slot.');
  }
};

const bookAppointment = async (customer, { serviceId, appointmentDate, appointmentTime, notes = '' }) => {
  const service = await Service.findById(serviceId);
  if (!service) throw new ApiError(404, 'Service not found.');

  await validateSlotSelection(service, appointmentDate, appointmentTime);

  const existingDuplicate = await Appointment.findOne({
    customer: customer._id,
    service: service._id,
    appointmentDate,
    appointmentTime,
    status: { $in: ['CONFIRMED', 'IN_PROGRESS'] },
  });
  if (existingDuplicate) {
    throw new ApiError(409, 'You already have an active appointment for this service at the selected time.');
  }

  // Create appointment first (protected by partial unique index for duplicate race conditions).
  const appointment = await Appointment.create({
    customer: customer._id,
    service: service._id,
    appointmentDate,
    appointmentTime,
    notes: notes.trim(),
    status: 'CONFIRMED',
  });

  // Atomically generate a unique sequential token (QW-001, QW-002, ...).
  let token;
  try {
    const { sequenceNumber, tokenNumber } = await generateNextToken(service._id, appointmentDate);
    token = await QueueToken.create({
      tokenNumber,
      sequenceNumber,
      service: service._id,
      customer: customer._id,
      appointment: appointment._id,
      queueDate: appointmentDate,
      status: 'WAITING',
      position: 0,
    });
  } catch (err) {
    // Roll back orphan appointment if token creation fails.
    await Appointment.findByIdAndDelete(appointment._id);
    throw err;
  }

  appointment.token = token._id;
  await appointment.save();

  await recalculatePositions(service._id, appointmentDate);
  const refreshedToken = await QueueToken.findById(token._id).lean();
  const estimate = await calculateQueueEstimate({
    service,
    queueDate: appointmentDate,
    targetToken: refreshedToken,
  });

  await createNotification({
    recipient: customer._id,
    title: `Booking Confirmed (${token.tokenNumber})`,
    message: `Your appointment for ${service.name} on ${appointmentDate} at ${formatTimeLabel(appointmentTime)} is confirmed. Token: ${token.tokenNumber}.`,
    type: 'BOOKING_CONFIRMED',
    metadata: {
      appointmentId: appointment._id,
      tokenId: token._id,
      tokenNumber: token.tokenNumber,
      serviceId: service._id,
    },
  });

  // Broadcast live queue update (and notify assigned staff if any).
  await broadcastQueueState(service._id, appointmentDate);

  const populated = await Appointment.findById(appointment._id)
    .populate('service', 'name category counterLabel averageServiceDuration openingTime closingTime')
    .populate('token', 'tokenNumber sequenceNumber status position queueDate')
    .populate('customer', 'name email phone')
    .lean();

  return { appointment: populated, estimate };
};

const getMyAppointments = async (customerId, { status = '', upcomingOnly = false } = {}) => {
  const filter = { customer: customerId };
  if (status && status !== 'ALL') filter.status = status;

  const appointments = await Appointment.find(filter)
    .populate('service', 'name category counterLabel averageServiceDuration openingTime closingTime')
    .populate('token', 'tokenNumber sequenceNumber status position queueDate calledAt completedAt')
    .sort({ appointmentDate: -1, appointmentTime: -1 })
    .lean();

  let filtered = appointments;
  if (upcomingOnly) {
    filtered = appointments.filter((a) => ['CONFIRMED', 'IN_PROGRESS'].includes(a.status));
  }

  const enriched = await Promise.all(
    filtered.map(async (appt) => {
      if (!appt.token || !['WAITING', 'SERVING'].includes(appt.token.status)) {
        return { ...appt, estimate: null };
      }
      const estimate = await calculateQueueEstimate({
        service: appt.service._id,
        queueDate: appt.token.queueDate,
        targetToken: appt.token,
      });
      return { ...appt, estimate };
    })
  );

  return enriched;
};

const getAppointmentById = async (appointmentId, user) => {
  const appointment = await Appointment.findById(appointmentId)
    .populate('service', 'name category counterLabel averageServiceDuration openingTime closingTime assignedStaff')
    .populate('token', 'tokenNumber sequenceNumber status position queueDate calledAt completedAt actualDurationMinutes')
    .populate('customer', 'name email phone')
    .lean();

  if (!appointment) throw new ApiError(404, 'Appointment not found.');

  const isOwner = appointment.customer._id.toString() === user._id.toString();
  const isAdmin = user.role === 'ADMIN';
  const isAssignedStaff =
    user.role === 'STAFF' &&
    appointment.service.assignedStaff.some((id) => id.toString() === user._id.toString());

  if (!isOwner && !isAdmin && !isAssignedStaff) {
    throw new ApiError(403, 'You do not have permission to view this appointment.');
  }

  let estimate = null;
  if (appointment.token && ['WAITING', 'SERVING'].includes(appointment.token.status)) {
    estimate = await calculateQueueEstimate({
      service: appointment.service._id,
      queueDate: appointment.token.queueDate,
      targetToken: appointment.token,
    });
  }

  return { appointment, estimate };
};

const cancelAppointment = async (appointmentId, user) => {
  const appointment = await Appointment.findById(appointmentId).populate('service');
  if (!appointment) throw new ApiError(404, 'Appointment not found.');

  const isOwner = appointment.customer.toString() === user._id.toString();
  const isAdmin = user.role === 'ADMIN';
  if (!isOwner && !isAdmin) {
    throw new ApiError(403, 'You do not have permission to cancel this appointment.');
  }

  if (!['CONFIRMED'].includes(appointment.status)) {
    throw new ApiError(
      400,
      `Cannot cancel an appointment with status ${appointment.status}. Only confirmed waiting appointments can be cancelled.`
    );
  }

  appointment.status = 'CANCELLED';
  await appointment.save();

  let tokenNumber = null;
  if (appointment.token) {
    const token = await QueueToken.findByIdAndUpdate(
      appointment.token,
      { $set: { status: 'CANCELLED', position: 0 } },
      { returnDocument: 'after' }
    );
    if (token) {
      tokenNumber = token.tokenNumber;
      await recalculatePositions(appointment.service._id, token.queueDate);
      await broadcastQueueState(appointment.service._id, token.queueDate);
    }
  }

  await createNotification({
    recipient: appointment.customer,
    title: `Appointment Cancelled${tokenNumber ? ` (${tokenNumber})` : ''}`,
    message: `Your appointment for ${appointment.service.name} on ${appointment.appointmentDate} at ${formatTimeLabel(appointment.appointmentTime)} has been cancelled.`,
    type: 'APPOINTMENT_CANCELLED',
    metadata: { appointmentId: appointment._id, serviceId: appointment.service._id },
  });

  return Appointment.findById(appointment._id)
    .populate('service', 'name category counterLabel')
    .populate('token', 'tokenNumber status queueDate');
};

const rescheduleAppointment = async (appointmentId, user, { appointmentDate, appointmentTime }) => {
  const appointment = await Appointment.findById(appointmentId).populate('service');
  if (!appointment) throw new ApiError(404, 'Appointment not found.');

  const isOwner = appointment.customer.toString() === user._id.toString();
  const isAdmin = user.role === 'ADMIN';
  if (!isOwner && !isAdmin) {
    throw new ApiError(403, 'You do not have permission to reschedule this appointment.');
  }

  if (appointment.status !== 'CONFIRMED') {
    throw new ApiError(400, `Only confirmed appointments can be rescheduled. Current status: ${appointment.status}.`);
  }

  await validateSlotSelection(appointment.service, appointmentDate, appointmentTime, appointment._id);

  const oldDate = appointment.appointmentDate;
  const oldTime = appointment.appointmentTime;
  const dateChanged = oldDate !== appointmentDate;

  appointment.appointmentDate = appointmentDate;
  appointment.appointmentTime = appointmentTime;
  await appointment.save();

  let updatedToken = null;
  if (appointment.token) {
    if (dateChanged) {
      // Moving to a different queue date requires a fresh collision-free token for that date.
      const { sequenceNumber, tokenNumber } = await generateNextToken(appointment.service._id, appointmentDate);
      updatedToken = await QueueToken.findByIdAndUpdate(
        appointment.token,
        {
          $set: {
            tokenNumber,
            sequenceNumber,
            queueDate: appointmentDate,
            status: 'WAITING',
            position: 0,
          },
        },
        { returnDocument: 'after' }
      );
      await recalculatePositions(appointment.service._id, oldDate);
      await recalculatePositions(appointment.service._id, appointmentDate);
      await broadcastQueueState(appointment.service._id, oldDate);
      await broadcastQueueState(appointment.service._id, appointmentDate);
    } else {
      updatedToken = await QueueToken.findById(appointment.token);
      await broadcastQueueState(appointment.service._id, appointmentDate);
    }
  }

  await createNotification({
    recipient: appointment.customer,
    title: `Appointment Rescheduled${updatedToken ? ` (${updatedToken.tokenNumber})` : ''}`,
    message: `Your ${appointment.service.name} appointment moved from ${oldDate} ${formatTimeLabel(oldTime)} to ${appointmentDate} at ${formatTimeLabel(appointmentTime)}.`,
    type: 'APPOINTMENT_RESCHEDULED',
    metadata: {
      appointmentId: appointment._id,
      tokenId: updatedToken?._id,
      tokenNumber: updatedToken?.tokenNumber,
    },
  });

  const populated = await Appointment.findById(appointment._id)
    .populate('service', 'name category counterLabel averageServiceDuration')
    .populate('token', 'tokenNumber sequenceNumber status position queueDate')
    .lean();

  const estimate = populated.token
    ? await calculateQueueEstimate({
        service: populated.service._id,
        queueDate: populated.token.queueDate,
        targetToken: populated.token,
      })
    : null;

  return { appointment: populated, estimate };
};

const listAllAppointments = async ({ serviceId, date, status, search = '', limit = 100 } = {}, user) => {
  const filter = {};
  if (serviceId) filter.service = serviceId;
  if (date && isValidDateString(date)) filter.appointmentDate = date;
  if (status && status !== 'ALL') filter.status = status;

  // Staff can only view appointments for services assigned to them.
  if (user.role === 'STAFF') {
    const assignedServices = await Service.find({ assignedStaff: user._id }).select('_id');
    const allowedIds = assignedServices.map((s) => s._id);
    if (serviceId) {
      if (!allowedIds.some((id) => id.toString() === serviceId.toString())) {
        throw new ApiError(403, 'You are not assigned to this service.');
      }
    } else {
      filter.service = { $in: allowedIds };
    }
  }

  let appointments = await Appointment.find(filter)
    .populate('customer', 'name email phone')
    .populate('service', 'name category counterLabel averageServiceDuration')
    .populate('token', 'tokenNumber sequenceNumber status position queueDate calledAt completedAt')
    .sort({ appointmentDate: -1, appointmentTime: 1 })
    .limit(Math.min(Number(limit) || 100, 300))
    .lean();

  if (search && search.trim()) {
    const q = search.trim().toLowerCase();
    appointments = appointments.filter(
      (a) =>
        a.customer?.name?.toLowerCase().includes(q) ||
        a.customer?.email?.toLowerCase().includes(q) ||
        a.token?.tokenNumber?.toLowerCase().includes(q) ||
        a.service?.name?.toLowerCase().includes(q)
    );
  }

  return appointments;
};

module.exports = {
  bookAppointment,
  getMyAppointments,
  getAppointmentById,
  cancelAppointment,
  rescheduleAppointment,
  listAllAppointments,
};
