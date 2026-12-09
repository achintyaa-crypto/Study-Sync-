import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { sendWelcomeEmail, sendNewsletterConfirmation } from '../services/emailService.js';

const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('JWT_SECRET must be set in production');
    }
    return 'studysync_dev_only_insecure_secret';
  }
  return secret;
};

// Helper to sign JWT
const sendTokenResponse = (user, statusCode, res) => {
  const token = jwt.sign(
    { id: user._id, role: user.role },
    getJwtSecret(),
    { expiresIn: process.env.JWT_EXPIRE || '7d' }
  );

  res.status(statusCode).json({
    success: true,
    token,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      university: user.university,
      major: user.major,
      avatar: user.avatar,
      streakDays: user.streakDays,
      reputationPoints: user.reputationPoints,
      bookmarkedNotes: user.bookmarkedNotes
    }
  });
};

// @desc    Register new user
// @route   POST /api/auth/register
export const register = async (req, res, next) => {
  try {
    const { name, email, password, university, major, role } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide all required fields (name, email, password)'
      });
    }

    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'An account with this email address already exists. Please log in instead.'
      });
    }

    const user = await User.create({
      name,
      email: email.toLowerCase(),
      password,
      university: university || 'IIT Roorkee',
      major: major || 'Computer Science',
      role: role && ['student', 'contributor', 'moderator'].includes(role) ? role : 'student'
    });

    // Send asynchronous welcome email
    sendWelcomeEmail(user.email, user.name).catch((err) =>
      console.warn(`[Email] Non-blocking welcome error: ${err.message}`)
    );

    sendTokenResponse(user, 201, res);
  } catch (error) {
    next(error);
  }
};

// @desc    Subscribe to newsletter & email study drop
// @route   POST /api/auth/newsletter
export const subscribeNewsletter = async (req, res, next) => {
  try {
    const { email } = req.body;
    if (!email || !email.includes('@')) {
      return res.status(400).json({ success: false, message: 'Please provide a valid email' });
    }

    sendNewsletterConfirmation(email.toLowerCase()).catch((err) =>
      console.warn(`[Email] Non-blocking newsletter error: ${err.message}`)
    );

    res.status(200).json({
      success: true,
      message: 'Subscribed successfully! Check your inbox for the Study Starter Kit.'
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Login user
// @route   POST /api/auth/login
export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide email and password'
      });
    }

    const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials. User not found.'
      });
    }

    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    // Update streak on login
    const today = new Date().setHours(0, 0, 0, 0);
    const lastActive = new Date(user.lastActiveDate).setHours(0, 0, 0, 0);
    const oneDay = 24 * 60 * 60 * 1000;

    if (today - lastActive === oneDay) {
      user.streakDays += 1;
    } else if (today - lastActive > oneDay) {
      user.streakDays = 1;
    }
    user.lastActiveDate = new Date();
    await user.save({ validateBeforeSave: false });

    sendTokenResponse(user, 200, res);
  } catch (error) {
    next(error);
  }
};

// @desc    Get current user profile
// @route   GET /api/auth/me
export const getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).populate('bookmarkedNotes', 'title courseCode fileType upvotesCount');
    res.status(200).json({
      success: true,
      user
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update profile
// @route   PUT /api/auth/profile
export const updateProfile = async (req, res, next) => {
  try {
    const { name, university, major, avatar } = req.body;
    const user = await User.findById(req.user.id);

    if (name) user.name = name;
    if (university) user.university = university;
    if (major) user.major = major;
    if (avatar) user.avatar = avatar;

    await user.save();

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      user
    });
  } catch (error) {
    next(error);
  }
};
