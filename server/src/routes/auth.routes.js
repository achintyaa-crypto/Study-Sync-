import express from 'express';
import {
  register,
  login,
  getMe,
  updateProfile,
  subscribeNewsletter,
  updateUserRole
} from '../controllers/auth.controller.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/register', register);
router.post('/login', login);
router.post('/newsletter', subscribeNewsletter);
router.get('/me', protect, getMe);
router.put('/profile', protect, updateProfile);
router.patch('/users/:id/role', protect, authorize('admin'), updateUserRole);

export default router;
