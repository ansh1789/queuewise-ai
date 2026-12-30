const mongoose = require('mongoose');

/**
 * Atomic per-service, per-date counter used to generate sequential, collision-free
 * queue tokens (e.g., QW-001, QW-002) safely under concurrent bookings.
 */
const queueCounterSchema = new mongoose.Schema(
  {
    service: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Service',
      required: true,
    },
    queueDate: {
      type: String,
      required: true,
      match: [/^\d{4}-\d{2}-\d{2}$/, 'Queue date must be YYYY-MM-DD'],
    },
    lastTokenNumber: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
  }
);

queueCounterSchema.index({ service: 1, queueDate: 1 }, { unique: true });

const QueueCounter = mongoose.model('QueueCounter', queueCounterSchema);

module.exports = { QueueCounter };
