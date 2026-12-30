const mongoose = require('mongoose');

const APPOINTMENT_STATUSES = ['CONFIRMED', 'IN_PROGRESS', 'COMPLETED', 'SKIPPED', 'CANCELLED'];

const appointmentSchema = new mongoose.Schema(
  {
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    service: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Service',
      required: true,
    },
    appointmentDate: {
      type: String, // Normalized YYYY-MM-DD
      required: true,
      match: [/^\d{4}-\d{2}-\d{2}$/, 'Appointment date must be YYYY-MM-DD'],
    },
    appointmentTime: {
      type: String, // Normalized HH:mm
      required: true,
      match: [/^([01]\d|2[0-3]):([0-5]\d)$/, 'Appointment time must be HH:mm'],
    },
    token: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'QueueToken',
      default: null,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [300, 'Notes cannot exceed 300 characters'],
      default: '',
    },
    status: {
      type: String,
      enum: APPOINTMENT_STATUSES,
      default: 'CONFIRMED',
    },
  },
  {
    timestamps: true,
  }
);

appointmentSchema.index({ service: 1, appointmentDate: 1, appointmentTime: 1, status: 1 });
appointmentSchema.index({ customer: 1, appointmentDate: -1 });
appointmentSchema.index({ status: 1, appointmentDate: 1 });

// Prevent the same customer from double-booking an identical active slot for the same service.
appointmentSchema.index(
  { customer: 1, service: 1, appointmentDate: 1, appointmentTime: 1 },
  {
    unique: true,
    partialFilterExpression: {
      status: { $in: ['CONFIRMED', 'IN_PROGRESS'] },
    },
  }
);

const Appointment = mongoose.model('Appointment', appointmentSchema);

module.exports = { Appointment, APPOINTMENT_STATUSES };
