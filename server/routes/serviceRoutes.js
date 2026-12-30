const express = require('express');
const serviceController = require('../controllers/serviceController');
const { protect, authorize, extractToken } = require('../middleware/auth');
const validate = require('../middleware/validate');
const {
  createServiceValidator,
  updateServiceValidator,
} = require('../validators/serviceValidators');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { User } = require('../models/User');

const router = express.Router();

// Optional auth so public listing works, while ADMIN/STAFF query flags resolve cleanly.
const optionalAuth = async (req, _res, next) => {
  try {
    const token = extractToken(req);
    if (token) {
      const decoded = jwt.verify(token, env.jwtSecret);
      const user = await User.findById(decoded.id).select('-password');
      if (user && user.isActive) req.user = user;
    }
  } catch {
    // Ignore invalid optional token for public GET endpoints
  }
  next();
};

router.get('/', optionalAuth, serviceController.getServices);
router.get('/:id/slots', serviceController.getServiceSlots);
router.get('/:id', serviceController.getService);

router.post('/', protect, authorize('ADMIN'), createServiceValidator, validate, serviceController.createService);
router.put('/:id', protect, authorize('ADMIN'), updateServiceValidator, validate, serviceController.updateService);
router.delete('/:id', protect, authorize('ADMIN'), serviceController.deleteService);

module.exports = router;
