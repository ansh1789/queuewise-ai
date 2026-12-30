const mongoose = require('mongoose');

const TOKEN_STATUSES = ['WAITING', 'SERVING', 'COMPLETED', 'SKIPPED', 'CANCELLED'];

const queueTokenSchema = new mongoose.Schema(
  {
    tokenNumber: {
      type: String,
      required: true,
      trim: true,
    },
    sequenceNumber: {
      type: Number,
      required: true,
      min: 1,
    },
    service: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Service',
      required: true,
    },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    appointment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Appointment',
      required: true,
      unique: true,
    },
    queueDate: {
      type: String, // Normalized YYYY-MM-DD
      required: true,
      match: [/^\d{4}-\d{2}-\d{2}$/, 'Queue date must be YYYY-MM-DD'],
    },
    status: {
      type: String,
      enum: TOKEN_STATUSES,
      default: 'WAITING',
    },
    position: {
      type: Number,
      default: 0,
      min: 0,
    },
    calledAt: {
      type: Date,
      default: null,
    },
    completedAt: {
      type: Date,
      default: null,
    },
    skippedAt: {
      type: Date,
      default: null,
    },
    actualDurationMinutes: {
      type: Number,
      default: null,
      min: 0,
    },
  },
  {
    timestamps: true,
  }
);

// Guarantees token numbers are unique within each service and queue date.
queueTokenSchema.index({ service: 1, queueDate: 1, tokenNumber: 1 }, { unique: true });

// Guarantees at most one active SERVING token per service per queue date.
queueTokenSchema.index(
  { service: 1, queueDate: 1, status: 1 },
  {
    unique: true,
    partialFilterExpression: { status: 'SERVING' },
    name: 'unique_serving_token_per_service_date',
  }
);

queueTokenSchema.index({ service: 1, queueDate: 1, status: 1, sequenceNumber: 1 });
queueTokenSchema.index({ customer: 1, queueDate: -1 });

const QueueToken = mongoose.model('QueueToken', queueTokenSchema);

module.exports = { QueueToken, TOKEN_STATUSES };
