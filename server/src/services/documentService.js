import fs from 'fs';
import path from 'path';

export const extractTextFromFile = async (filePath, fileType) => {
  try {
    if (!fs.existsSync(filePath)) {
      return '';
    }

    const ext = path.extname(filePath).toLowerCase();

    // PDF extraction (dynamically loaded on demand to prevent serverless cold-start issues)
    if (ext === '.pdf' || fileType === 'pdf') {
      const dataBuffer = fs.readFileSync(filePath);
      try {
        const pdfModule = await import('pdf-parse/lib/pdf-parse.js');
        const pdf = pdfModule.default || pdfModule;
        const pdfData = await pdf(dataBuffer);
        return pdfData.text ? pdfData.text.trim() : '';
      } catch (pdfErr) {
        console.warn(`[DocumentService] PDF parser fallback: ${pdfErr.message}`);
        return '';
      }
    }

    // Text / Markdown extraction
    if (['.txt', '.md', '.markdown', '.json', '.js', '.py', '.cpp', '.java'].includes(ext)) {
      const content = fs.readFileSync(filePath, 'utf-8');
      return content.trim();
    }

    return '';
  } catch (error) {
    console.warn(`[DocumentService] Text extraction warning for ${filePath}: ${error.message}`);
    return '';
  }
};
