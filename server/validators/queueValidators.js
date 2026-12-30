const { body, param } = require('express-validator');

const dateRegex = /^\d{4}-\d{2}-\d{2}$/;

const callNextValidator = [
  body('serviceId').isMongoId().withMessage('Valid serviceId is required.'),
  body('queueDate').optional().matches(dateRegex).withMessage('queueDate must be in YYYY-MM-DD format.'),
];

const tokenActionValidator = [
  body('tokenId').optional().isMongoId().withMessage('Invalid tokenId.'),
  body('serviceId').optional().isMongoId().withMessage('Invalid serviceId.'),
  body('queueDate').optional().matches(dateRegex).withMessage('queueDate must be in YYYY-MM-DD format.'),
  body().custom((val) => {
    if (!val.tokenId && !val.serviceId) {
      throw new Error('Either tokenId or serviceId is required.');
    }
    return true;
  }),
];

const serviceQueueParamValidator = [
  param('serviceId').isMongoId().withMessage('Invalid serviceId.'),
];

const tokenIdParamValidator = [
  param('tokenId').isMongoId().withMessage('Invalid tokenId.'),
];

module.exports = {
  callNextValidator,
  tokenActionValidator,
  serviceQueueParamValidator,
  tokenIdParamValidator,
};
