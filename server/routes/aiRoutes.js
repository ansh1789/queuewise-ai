const express = require('express');
const aiController = require('../controllers/aiController');
const { protect, authorize } = require('../middleware/auth');
const { aiLimiter } = require('../middleware/rateLimiter');
const validate = require('../middleware/validate');
const { aiChatValidator, aiSuggestSlotValidator } = require('../validators/aiValidators');

const router = express.Router();

router.use(protect, aiLimiter);

router.post('/chat', aiChatValidator, validate, aiController.chat);
router.post('/suggest-slot', aiSuggestSlotValidator, validate, aiController.suggestSlot);
router.get('/admin-insights', authorize('ADMIN'), aiController.getAdminInsights);

module.exports = router;
