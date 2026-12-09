import multer from 'multer';
import path from 'path';
import fs from 'fs';
import os from 'os';

// Use os.tmpdir() for serverless / read-only filesystem compatibility
const uploadDir = path.join(os.tmpdir(), 'studysync_uploads');
try {
  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }
} catch (e) {
  console.warn(`[UploadMiddleware Notice] Temp dir: ${e.message}`);
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname);
    cb(null, `${file.fieldname}-${uniqueSuffix}${ext}`);
  }
});

const fileFilter = (req, file, cb) => {
  const allowedExtensions = /pdf|doc|docx|ppt|pptx|txt|md|png|jpg|jpeg|webp/;
  const extname = allowedExtensions.test(path.extname(file.originalname).toLowerCase());
  const allowedMimetypes = [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'text/plain',
    'text/markdown',
    'image/png',
    'image/jpeg',
    'image/webp'
  ];
  const mimetype = allowedMimetypes.includes(file.mimetype) || extname;

  if (extname || mimetype) {
    return cb(null, true);
  } else {
    cb(new Error('Invalid file type! Allowed formats: PDF, DOCX, PPTX, TXT, Markdown, Images.'));
  }
};

export const upload = multer({
  storage,
  limits: { fileSize: parseInt(process.env.MAX_FILE_SIZE || '15728640', 10) }, // 15MB limit
  fileFilter
});
