import mongoose from 'mongoose';

const upvoteSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    note: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Note',
      required: true
    }
  },
  {
    timestamps: true
  }
);

// Prevent duplicate upvotes from the same user on the same note
upvoteSchema.index({ user: 1, note: 1 }, { unique: true });

const Upvote = mongoose.models.Upvote || mongoose.model('Upvote', upvoteSchema);
export default Upvote;
