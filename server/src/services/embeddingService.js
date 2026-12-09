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
 * Generate dense semantic embedding vector for a given text
 */
export const generateEmbedding = async (text) => {
  const cleanText = (text || '').trim().slice(0, 1000);
  if (!cleanText) {
    return generateFallbackEmbedding('');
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
        return response.data;
      } else if (Array.isArray(response.data) && Array.isArray(response.data[0])) {
        return response.data[0];
      }
    } catch (error) {
      console.warn(`[EmbeddingService] HF API fallback invoked: ${error.response?.data?.error || error.message}`);
    }
  }

  return generateFallbackEmbedding(cleanText);
};

/**
 * Compute Cosine Similarity between two vectors
 */
export const cosineSimilarity = (vecA, vecB) => {
  if (!vecA || !vecB || vecA.length === 0 || vecB.length === 0) return 0;
  const length = Math.min(vecA.length, vecB.length);

  let dotProduct = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < length; i++) {
    dotProduct += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }

  if (normA === 0 || normB === 0) return 0;
  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
};
