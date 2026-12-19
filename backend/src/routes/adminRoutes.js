import express from 'express';
import {
  getDashboardStats,
  getAllDoctors,
  createDoctor,
  toggleDoctorAvailability,
  deleteDoctor,
  getAllPatients,
  getAllAppointments,
  updateAppointmentStatusAdmin,
  getGatewayConfig,
  updateGatewayConfig,
  testSmsGateway,
  getAuditLogs,
} from '../controllers/adminController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect, authorize('admin'));

router.get('/stats', getDashboardStats);
router.get('/doctors', getAllDoctors);
router.post('/doctors', createDoctor);
router.patch('/doctors/:id/toggle-availability', toggleDoctorAvailability);
router.delete('/doctors/:id', deleteDoctor);
router.get('/patients', getAllPatients);
router.get('/appointments', getAllAppointments);
router.patch('/appointments/:id/status', updateAppointmentStatusAdmin);
router.get('/gateway-config', getGatewayConfig);
router.put('/gateway-config', updateGatewayConfig);
router.post('/test-sms', testSmsGateway);
router.get('/audit-logs', getAuditLogs);

export default router;
