const express = require('express');
const appointmentController = require('../controllers/appointmentController');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const {
  createAppointmentValidator,
  rescheduleAppointmentValidator,
  appointmentIdValidator,
} = require('../validators/appointmentValidators');

const router = express.Router();

router.use(protect);

router.post('/', authorize('CUSTOMER', 'ADMIN'), createAppointmentValidator, validate, appointmentController.createAppointment);
router.get('/my', appointmentController.getMyAppointments);
router.get('/', authorize('STAFF', 'ADMIN'), appointmentController.listAppointments);
router.get('/:id', appointmentIdValidator, validate, appointmentController.getAppointmentById);
router.put('/:id/reschedule', rescheduleAppointmentValidator, validate, appointmentController.rescheduleAppointment);
router.put('/:id/cancel', appointmentIdValidator, validate, appointmentController.cancelAppointment);

module.exports = router;
