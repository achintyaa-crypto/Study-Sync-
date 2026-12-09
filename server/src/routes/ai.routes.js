import express from 'express';
import { askAssistant } from '../controllers/ai.controller.js';
import { optionalAuth } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/ask', optionalAuth, askAssistant);

export default router;
