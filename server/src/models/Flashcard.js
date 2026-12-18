import mongoose from 'mongoose';

const cardItemSchema = new mongoose.Schema({
  question: {
    type: String,
    required: true,
    trim: true
  },
  answer: {
    type: String,
    required: true,
    trim: true
  },
  mastery: {
    type: String,
    enum: ['new', 'review', 'mastered'],
    default: 'new'
  },
  reviewCount: {
    type: Number,
    default: 0
  }
});

const flashcardDeckSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Deck title is required'],
      trim: true
    },
    subject: {
      type: String,
      default: 'General',
      trim: true
    },
    courseCode: {
      type: String,
      trim: true,
      default: ''
    },
    description: {
      type: String,
      default: ''
    },
    cards: [cardItemSchema],
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    isPublic: {
      type: Boolean,
      default: true
    }
  },
  {
    timestamps: true
  }
);

// getDecks filters on public decks or decks owned by the caller
flashcardDeckSchema.index({ isPublic: 1, createdBy: 1 });

const FlashcardDeck = mongoose.models.FlashcardDeck || mongoose.model('FlashcardDeck', flashcardDeckSchema);
export default FlashcardDeck;
