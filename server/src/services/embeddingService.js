import axios from 'axios';

// Deterministic fallback vector generator (128 dimensions)
const generateFallbackEmbedding = (text) => {
  const dim = 128;
  const vector = new Array(dim).fill(0);
  if (!text) return vector;

  const words = text.toLowerCase().replace(/[^a-z0-9\s]/g, '').split(/\s+/).filter(Boolean);
  if (words.length === 0) return vector;

  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    let hash = 0;
    for (let j = 0; j < word.length; j++) {
      hash = (hash << 5) - hash + word.charCodeAt(j);
      hash |= 0;
    }
    const index = Math.abs(hash) % dim;
    vector[index] += 1;
  }

  // L2 normalize
  const norm = Math.sqrt(vector.reduce((acc, val) => acc + val * val, 0));
  if (norm > 0) {
    for (let i = 0; i < dim; i++) {
      vector[i] /= norm;
    }
  }

  return vector;
};

/**
 * Generate an embedding and report where it came from.
 *   source 'huggingface' -> real sentence embedding (384 dims for all-MiniLM-L6-v2)
 *   source 'fallback'    -> deterministic 128-dim hashed bag-of-words (NOT semantic)
 * The two kinds have different dimensions and different meaning, so they must never be
 * compared with each other. Callers should check `source` / vector length.
 */
export const generateEmbeddingDetailed = async (text) => {
  const cleanText = (text || '').trim().slice(0, 1000);
  if (!cleanText) {
    return { vector: generateFallbackEmbedding(''), source: 'fallback' };
  }

  const apiKey = process.env.HUGGINGFACE_API_KEY;
  const modelUrl =
    process.env.HUGGINGFACE_EMBEDDING_URL ||
    'https://router.huggingface.co/hf-inference/models/sentence-transformers/all-MiniLM-L6-v2';

  if (apiKey && !apiKey.includes('your_huggingface')) {
    try {
      const response = await axios.post(
        modelUrl,
        { inputs: cleanText },
        {
          headers: {
            Authorization: `Bearer ${apiKey}`,
            'Content-Type': 'application/json'
          },
          timeout: 4000
        }
      );

      if (Array.isArray(response.data) && typeof response.data[0] === 'number') {
        return { vector: response.data, source: 'huggingface' };
      } else if (Array.isArray(response.data) && Array.isArray(response.data[0])) {
        return { vector: response.data[0], source: 'huggingface' };
      }
    } catch (error) {
      console.warn(`[EmbeddingService] HF API fallback invoked: ${error.response?.data?.error || error.message}`);
    }
  }

  return { vector: generateFallbackEmbedding(cleanText), source: 'fallback' };
};

/** Backwards compatible helper: just the vector. */
export const generateEmbedding = async (text) => (await generateEmbeddingDetailed(text)).vector;

/**
 * Compute cosine similarity between two vectors of the SAME dimension.
 * Empty/zero vectors give 0. A dimension mismatch throws instead of silently
 * truncating to the shorter vector (which produced meaningless scores).
 */
export const cosineSimilarity = (vecA, vecB) => {
  if (!vecA || !vecB || vecA.length === 0 || vecB.length === 0) return 0;
  if (vecA.length !== vecB.length) {
    throw new RangeError(`cosineSimilarity: dimension mismatch (${vecA.length} vs ${vecB.length})`);
  }

  let dotProduct = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < vecA.length; i++) {
    dotProduct += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }

  if (normA === 0 || normB === 0) return 0;
  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
};
