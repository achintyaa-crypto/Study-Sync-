import mongoose from 'mongoose';

const noteSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Please provide a title for the study resource'],
      trim: true,
      maxlength: [150, 'Title cannot exceed 150 characters']
    },
    courseCode: {
      type: String,
      required: [true, 'Please specify the course code (e.g. CS101)'],
      uppercase: true,
      trim: true
    },
    courseTitle: {
      type: String,
      trim: true,
      default: ''
    },
    department: {
      type: String,
      default: 'Computer Science',
      trim: true
    },
    semester: {
      type: Number,
      default: 1
    },
    description: {
      type: String,
      required: [true, 'Please provide a brief description/summary'],
      maxlength: [2000, 'Description cannot exceed 2000 characters']
    },
    content: {
      type: String,
      default: ''
    },
    fileUrl: {
      type: String,
      default: ''
    },
    fileName: {
      type: String,
      default: ''
    },
    fileType: {
      type: String,
      default: 'pdf'
    },
    fileSize: {
      type: Number,
      default: 0
    },
    tags: [
      {
        type: String,
        trim: true,
        lowercase: true
      }
    ],
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    upvotesCount: {
      type: Number,
      default: 0
    },
    viewsCount: {
      type: Number,
      default: 0
    },
    downloadsCount: {
      type: Number,
      default: 0
    },
    isApproved: {
      type: Boolean,
      default: true
    },
    // AI Semantic Embeddings (vector array from sentence-transformers / MiniLM)
    embedding: {
      type: [Number],
      default: []
    },
    textHash: {
      type: String,
      default: ''
    }
  },
  {
    timestamps: true
  }
);

// Indexes (the earlier $text index was removed: search uses an escaped regex, never $text).
// Course page and course-filtered search, sorted by popularity:
noteSchema.index({ isApproved: 1, courseCode: 1, upvotesCount: -1 });
// Default list / search ordering without a course filter (isApproved + upvotes + recency + _id tie-break):
noteSchema.index({ isApproved: 1, upvotesCount: -1, createdAt: -1, _id: -1 });
// "Notes by author" lookups:
noteSchema.index({ author: 1 });

const Note = mongoose.models.Note || mongoose.model('Note', noteSchema);
export default Note;
