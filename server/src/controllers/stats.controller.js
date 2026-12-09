import User from '../models/User.js';
import Note from '../models/Note.js';
import Course from '../models/Course.js';
import FlashcardDeck from '../models/Flashcard.js';

// @desc    Get Platform-wide analytics
// @route   GET /api/stats
export const getPlatformStats = async (req, res, next) => {
  try {
    const [totalNotes, totalStudents, totalCourses, totalDecks, topContributors] = await Promise.all([
      Note.countDocuments({ isApproved: true }),
      User.countDocuments(),
      Course.countDocuments(),
      FlashcardDeck.countDocuments(),
      User.find().sort({ reputationPoints: -1 }).limit(5).select('name avatar university reputationPoints streakDays')
    ]);

    const upvotesAggregate = await Note.aggregate([
      { $match: { isApproved: true } },
      { $group: { _id: null, totalUpvotes: { $sum: '$upvotesCount' }, totalViews: { $sum: '$viewsCount' } } }
    ]);

    const totalUpvotes = upvotesAggregate[0]?.totalUpvotes || 0;
    const totalViews = upvotesAggregate[0]?.totalViews || 0;

    res.status(200).json({
      success: true,
      stats: {
        totalNotes,
        totalStudents,
        totalCourses,
        totalDecks,
        totalUpvotes,
        totalViews,
        topContributors
      }
    });
  } catch (error) {
    next(error);
  }
};
