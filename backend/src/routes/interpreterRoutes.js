import express from 'express';
import {
  translateText,
  getInterpreterHistory,
  saveInterpreterMessage,
} from '../controllers/interpreterController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/translate', protect, translateText);
router.get('/:appointmentId/history', protect, getInterpreterHistory);
router.post('/:appointmentId/message', protect, saveInterpreterMessage);

export default router;
