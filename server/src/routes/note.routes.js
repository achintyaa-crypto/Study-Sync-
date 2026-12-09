import express from 'express';
import {
  createNote,
  getAllNotes,
  getNoteById,
  toggleUpvote,
  toggleBookmark,
  addComment,
  deleteNote
} from '../controllers/note.controller.js';
import { protect, optionalAuth } from '../middleware/authMiddleware.js';
import { upload } from '../middleware/uploadMiddleware.js';

const router = express.Router();

router.route('/')
  .get(getAllNotes)
  .post(protect, upload.single('file'), createNote);

router.route('/:id')
  .get(optionalAuth, getNoteById)
  .delete(protect, deleteNote);

router.post('/:id/upvote', protect, toggleUpvote);
router.post('/:id/bookmark', protect, toggleBookmark);
router.post('/:id/comments', protect, addComment);

export default router;
