import mongoose from 'mongoose';

// The in-flight / settled connection promise is cached at module level so that
// concurrent requests in a (serverless) instance share one connection attempt.
let connectPromise = null;

// If the connection drops, forget the settled promise so the next request reconnects.
mongoose.connection.on('disconnected', () => {
  connectPromise = null;
});

/**
 * Connect to MongoDB (idempotent). Errors are NOT swallowed: on failure the
 * cached promise is cleared and the error is thrown, so the caller decides what to
 * do and the next call simply tries again (no backoff).
 */
export const connectDB = async () => {
  if (mongoose.connection.readyState === 1) {
    return mongoose;
  }

  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error('MONGODB_URI is not set');
  }

  if (!connectPromise) {
    connectPromise = mongoose
      .connect(uri, {
        bufferCommands: false,
        serverSelectionTimeoutMS: parseInt(process.env.MONGODB_TIMEOUT_MS || '5000', 10)
      })
      .then((instance) => {
        console.log(`[Database] MongoDB Connected: ${instance.connection.host}`);
        return instance;
      })
      .catch((error) => {
        connectPromise = null;
        console.error(`[Database Error] Connection failed: ${error.message}`);
        throw error;
      });
  }

  return connectPromise;
};
