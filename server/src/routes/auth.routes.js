import express from 'express';
import { register, login, getMe, updateProfile, subscribeNewsletter } from '../controllers/auth.controller.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/register', register);
router.post('/login', login);
router.post('/newsletter', subscribeNewsletter);
router.get('/me', protect, getMe);
router.put('/profile', protect, updateProfile);

export default router;
