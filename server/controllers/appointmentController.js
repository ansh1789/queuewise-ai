const asyncHandler = require('../utils/asyncHandler');
const appointmentService = require('../services/appointmentService');

const createAppointment = asyncHandler(async (req, res) => {
  const result = await appointmentService.bookAppointment(req.user, req.body);
  res.status(201).json({
    success: true,
    message: `Appointment booked! Your queue token is ${result.appointment.token?.tokenNumber}.`,
    data: result,
  });
});

const getMyAppointments = asyncHandler(async (req, res) => {
  const appointments = await appointmentService.getMyAppointments(req.user._id, {
    status: req.query.status,
    upcomingOnly: req.query.upcoming === 'true',
  });
  res.status(200).json({
    success: true,
    data: { appointments },
  });
});

const getAppointmentById = asyncHandler(async (req, res) => {
  const result = await appointmentService.getAppointmentById(req.params.id, req.user);
  res.status(200).json({
    success: true,
    data: result,
  });
});

const cancelAppointment = asyncHandler(async (req, res) => {
  const appointment = await appointmentService.cancelAppointment(req.params.id, req.user);
  res.status(200).json({
    success: true,
    message: 'Appointment cancelled successfully.',
    data: { appointment },
  });
});

const rescheduleAppointment = asyncHandler(async (req, res) => {
  const result = await appointmentService.rescheduleAppointment(req.params.id, req.user, req.body);
  res.status(200).json({
    success: true,
    message: 'Appointment rescheduled successfully.',
    data: result,
  });
});

const listAppointments = asyncHandler(async (req, res) => {
  const appointments = await appointmentService.listAllAppointments(req.query, req.user);
  res.status(200).json({
    success: true,
    data: { appointments },
  });
});

module.exports = {
  createAppointment,
  getMyAppointments,
  getAppointmentById,
  cancelAppointment,
  rescheduleAppointment,
  listAppointments,
};
