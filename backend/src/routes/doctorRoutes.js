import express from 'express';
import {
  getPublicDoctors,
  getDoctorAvailability,
  getMyDoctorDashboard,
  updateMyDoctorProfile,
  updateAppointmentByDoctor,
} from '../controllers/doctorController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

// Public routes for browsing doctors
router.get('/', getPublicDoctors);
router.get('/:id/availability', getDoctorAvailability);

// Doctor-only routes
router.get('/me/dashboard', protect, authorize('doctor'), getMyDoctorDashboard);
router.put('/me/profile', protect, authorize('doctor'), updateMyDoctorProfile);
router.patch(
  '/me/appointments/:id',
  protect,
  authorize('doctor'),
  updateAppointmentByDoctor
);

export default router;
