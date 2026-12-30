const express = require('express');
const adminController = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { createStaffValidator } = require('../validators/authValidators');

const router = express.Router();

router.use(protect, authorize('ADMIN'));

router.get('/dashboard', adminController.getDashboard);
router.get('/analytics', adminController.getAnalytics);
router.get('/users', adminController.getUsers);
router.get('/staff', adminController.getStaff);
router.post('/staff', createStaffValidator, validate, adminController.createStaff);
router.put('/users/:id/status', adminController.toggleUserStatus);

module.exports = router;
