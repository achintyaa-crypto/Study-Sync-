import express from 'express';
import { getCourses, createCourse, getCourseByCode } from '../controllers/course.controller.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.route('/')
  .get(getCourses)
  .post(protect, authorize('admin', 'moderator', 'contributor'), createCourse);

router.get('/:code', getCourseByCode);

export default router;
