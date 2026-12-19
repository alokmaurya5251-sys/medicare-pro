import express from 'express';
import {
  registerUser,
  login,
  getMe,
  updateProfile,
  getAccountDirectory,
} from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/register', registerUser);
router.post('/login', login);
router.get('/directory', getAccountDirectory);
router.get('/me', protect, getMe);
router.put('/profile', protect, updateProfile);

export default router;
