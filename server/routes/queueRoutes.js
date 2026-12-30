const express = require('express');
const queueController = require('../controllers/queueController');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const {
  callNextValidator,
  tokenActionValidator,
  serviceQueueParamValidator,
  tokenIdParamValidator,
} = require('../validators/queueValidators');

const router = express.Router();

router.use(protect);

// Static routes before dynamic :serviceId
router.get('/my-token', queueController.getMyToken);
router.get('/estimate/:tokenId', tokenIdParamValidator, validate, queueController.getEstimate);

router.post('/call-next', authorize('STAFF', 'ADMIN'), callNextValidator, validate, queueController.callNext);
router.post('/complete', authorize('STAFF', 'ADMIN'), tokenActionValidator, validate, queueController.complete);
router.post('/skip', authorize('STAFF', 'ADMIN'), tokenActionValidator, validate, queueController.skip);
router.post('/recall', authorize('STAFF', 'ADMIN'), tokenActionValidator, validate, queueController.recall);

router.get('/:serviceId', serviceQueueParamValidator, validate, queueController.getServiceQueue);

module.exports = router;
