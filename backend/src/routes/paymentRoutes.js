import express from 'express';
import {
  getRazorpayConfig,
  createRazorpayOrder,
  verifyRazorpayPayment,
} from '../controllers/paymentController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/config', protect, getRazorpayConfig);
router.post('/create-order', protect, authorize('patient'), createRazorpayOrder);
router.post('/verify', protect, authorize('patient'), verifyRazorpayPayment);

export default router;
