import nodemailer from 'nodemailer';
import dotenv from 'dotenv';
dotenv.config();

// Create reusable transporter object using SMTP transport
const createTransporter = () => {
  const host = process.env.SMTP_HOST || 'smtp.gmail.com';
  const port = parseInt(process.env.SMTP_PORT || '587', 10);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!user || !pass) {
    return null;
  }

  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: {
      user,
      pass
    }
  });
};

/**
 * Base responsive email template
 */
const renderEmailLayout = (title, bodyContent) => `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
  <style>
    body { margin: 0; padding: 0; font-family: 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #0B0F19; color: #F8FAFC; }
    .wrapper { width: 100%; max-width: 600px; margin: 20px auto; background-color: #111827; border-radius: 16px; border: 1px solid rgba(255,255,255,0.1); overflow: hidden; }
    .header { background: linear-gradient(135deg, #6366F1 0%, #8B5CF6 50%, #06B6D4 100%); padding: 32px 24px; text-align: center; }
    .header h1 { margin: 0; color: #FFFFFF; font-size: 26px; font-weight: 800; }
    .content { padding: 32px 24px; line-height: 1.6; font-size: 15px; color: #CBD5E1; }
    .content h2 { color: #FFFFFF; font-size: 20px; margin-top: 0; }
    .btn { display: inline-block; padding: 12px 28px; background: linear-gradient(135deg, #6366F1, #8B5CF6); color: #FFFFFF !important; text-decoration: none; border-radius: 9999px; font-weight: 600; margin: 20px 0; }
    .card { background-color: #1F2937; border-radius: 12px; padding: 18px; margin: 16px 0; border: 1px solid rgba(255,255,255,0.06); }
    .footer { text-align: center; padding: 20px; font-size: 12px; color: #64748B; border-top: 1px solid rgba(255,255,255,0.06); }
  </style>
</head>
<body>
  <div class="wrapper">
    <div class="header">
      <h1>StudySync</h1>
      <p style="margin: 6px 0 0; color: rgba(255,255,255,0.9); font-size: 14px;">Seamless Learning for Brighter Futures</p>
    </div>
    <div class="content">
      ${bodyContent}
    </div>
    <div class="footer">
      <p>© ${new Date().getFullYear()} StudySync Platform. All rights reserved.</p>
      <p>Empowering students with AI semantic search, flashcards & focus tools.</p>
    </div>
  </div>
</body>
</html>
`;

/**
 * Send Welcome Email on Registration
 */
export const sendWelcomeEmail = async (email, name) => {
  try {
    const transporter = createTransporter();
    if (!transporter) {
      console.log(`[Email] Skipping email to ${email} (SMTP not configured)`);
      return;
    }

    const html = renderEmailLayout(
      'Welcome to StudySync!',
      `
      <h2>Welcome aboard, ${name}! 🎓</h2>
      <p>Your StudySync account is now active and ready to supercharge your academic workflow.</p>
      
      <div class="card">
        <h3 style="color: #6366F1; margin-top: 0;">What you can do right now:</h3>
        <ul style="margin: 0; padding-left: 20px;">
          <li><strong>Explore Resource Vault</strong>: Search peer notes and exam cheat-sheets with AI Semantic Search.</li>
          <li><strong>Launch Pomodoro Focus</strong>: Study with Web Audio synthesized rain, lofi, and coffee shop soundscapes.</li>
          <li><strong>Master Formulas</strong>: Train with 3D Spaced Repetition flashcards.</li>
          <li><strong>Chat with SyncAI</strong>: Get instant concept breakdowns 24/7.</li>
        </ul>
      </div>

      <center>
        <a href="${process.env.CLIENT_URL || 'http://localhost:5173'}/dashboard" class="btn">Open Your Dashboard</a>
      </center>
      `
    );

    await transporter.sendMail({
      from: process.env.EMAIL_FROM || '"StudySync" <no-reply@studysync.edu>',
      to: email,
      subject: 'Welcome to StudySync — Your Academic Workspace is Ready!',
      html
    });

    console.log(`[Email] Welcome email successfully sent to ${email}`);
  } catch (error) {
    console.warn(`[Email Warning] Could not send welcome email: ${error.message}`);
  }
};

/**
 * Send Newsletter Confirmation Email
 */
export const sendNewsletterConfirmation = async (email) => {
  try {
    const transporter = createTransporter();
    if (!transporter) return;

    const html = renderEmailLayout(
      'StudySync Weekly Kit',
      `
      <h2>You're Subscribed! 🎉</h2>
      <p>Thank you for joining the StudySync student community. Here is your free Study Starter Kit.</p>
      
      <div class="card">
        <h3 style="color: #10B981; margin-top: 0;">⚡ Top 3 Exam Productivity Rules:</h3>
        <p>1. <strong>Spaced Retrieval</strong>: Review difficult formulas at 1, 3, and 7-day intervals.</p>
        <p>2. <strong>Feynman Method</strong>: Explain topics in plain English before writing code or derivations.</p>
        <p>3. <strong>25/5 Pomodoro</strong>: Maintain pure focus blocks without multitasking.</p>
      </div>

      <center>
        <a href="${process.env.CLIENT_URL || 'http://localhost:5173'}/study-hub" class="btn">Launch Study Hub</a>
      </center>
      `
    );

    await transporter.sendMail({
      from: process.env.EMAIL_FROM || '"StudySync" <no-reply@studysync.edu>',
      to: email,
      subject: 'StudySync Starter Kit & Weekly Exam Drop 🚀',
      html
    });

    console.log(`[Email] Newsletter confirmation sent to ${email}`);
  } catch (error) {
    console.warn(`[Email Warning] Newsletter email failed: ${error.message}`);
  }
};
