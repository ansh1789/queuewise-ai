const { body, param } = require('express-validator');

const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)$/;

const createServiceValidator = [
  body('name').trim().isLength({ min: 2, max: 100 }).withMessage('Service name must be 2–100 characters.'),
  body('category').optional().trim().isLength({ max: 50 }).withMessage('Category cannot exceed 50 characters.'),
  body('description').trim().isLength({ min: 5, max: 500 }).withMessage('Description must be 5–500 characters.'),
  body('averageServiceDuration')
    .isInt({ min: 1, max: 240 })
    .withMessage('Average service duration must be between 1 and 240 minutes.'),
  body('openingTime').matches(timeRegex).withMessage('Opening time must be in HH:mm format.'),
  body('closingTime').matches(timeRegex).withMessage('Closing time must be in HH:mm format.'),
  body('slotDuration')
    .isInt({ min: 5, max: 120 })
    .withMessage('Slot duration must be between 5 and 120 minutes.'),
  body('slotCapacity')
    .optional()
    .isInt({ min: 1, max: 20 })
    .withMessage('Slot capacity must be between 1 and 20.'),
  body('dailyCapacity')
    .isInt({ min: 1, max: 500 })
    .withMessage('Daily capacity must be between 1 and 500.'),
  body('counterLabel').optional().trim().isLength({ max: 40 }),
  body('assignedStaff').optional().isArray().withMessage('assignedStaff must be an array of user IDs.'),
  body('isActive').optional().isBoolean(),
];

const updateServiceValidator = [
  param('id').isMongoId().withMessage('Invalid service ID.'),
  body('name').optional().trim().isLength({ min: 2, max: 100 }),
  body('category').optional().trim().isLength({ max: 50 }),
  body('description').optional().trim().isLength({ min: 5, max: 500 }),
  body('averageServiceDuration').optional().isInt({ min: 1, max: 240 }),
  body('openingTime').optional().matches(timeRegex),
  body('closingTime').optional().matches(timeRegex),
  body('slotDuration').optional().isInt({ min: 5, max: 120 }),
  body('slotCapacity').optional().isInt({ min: 1, max: 20 }),
  body('dailyCapacity').optional().isInt({ min: 1, max: 500 }),
  body('counterLabel').optional().trim().isLength({ max: 40 }),
  body('assignedStaff').optional().isArray(),
  body('isActive').optional().isBoolean(),
];

module.exports = { createServiceValidator, updateServiceValidator };
