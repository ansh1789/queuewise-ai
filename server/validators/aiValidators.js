const { body } = require('express-validator');

const aiChatValidator = [
  body('message')
    .trim()
    .isLength({ min: 1, max: 800 })
    .withMessage('Message must be between 1 and 800 characters.'),
  body('history').optional().isArray({ max: 12 }).withMessage('History must be an array of recent messages.'),
];

const aiSuggestSlotValidator = [
  body('serviceId').isMongoId().withMessage('Valid serviceId is required.'),
  body('date')
    .optional()
    .matches(/^\d{4}-\d{2}-\d{2}$/)
    .withMessage('Date must be in YYYY-MM-DD format.'),
  body('preference')
    .optional()
    .trim()
    .isLength({ max: 200 })
    .withMessage('Preference text cannot exceed 200 characters.'),
];

module.exports = { aiChatValidator, aiSuggestSlotValidator };
