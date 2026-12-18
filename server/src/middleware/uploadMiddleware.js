import multer from 'multer';
import path from 'path';
import fs from 'fs';
import os from 'os';
import { HttpError } from '../utils/validate.js';

// Use os.tmpdir() for serverless / read-only filesystem compatibility.
// Files here are TEMPORARY: the note controller removes them after processing.
export const UPLOAD_DIR = path.join(os.tmpdir(), 'studysync_uploads');
try {
  if (!fs.existsSync(UPLOAD_DIR)) {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  }
} catch (e) {
  console.warn(`[UploadMiddleware Notice] Temp dir: ${e.message}`);
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, UPLOAD_DIR);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${file.fieldname}-${uniqueSuffix}${ext}`);
  }
});

// A file is accepted only if BOTH its (final) extension and its declared MIME type
// are on the allowlist AND belong together. The MIME type is client-declared, so this is a
// first line of defence, not content sniffing (see README security notes).
const ALLOWED_TYPES = {
  '.pdf': ['application/pdf'],
  '.doc': ['application/msword'],
  '.docx': ['application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
  '.ppt': ['application/vnd.ms-powerpoint'],
  '.pptx': ['application/vnd.openxmlformats-officedocument.presentationml.presentation'],
  '.txt': ['text/plain'],
  '.md': ['text/markdown', 'text/x-markdown'],
  '.png': ['image/png'],
  '.jpg': ['image/jpeg'],
  '.jpeg': ['image/jpeg'],
  '.webp': ['image/webp']
};

export const isAllowedUpload = (originalName, mimetype) => {
  const ext = path.extname(originalName || '').toLowerCase();
  return Object.hasOwn(ALLOWED_TYPES, ext) && ALLOWED_TYPES[ext].includes(mimetype);
};

const fileFilter = (req, file, cb) => {
  if (isAllowedUpload(file.originalname, file.mimetype)) {
    return cb(null, true);
  }
  cb(new HttpError(400, 'Invalid file type! Allowed formats: PDF, DOC/DOCX, PPT/PPTX, TXT, Markdown, PNG/JPG/WEBP.'));
};

export const upload = multer({
  storage,
  limits: { fileSize: parseInt(process.env.MAX_FILE_SIZE || '15728640', 10) }, // 15MB limit
  fileFilter
});

/** Best-effort removal of a temp upload; never throws. */
export const removeTempFile = async (file) => {
  if (!file?.path) return;
  try {
    await fs.promises.unlink(file.path);
  } catch (err) {
    if (err.code !== 'ENOENT') {
      console.warn(`[UploadMiddleware] Could not remove temp file ${file.path}: ${err.message}`);
    }
  }
};
