import { v2 as cloudinary } from 'cloudinary';
import dotenv from 'dotenv';
dotenv.config();

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true
});

/**
 * Upload a local file to Cloudinary. Returns null when the upload fails or Cloudinary is
 * not configured; callers must treat null as "file not stored" (there is no local fallback).
 */
export const uploadToCloudinary = async (filePath, folder = 'studysync_resources') => {
  try {
    const result = await cloudinary.uploader.upload(filePath, {
      folder,
      resource_type: 'auto',
      use_filename: true,
      unique_filename: true,
    });
    return {
      url: result.secure_url,
      publicId: result.public_id,
      format: result.format,
      bytes: result.bytes
    };
  } catch (error) {
    console.error('[Cloudinary] Upload failed:', error.message);
    return null;
  }
};

export default cloudinary;
