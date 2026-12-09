import mongoose from 'mongoose';

let cachedConn = null;
let cachedPromise = null;

export const connectDB = async () => {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.warn('[Database] MONGODB_URI not provided');
    return null;
  }

  if (cachedConn && mongoose.connection.readyState === 1) {
    return cachedConn;
  }

  if (!cachedPromise) {
    const opts = {
      bufferCommands: false,
      serverSelectionTimeoutMS: 5000,
    };
    cachedPromise = mongoose.connect(uri, opts).then((mongooseInstance) => {
      console.log(`[Database] MongoDB Connected: ${mongooseInstance.connection.host}`);
      return mongooseInstance;
    });
  }

  try {
    cachedConn = await cachedPromise;
  } catch (error) {
    cachedPromise = null;
    console.error(`[Database Error] Connection failed: ${error.message}`);
  }

  return cachedConn;
};
