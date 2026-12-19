import express from 'express';
import {
  getMyAppointments,
  cancelMyAppointment,
  rescheduleMyAppointment,
  uploadAppointmentReport,
} from '../controllers/appointmentController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect, authorize('patient'));

router.get('/my', getMyAppointments);
router.patch('/:id/cancel', cancelMyAppointment);
router.patch('/:id/reschedule', rescheduleMyAppointment);
router.post('/:id/reports', uploadAppointmentReport);

export default router;
