import Note from '../models/Note.js';
import { cosineSimilarity } from './embeddingService.js';

export const checkDuplicate = async (newEmbedding, courseCode, threshold = 0.88) => {
  try {
    if (!newEmbedding || newEmbedding.length === 0) {
      return { isDuplicate: false, highestSimilarity: 0, similarNote: null };
    }

    // Query candidate notes in the same course or subject
    const query = courseCode ? { courseCode: courseCode.toUpperCase() } : {};
    const existingNotes = await Note.find(query).select('title courseCode embedding author');

    let highestSimilarity = 0;
    let similarNote = null;

    for (const note of existingNotes) {
      if (note.embedding && note.embedding.length > 0) {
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
