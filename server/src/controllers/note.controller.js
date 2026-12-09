import path from 'path';
import Note from '../models/Note.js';
import Upvote from '../models/Upvote.js';
import Comment from '../models/Comment.js';
import User from '../models/User.js';
import { uploadToCloudinary } from '../config/cloudinary.js';
import { extractTextFromFile } from '../services/documentService.js';
import { generateEmbedding } from '../services/embeddingService.js';
import { checkDuplicate } from '../services/duplicateService.js';
import { hybridSearchNotes } from '../services/searchService.js';

// @desc    Create new study note / upload resource
// @route   POST /api/notes
export const createNote = async (req, res, next) => {
  try {
    const { title, courseCode, courseTitle, department, semester, description, tags, content } = req.body;

    if (!title || !courseCode || !description) {
      return res.status(400).json({
        success: false,
        message: 'Please provide Title, Course Code, and Description'
      });
    }

    let fileUrl = '';
    let fileName = '';
    let fileType = 'text';
    let fileSize = 0;
    let extractedText = content || '';

    // Handle File Upload if provided
    if (req.file) {
      fileName = req.file.originalname;
      fileType = path.extname(req.file.originalname).replace('.', '').toLowerCase();
      fileSize = req.file.size;

      // Extract text content for semantic indexing
      const parsedText = await extractTextFromFile(req.file.path, fileType);
      if (parsedText) {
        extractedText += '\n' + parsedText.slice(0, 5000);
      }

      // Upload to Cloudinary for cloud persistence
      const cloudResult = await uploadToCloudinary(req.file.path);
      if (cloudResult && cloudResult.url) {
        fileUrl = cloudResult.url;
      } else {
        // Local fallback URL
        fileUrl = `/uploads/${req.file.filename}`;
      }
    }

    // Generate AI Semantic Embedding
    const textToIndex = `${title} ${courseCode} ${description} ${extractedText.slice(0, 1500)}`;
    const embedding = await generateEmbedding(textToIndex);

    // Duplicate Check
    const duplicateCheck = await checkDuplicate(embedding, courseCode);

    const parsedTags = Array.isArray(tags)
      ? tags
      : typeof tags === 'string'
      ? tags.split(',').map((t) => t.trim().toLowerCase()).filter(Boolean)
      : [];

    const note = await Note.create({
      title,
      courseCode: courseCode.toUpperCase(),
      courseTitle: courseTitle || '',
      department: department || 'Computer Science',
      semester: semester ? parseInt(semester, 10) : 1,
      description,
      content: extractedText.slice(0, 10000),
      fileUrl,
      fileName,
      fileType,
      fileSize,
      tags: parsedTags,
      author: req.user.id,
      embedding
    });

    // Reward contributor points
    await User.findByIdAndUpdate(req.user.id, { $inc: { reputationPoints: 20 } });

    res.status(201).json({
      success: true,
      message: 'Study resource published successfully',
      note,
      duplicateWarning: duplicateCheck.isDuplicate
        ? `Note: Similar content found in '${duplicateCheck.similarNote?.title}' (${Math.round(duplicateCheck.highestSimilarity * 100)}% match)`
        : null
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all study notes with hybrid semantic search and filters
// @route   GET /api/notes
export const getAllNotes = async (req, res, next) => {
  try {
    const { query, courseCode, department, semester, tags, limit } = req.query;

    const notes = await hybridSearchNotes({
      query,
      courseCode,
      department,
      semester,
      tags: tags ? tags.split(',') : undefined,
      limit: limit ? parseInt(limit, 10) : 30
    });

    res.status(200).json({
      success: true,
      count: notes.length,
      notes
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single note by ID
// @route   GET /api/notes/:id
export const getNoteById = async (req, res, next) => {
  try {
    const note = await Note.findById(req.params.id)
      .populate('author', 'name email university avatar reputationPoints')
      .lean();

    if (!note) {
      return res.status(404).json({
        success: false,
        message: 'Study resource not found'
      });
    }

    // Increment view count
    await Note.findByIdAndUpdate(req.params.id, { $inc: { viewsCount: 1 } });

    // Fetch comments
    const comments = await Comment.find({ note: req.params.id })
      .populate('author', 'name avatar university')
      .sort({ createdAt: -1 });

    // Check if user has upvoted or bookmarked (if authenticated)
    let isUpvoted = false;
    let isBookmarked = false;
    if (req.user) {
      const upvote = await Upvote.findOne({ user: req.user.id, note: req.params.id });
      isUpvoted = !!upvote;

      const user = await User.findById(req.user.id);
      isBookmarked = user?.bookmarkedNotes?.some((bId) => bId.toString() === req.params.id);
    }

    res.status(200).json({
      success: true,
      note: {
        ...note,
        isUpvoted,
        isBookmarked,
        comments
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Toggle upvote on a note
// @route   POST /api/notes/:id/upvote
export const toggleUpvote = async (req, res, next) => {
  try {
    const note = await Note.findById(req.params.id);
    if (!note) {
      return res.status(404).json({
        success: false,
        message: 'Study resource not found'
      });
    }

    const existingUpvote = await Upvote.findOne({ user: req.user.id, note: req.params.id });

    if (existingUpvote) {
      // Remove upvote
      await Upvote.findByIdAndDelete(existingUpvote._id);
      const updatedNote = await Note.findByIdAndUpdate(
        req.params.id,
        { $inc: { upvotesCount: -1 } },
        { new: true }
      );
      return res.status(200).json({
        success: true,
        isUpvoted: false,
        upvotesCount: Math.max(0, updatedNote.upvotesCount)
      });
    } else {
      // Add upvote
      await Upvote.create({ user: req.user.id, note: req.params.id });
      const updatedNote = await Note.findByIdAndUpdate(
        req.params.id,
        { $inc: { upvotesCount: 1 } },
        { new: true }
      );
      // Give author reputation
      await User.findByIdAndUpdate(note.author, { $inc: { reputationPoints: 5 } });

      return res.status(200).json({
        success: true,
        isUpvoted: true,
        upvotesCount: updatedNote.upvotesCount
      });
    }
  } catch (error) {
    next(error);
  }
};

// @desc    Toggle bookmark on a note
// @route   POST /api/notes/:id/bookmark
export const toggleBookmark = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    const noteId = req.params.id;

    const isBookmarked = user.bookmarkedNotes.some((id) => id.toString() === noteId);

    if (isBookmarked) {
      user.bookmarkedNotes = user.bookmarkedNotes.filter((id) => id.toString() !== noteId);
      await user.save();
      return res.status(200).json({ success: true, isBookmarked: false, message: 'Removed from bookmarks' });
    } else {
      user.bookmarkedNotes.push(noteId);
      await user.save();
      return res.status(200).json({ success: true, isBookmarked: true, message: 'Added to bookmarks' });
    }
  } catch (error) {
    next(error);
  }
};

// @desc    Add comment to a note
// @route   POST /api/notes/:id/comments
export const addComment = async (req, res, next) => {
  try {
    const { text } = req.body;
    if (!text || !text.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Comment text cannot be empty'
      });
    }

    const note = await Note.findById(req.params.id);
    if (!note) {
      return res.status(404).json({ success: false, message: 'Note not found' });
    }

    const comment = await Comment.create({
      note: req.params.id,
      author: req.user.id,
      text: text.trim()
    });

    const populatedComment = await Comment.findById(comment._id).populate('author', 'name avatar university');

    res.status(201).json({
      success: true,
      comment: populatedComment
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete note
// @route   DELETE /api/notes/:id
export const deleteNote = async (req, res, next) => {
  try {
    const note = await Note.findById(req.params.id);
    if (!note) {
      return res.status(404).json({ success: false, message: 'Note not found' });
    }

    // Check ownership or admin/moderator role
    if (note.author.toString() !== req.user.id && !['admin', 'moderator'].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete this resource'
      });
    }

    await Note.findByIdAndDelete(req.params.id);
    await Comment.deleteMany({ note: req.params.id });
    await Upvote.deleteMany({ note: req.params.id });

    res.status(200).json({
      success: true,
      message: 'Study resource deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};
