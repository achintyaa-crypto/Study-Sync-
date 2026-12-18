import { askSyncAI } from '../services/aiService.js';
import Note from '../models/Note.js';
import { isNonEmptyString, isObjectId } from '../utils/validate.js';

// @desc    Interact with SyncAI Tutor Assistant
// @route   POST /api/ai/ask
export const askAssistant = async (req, res, next) => {
  try {
    const { prompt, noteId, mode } = req.body;

    if (!prompt) {
      return res.status(400).json({ success: false, message: 'Please provide a study question or prompt' });
    }
    if (!isNonEmptyString(prompt, 2000) || (mode !== undefined && typeof mode !== 'string')) {
      return res.status(400).json({ success: false, message: 'Prompt must be text of at most 2000 characters' });
    }

    let noteContext = '';
    if (isObjectId(noteId)) {
      const note = await Note.findById(noteId);
      if (note) {
        noteContext = `Note Title: ${note.title}\nCourse: ${note.courseCode}\nSummary: ${note.description}\nContent: ${note.content.slice(0, 2000)}`;
      }
    }

    const aiResponse = await askSyncAI({ prompt, context: noteContext, mode: mode || 'explain' });

    res.status(200).json({
      success: true,
      data: aiResponse
    });
  } catch (error) {
    next(error);
  }
};
