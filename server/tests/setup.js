// Imported FIRST by every test file (ES module imports run in order), so these
// variables are in place before the app modules read the environment.
// dotenv never overrides variables that are already defined, so a developer's
// server/.env cannot leak real credentials (Cloudinary, SMTP, Hugging Face) into tests.
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret-for-the-studysync-test-suite';
process.env.CLIENT_URL = 'https://app.example.test,https://second.example.test';

// No outbound services in tests.
for (const name of [
  'HUGGINGFACE_API_KEY',
  'CLOUDINARY_URL',
  'CLOUDINARY_CLOUD_NAME',
  'CLOUDINARY_API_KEY',
  'CLOUDINARY_API_SECRET',
  'SMTP_USER',
  'SMTP_PASS'
]) {
  process.env[name] = '';
}

// The shared app instance should not trip rate limits during the suite;
// tests that exercise limiting build their own app with createApp({ rateLimits }).
for (const name of ['RATE_LIMIT_MAX', 'LOGIN_RATE_LIMIT_MAX', 'REGISTER_RATE_LIMIT_MAX', 'NEWSLETTER_RATE_LIMIT_MAX']) {
  process.env[name] = '1000000';
}
