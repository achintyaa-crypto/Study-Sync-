import path from 'path';
import Note from '../models/Note.js';
import Upvote from '../models/Upvote.js';
import Comment from '../models/Comment.js';
import User from '../models/User.js';
import { uploadToCloudinary } from '../config/cloudinary.js';
import { extractTextFromFile } from '../services/documentService.js';
import { generateEmbedding } from '../services/embeddingService.js';
import { checkDuplicate } from '../services/duplicateService.js';
import { hybridSearchNotes, parseSearchParams } from '../services/searchService.js';
import { removeTempFile } from '../middleware/uploadMiddleware.js';
import { HttpError, isNonEmptyString } from '../utils/validate.js';

const COURSE_CODE_RE = /^[A-Za-z0-9][A-Za-z0-9 _.-]{0,19}$/;

// Returns { error } or { value } with cleaned, typed fields.
const parseNoteInput = (body) => {
  const { title, courseCode, courseTitle, department, semester, description, tags, content } = body;

  if (!title || !courseCode || !description) {
    return { error: 'Please provide Title, Course Code, and Description' };
  }
  if (!isNonEmptyString(title, 150)) return { error: 'Title must be text of at most 150 characters' };
  if (typeof courseCode !== 'string' || !COURSE_CODE_RE.test(courseCode.trim())) {
    return { error: 'Course code must be 1-20 letters, digits, spaces, dots, hyphens or underscores' };
  }
  if (!isNonEmptyString(description, 2000)) return { error: 'Description must be text of at most 2000 characters' };
  if (courseTitle !== undefined && (typeof courseTitle !== 'string' || courseTitle.length > 200)) return { error: 'Invalid course title' };
  if (department !== undefined && !isNonEmptyString(department, 100)) return { error: 'Invalid department' };
  if (content !== undefined && (typeof content !== 'string' || content.length > 20000)) return { error: 'Content must be text of at most 20000 characters' };

  let parsedSemester = 1;
  if (semester !== undefined && semester !== '') {
    parsedSemester = Number(semester);
    if (!Number.isInteger(parsedSemester) || parsedSemester < 1 || parsedSemester > 12) {
      return { error: 'Semester must be a whole number between 1 and 12' };
    }
  }

  let parsedTags = [];
  if (Array.isArray(tags)) {
    parsedTags = tags;
  } else if (typeof tags === 'string') {
    parsedTags = tags.split(',');
  } else if (tags !== undefined) {
    return { error: 'Tags must be a comma separated string' };
  }
  if (!parsedTags.every((t) => typeof t === 'string')) return { error: 'Tags must be text' };
  parsedTags = parsedTags.map((t) => t.trim().toLowerCase()).filter(Boolean);
  if (parsedTags.length > 20 || parsedTags.some((t) => t.length > 40)) {
    return { error: 'At most 20 tags of up to 40 characters each' };
  }

  return {
    value: {
      title: title.trim(),
      courseCode: courseCode.trim().toUpperCase(),
      courseTitle: courseTitle || '',
      department: department ? department.trim() : 'Computer Science',
      semester: parsedSemester,
      description: description.trim(),
      content: content || '',
      tags: parsedTags
    }
  };
};

// @desc    Create new study note / upload resource
// @route   POST /api/notes
export const createNote = async (req, res, next) => {
  let responseBody;
  try {
    const parsed = parseNoteInput(req.body);
    if (parsed.error) {
      throw new HttpError(400, parsed.error);
    }
    const input = parsed.value;

    let fileUrl = '';
    let fileName = '';
    let fileType = 'text';
    let fileSize = 0;
    let extractedText = input.content;

    // Handle File Upload if provided
    if (req.file) {
      fileName = req.file.originalname;
      fileType = path.extname(req.file.originalname).replace('.', '').toLowerCase();
      fileSize = req.file.size;

      // Upload to Cloudinary for cloud persistence. There is no local fallback: the temp
      // file is deleted after this request, so a local URL would just be a dead link.
      const cloudResult = await uploadToCloudinary(req.file.path);
      if (!cloudResult || !cloudResult.url) {
        throw new HttpError(502, 'File storage is unavailable or not configured, so the file could not be saved. Nothing was published.');
      }
      fileUrl = cloudResult.url;

      // Extract text content for indexing
      const parsedText = await extractTextFromFile(req.file.path, fileType);
      if (parsedText) {
        extractedText += '\n' + parsedText.slice(0, 5000);
      }
    }

    // Generate embedding (Hugging Face MiniLM if configured, otherwise the local hashing fallback)
    const textToIndex = `${input.title} ${input.courseCode} ${input.description} ${extractedText.slice(0, 1500)}`;
    const embedding = await generateEmbedding(textToIndex);

    // Duplicate Check (bounded scan of this course's notes, see duplicateService)
    const duplicateCheck = await checkDuplicate(embedding, input.courseCode);

    const note = await Note.create({
      title: input.title,
      courseCode: input.courseCode,
      courseTitle: input.courseTitle,
      department: input.department,
      semester: input.semester,
      description: input.description,
      content: extractedText.slice(0, 10000),
      fileUrl,
      fileName,
      fileType,
      fileSize,
      tags: input.tags,
      author: req.user.id,
      embedding
    });

    // Reward contributor points
    await User.findByIdAndUpdate(req.user.id, { $inc: { reputationPoints: 20 } });

    // Do not ship the embedding vector back to the client.
    const noteJson = note.toObject();
    delete noteJson.embedding;

    responseBody = {
      success: true,
      message: 'Study resource published successfully',
      note: noteJson,
      duplicateWarning: duplicateCheck.isDuplicate
        ? `Note: Similar content found in '${duplicateCheck.similarNote?.title}' (${Math.round(duplicateCheck.highestSimilarity * 100)}% match)`
        : null
    };
  } catch (error) {
    // Remove the temp upload on every failure path, before responding.
    await removeTempFile(req.file);
    return next(error);
  }
  await removeTempFile(req.file);
  res.status(201).json(responseBody);
};

// @desc    Get study notes: keyword search with optional embedding re-rank, filters, pagination
// @route   GET /api/notes?query=&courseCode=&department=&semester=&tags=&sort=&limit=&page=
export const getAllNotes = async (req, res, next) => {
  try {
    const params = parseSearchParams(req.query);
    const { notes, total, page, limit, hasMore, ranking } = await hybridSearchNotes(params);

    res.status(200).json({
      success: true,
      count: notes.length,
      notes,
      total,
      page,
      limit,
      hasMore,
      ranking
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single note by ID
// @route   GET /api/notes/:id
export const getNoteById = async (req, res, next) => {
  try {
    const noteId = req.params.id;
    const userId = req.user?.id;

    // All independent lookups run concurrently (previously 5-6 sequential round trips).
    // The user document is already loaded by auth middleware, so bookmarks need no extra query.
    const [note, comments, upvote] = await Promise.all([
      Note.findById(noteId)
        .select('-embedding')
        .populate('author', 'name university avatar reputationPoints')
        .lean(),
      Comment.find({ note: noteId })
        .populate('author', 'name avatar university')
        .sort({ createdAt: -1 })
        .lean(),
      userId ? Upvote.exists({ user: userId, note: noteId }) : null,
      // View counting: only signed-in users other than the author increment the counter.
      // It is NOT unique per user (refreshing counts again); true de-duplication would need a
      // per-user view record. Anonymous page loads are not counted so scripts cannot inflate it for free.
      userId ? Note.updateOne({ _id: noteId, author: { $ne: userId } }, { $inc: { viewsCount: 1 } }) : null
    ]);

    if (!note) {
      return res.status(404).json({
        success: false,
        message: 'Study resource not found'
      });
    }

    const isUpvoted = !!upvote;
    const isBookmarked = !!req.user?.bookmarkedNotes?.some((bId) => bId.toString() === noteId);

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
//
// Concurrency-safe: the unique {user, note} index on Upvote is the arbiter. We try to INSERT;
// E11000 means "already voted", so the toggle removes the existing vote instead. Every
// successful insert is paired with an atomic $inc +1 and every successful delete with $inc -1,
// so upvotesCount always equals the number of Upvote rows once requests settle. (No multi-document
// transaction: a process crash between the row write and the $inc could still leave drift.)
export const toggleUpvote = async (req, res, next) => {
  try {
    const noteId = req.params.id;
    const userId = req.user.id;

    const note = await Note.findById(noteId).select('author').lean();
    if (!note) {
      return res.status(404).json({
        success: false,
        message: 'Study resource not found'
      });
    }

    let isUpvoted;
    for (let attempt = 0; attempt < 3 && isUpvoted === undefined; attempt++) {
      try {
        await Upvote.create({ user: userId, note: noteId });
        isUpvoted = true;
      } catch (err) {
        if (err.code !== 11000) throw err;
        const removed = await Upvote.findOneAndDelete({ user: userId, note: noteId });
        if (removed) isUpvoted = false;
        // else: the vote was removed by a concurrent request in between; try inserting again
      }
    }
    if (isUpvoted === undefined) {
      return res.status(409).json({ success: false, message: 'Upvote conflict, please try again' });
    }

    const updatedNote = await Note.findByIdAndUpdate(
      noteId,
      { $inc: { upvotesCount: isUpvoted ? 1 : -1 } },
      { new: true }
    )
      .select('upvotesCount')
      .lean();
    if (!updatedNote) {
      return res.status(404).json({ success: false, message: 'Study resource not found' });
    }

    // Reputation for the author mirrors the vote (+5 / -5); voting on your own note earns nothing.
    if (note.author.toString() !== userId) {
      await User.findByIdAndUpdate(note.author, { $inc: { reputationPoints: isUpvoted ? 5 : -5 } });
    }

    return res.status(200).json({
      success: true,
      isUpvoted,
      upvotesCount: Math.max(0, updatedNote.upvotesCount)
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Toggle bookmark on a note
// @route   POST /api/notes/:id/bookmark
export const toggleBookmark = async (req, res, next) => {
  try {
    const noteId = req.params.id;

    if (!(await Note.exists({ _id: noteId }))) {
      return res.status(404).json({ success: false, message: 'Study resource not found' });
    }

    // Atomic toggle: try to remove first; if nothing was removed, add (no duplicates via $addToSet).
    const removal = await User.updateOne(
      { _id: req.user.id, bookmarkedNotes: noteId },
      { $pull: { bookmarkedNotes: noteId } }
    );
    if (removal.modifiedCount > 0) {
      return res.status(200).json({ success: true, isBookmarked: false, message: 'Removed from bookmarks' });
    }

    await User.updateOne({ _id: req.user.id }, { $addToSet: { bookmarkedNotes: noteId } });
    return res.status(200).json({ success: true, isBookmarked: true, message: 'Added to bookmarks' });
  } catch (error) {
    next(error);
  }
};

// @desc    Add comment to a note
// @route   POST /api/notes/:id/comments
export const addComment = async (req, res, next) => {
  try {
    const { text } = req.body;
    if (typeof text !== 'string' || !text.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Comment text cannot be empty'
      });
    }
    if (text.trim().length > 1000) {
      return res.status(400).json({ success: false, message: 'Comment cannot exceed 1000 characters' });
    }

    if (!(await Note.exists({ _id: req.params.id }))) {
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
