import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import { sendWelcomeEmail, sendNewsletterConfirmation } from '../services/emailService.js';
import { getJwtSecret } from '../config/env.js';
import { isEmail, isNonEmptyString, isObjectId } from '../utils/validate.js';

const INVALID_CREDENTIALS = 'Invalid email or password';
const ROLES = ['student', 'contributor', 'moderator', 'admin'];

// Used to burn the same bcrypt time when the email is unknown, so response time
// does not reveal which emails are registered.
let dummyHash;
const getDummyHash = () => (dummyHash ??= bcrypt.hashSync('studysync-dummy-password', 10));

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
    // NOTE: `role` from the body is deliberately ignored. Every self-registered
    // account is a plain 'student'; roles are changed only via PATCH /api/auth/users/:id/role (admin).
    const { name, email, password, university, major } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide all required fields (name, email, password)'
      });
    }
    if (!isNonEmptyString(name, 60) || !isEmail(email) || typeof password !== 'string') {
      return res.status(400).json({ success: false, message: 'Please provide a valid name and email address' });
    }
    if (password.length < 6 || password.length > 72) {
      return res.status(400).json({ success: false, message: 'Password must be between 6 and 72 characters' });
    }
    for (const [label, value] of [['university', university], ['major', major]]) {
      if (value !== undefined && !isNonEmptyString(value, 100)) {
        return res.status(400).json({ success: false, message: `Invalid ${label}` });
      }
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'An account with this email address already exists. Please log in instead.'
      });
    }

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      university: university || 'IIT Roorkee',
      major: major || 'Computer Science',
      role: 'student'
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
    if (!isEmail(email)) {
      return res.status(400).json({ success: false, message: 'Please provide a valid email' });
    }

    sendNewsletterConfirmation(email.trim().toLowerCase()).catch((err) =>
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
    // Non-string values (e.g. { "$ne": null }) can never be valid credentials.
    if (typeof email !== 'string' || typeof password !== 'string') {
      return res.status(401).json({ success: false, message: INVALID_CREDENTIALS });
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+password');
    // Same message (and similar timing) for unknown user and wrong password.
    const isMatch = user
      ? await user.matchPassword(password)
      : (await bcrypt.compare(password, getDummyHash()), false);
    if (!user || !isMatch) {
      return res.status(401).json({ success: false, message: INVALID_CREDENTIALS });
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
    for (const [label, value, max] of [['name', name, 60], ['university', university, 100], ['major', major, 100]]) {
      if (value !== undefined && !isNonEmptyString(value, max)) {
        return res.status(400).json({ success: false, message: `Invalid ${label}` });
      }
    }
    if (avatar !== undefined && !(typeof avatar === 'string' && /^https?:\/\//i.test(avatar) && avatar.length <= 500)) {
      return res.status(400).json({ success: false, message: 'Avatar must be an http(s) URL (max 500 characters)' });
    }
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

// @desc    Change a user's role (admin only). Self-registration can never grant a role.
// @route   PATCH /api/auth/users/:id/role
export const updateUserRole = async (req, res, next) => {
  try {
    const { role } = req.body;
    if (!isObjectId(req.params.id)) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    if (typeof role !== 'string' || !ROLES.includes(role)) {
      return res.status(400).json({ success: false, message: `Role must be one of: ${ROLES.join(', ')}` });
    }
    if (String(req.params.id).toLowerCase() === String(req.user.id).toLowerCase()) {
      return res.status(400).json({ success: false, message: 'Admins cannot change their own role' });
    }

    const target = await User.findById(req.params.id).select('role');
    if (!target) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    // Never leave the system without an admin.
    if (target.role === 'admin' && role !== 'admin' && (await User.countDocuments({ role: 'admin' })) <= 1) {
      return res.status(400).json({ success: false, message: 'Cannot demote the last admin' });
    }
    const user = await User.findByIdAndUpdate(req.params.id, { role }, { new: true, runValidators: true });
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    res.status(200).json({
      success: true,
      message: 'User role updated',
      user: { id: user._id, name: user.name, email: user.email, role: user.role }
    });
  } catch (error) {
    next(error);
  }
};
