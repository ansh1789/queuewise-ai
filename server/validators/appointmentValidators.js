const { body, param } = require('express-validator');

const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)$/;

const createAppointmentValidator = [
  body('serviceId').isMongoId().withMessage('Valid serviceId is required.'),
  body('appointmentDate').matches(dateRegex).withMessage('Appointment date must be in YYYY-MM-DD format.'),
  body('appointmentTime').matches(timeRegex).withMessage('Appointment time must be in HH:mm format.'),
  body('notes').optional().trim().isLength({ max: 300 }).withMessage('Notes cannot exceed 300 characters.'),
];

const rescheduleAppointmentValidator = [
  param('id').isMongoId().withMessage('Invalid appointment ID.'),
  body('appointmentDate').matches(dateRegex).withMessage('Appointment date must be in YYYY-MM-DD format.'),
  body('appointmentTime').matches(timeRegex).withMessage('Appointment time must be in HH:mm format.'),
];

const appointmentIdValidator = [
  param('id').isMongoId().withMessage('Invalid appointment ID.'),
];

module.exports = {
  createAppointmentValidator,
  rescheduleAppointmentValidator,
  appointmentIdValidator,
};
