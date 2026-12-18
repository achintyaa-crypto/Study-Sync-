// Vercel serverless entry point (see vercel.json rewrites). The Express app
// connects to MongoDB itself (cached across invocations) and returns 503 if it cannot.
import app from '../server/src/app.js';

export default app;
