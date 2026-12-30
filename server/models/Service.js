const mongoose = require('mongoose');

const serviceSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Service name is required'],
      trim: true,
      minlength: [2, 'Service name must be at least 2 characters'],
      maxlength: [100, 'Service name cannot exceed 100 characters'],
    },
    category: {
      type: String,
      trim: true,
      default: 'General',
      maxlength: [50, 'Category cannot exceed 50 characters'],
    },
    description: {
      type: String,
      required: [true, 'Service description is required'],
      trim: true,
      maxlength: [500, 'Description cannot exceed 500 characters'],
    },
    averageServiceDuration: {
      type: Number,
      required: [true, 'Average service duration is required'],
      min: [1, 'Duration must be at least 1 minute'],
      max: [240, 'Duration cannot exceed 240 minutes'],
      default: 15,
    },
    openingTime: {
      type: String,
      required: [true, 'Opening time is required'],
      match: [/^([01]\d|2[0-3]):([0-5]\d)$/, 'Opening time must be in HH:mm format'],
      default: '09:00',
    },
    closingTime: {
      type: String,
      required: [true, 'Closing time is required'],
      match: [/^([01]\d|2[0-3]):([0-5]\d)$/, 'Closing time must be in HH:mm format'],
      default: '17:00',
    },
    slotDuration: {
      type: Number,
      required: true,
      min: [5, 'Slot duration must be at least 5 minutes'],
      max: [120, 'Slot duration cannot exceed 120 minutes'],
      default: 15,
    },
    slotCapacity: {
      type: Number,
      default: 1,
      min: [1, 'Slot capacity must be at least 1'],
      max: [20, 'Slot capacity cannot exceed 20'],
    },
    dailyCapacity: {
      type: Number,
      required: [true, 'Daily capacity is required'],
      min: [1, 'Daily capacity must be at least 1'],
      max: [500, 'Daily capacity cannot exceed 500'],
      default: 30,
    },
    counterLabel: {
      type: String,
      trim: true,
      default: 'Counter 1',
      maxlength: [40, 'Counter label cannot exceed 40 characters'],
    },
    assignedStaff: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

serviceSchema.index({ isActive: 1, name: 1 });
serviceSchema.index({ assignedStaff: 1 });

const Service = mongoose.model('Service', serviceSchema);

module.exports = { Service };
