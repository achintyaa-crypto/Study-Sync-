import Note from '../models/Note.js';
import { cosineSimilarity } from './embeddingService.js';

// Upper bound on how many notes of a course are compared. Without a vector index there is
// no cheap indexed way to find near-duplicates, so the scan is capped (top-voted notes of the
// course, served by the {isApproved, courseCode, upvotesCount} index) instead of reading every note.
export const DUPLICATE_SCAN_LIMIT = 300;

export const checkDuplicate = async (newEmbedding, courseCode, threshold = 0.88) => {
  try {
    if (!newEmbedding || newEmbedding.length === 0 || !courseCode) {
      return { isDuplicate: false, highestSimilarity: 0, similarNote: null };
    }

    const existingNotes = await Note.find({ isApproved: true, courseCode: courseCode.toUpperCase() })
      .sort({ upvotesCount: -1 })
      .limit(DUPLICATE_SCAN_LIMIT)
      .select('title courseCode embedding author')
      .lean();

    let highestSimilarity = 0;
    let similarNote = null;

    for (const note of existingNotes) {
      // Only compare vectors of the same dimension (HF vs. fallback vectors are not comparable).
      if (note.embedding && note.embedding.length === newEmbedding.length) {
        const similarity = cosineSimilarity(newEmbedding, note.embedding);
        if (similarity > highestSimilarity) {
          highestSimilarity = similarity;
          similarNote = note;
        }
      }
    }

    return {
      isDuplicate: highestSimilarity >= threshold,
      highestSimilarity: Number(highestSimilarity.toFixed(3)),
      similarNote: highestSimilarity >= threshold ? similarNote : null
    };
  } catch (error) {
    console.error(`[DuplicateService] Error checking duplicate: ${error.message}`);
    return { isDuplicate: false, highestSimilarity: 0, similarNote: null };
  }
};
