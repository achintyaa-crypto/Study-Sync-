import Note from '../models/Note.js';
import { generateEmbedding, cosineSimilarity } from './embeddingService.js';

export const hybridSearchNotes = async ({ query, courseCode, department, semester, tags, limit = 20 }) => {
  try {
    const mongoFilter = { isApproved: true };

    if (courseCode) {
      mongoFilter.courseCode = courseCode.toUpperCase();
    }
    if (department && department !== 'All') {
      mongoFilter.department = department;
    }
    if (semester && semester !== 'All') {
      mongoFilter.semester = parseInt(semester, 10);
    }
    if (tags && tags.length > 0) {
      mongoFilter.tags = { $in: Array.isArray(tags) ? tags : [tags] };
    }

    // 1. Fetch candidate pool matching general filters or keywords
    let candidateQuery = { ...mongoFilter };
    if (query && query.trim()) {
      const regex = new RegExp(query.trim(), 'i');
      candidateQuery.$or = [
        { title: regex },
        { description: regex },
        { courseCode: regex },
        { courseTitle: regex },
        { tags: regex }
      ];
    }

    const candidateNotes = await Note.find(candidateQuery)
      .populate('author', 'name university avatar')
      .lean();

    // If no query string, return sorted by upvotes and recency
    if (!query || !query.trim()) {
      return candidateNotes
        .sort((a, b) => (b.upvotesCount || 0) - (a.upvotesCount || 0) || new Date(b.createdAt) - new Date(a.createdAt))
        .slice(0, limit);
    }

    // 2. Perform Semantic Vector Ranking
    const queryEmbedding = await generateEmbedding(query);
    const scoredNotes = candidateNotes.map((note) => {
      let semanticScore = 0;
      if (note.embedding && note.embedding.length > 0) {
        semanticScore = cosineSimilarity(queryEmbedding, note.embedding);
      }

      // Keyword match boost
      let lexicalBoost = 0;
      const lowerQuery = query.toLowerCase();
      if (note.title.toLowerCase().includes(lowerQuery)) lexicalBoost += 0.4;
      if (note.courseCode.toLowerCase().includes(lowerQuery)) lexicalBoost += 0.3;
      if (note.tags?.some((t) => t.toLowerCase().includes(lowerQuery))) lexicalBoost += 0.2;

      const combinedScore = semanticScore * 0.6 + lexicalBoost * 0.4;

      return {
        ...note,
        relevanceScore: Number(combinedScore.toFixed(3)),
        semanticMatch: Number(semanticScore.toFixed(3))
      };
    });

    // 3. Sort by combined relevance score descending
    scoredNotes.sort((a, b) => b.relevanceScore - a.relevanceScore);
    return scoredNotes.slice(0, limit);
  } catch (error) {
    console.error(`[SearchService] Hybrid search failed: ${error.message}`);
    // Fallback to basic DB query
    return await Note.find({ isApproved: true })
      .populate('author', 'name university avatar')
      .limit(limit);
  }
};
