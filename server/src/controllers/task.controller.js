import Task from '../models/Task.js';
import { isNonEmptyString } from '../utils/validate.js';

const STATUSES = ['todo', 'in-progress', 'mastered'];
const PRIORITIES = ['low', 'normal', 'urgent'];

// Returns an error message for the first invalid field, or null. Only checks fields that are present.
const validateTaskFields = ({ title, description, status, priority, courseCode, dueDate }) => {
  if (title !== undefined && !isNonEmptyString(title, 120)) return 'Title must be a non-empty string of at most 120 characters';
  if (description !== undefined && (typeof description !== 'string' || description.length > 2000)) return 'Description must be a string of at most 2000 characters';
  if (status !== undefined && !STATUSES.includes(status)) return `Status must be one of: ${STATUSES.join(', ')}`;
  if (priority !== undefined && !PRIORITIES.includes(priority)) return `Priority must be one of: ${PRIORITIES.join(', ')}`;
  if (courseCode !== undefined && courseCode !== '' && !isNonEmptyString(courseCode, 20)) return 'Invalid courseCode';
  if (dueDate !== undefined && dueDate !== null && dueDate !== '' && Number.isNaN(new Date(dueDate).getTime())) return 'Invalid dueDate';
  return null;
};

// @desc    Get user's tasks
// @route   GET /api/tasks
export const getTasks = async (req, res, next) => {
  try {
    const tasks = await Task.find({ user: req.user.id }).sort({ createdAt: -1 });
    res.status(200).json({
      success: true,
      count: tasks.length,
      tasks
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create new task
// @route   POST /api/tasks
export const createTask = async (req, res, next) => {
  try {
    const { title, description, status, priority, courseCode, dueDate } = req.body;

    if (!title) {
      return res.status(400).json({ success: false, message: 'Task title is required' });
    }
    const invalid = validateTaskFields(req.body);
    if (invalid) {
      return res.status(400).json({ success: false, message: invalid });
    }

    const task = await Task.create({
      title,
      description: description || '',
      status: status || 'todo',
      priority: priority || 'normal',
      courseCode: courseCode ? courseCode.toUpperCase() : '',
      dueDate: dueDate || null,
      user: req.user.id
    });

    res.status(201).json({
      success: true,
      message: 'Study milestone created',
      task
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update task status / details
// @route   PUT /api/tasks/:id
export const updateTask = async (req, res, next) => {
  try {
    const { title, description, status, priority, dueDate } = req.body;
    const invalid = validateTaskFields({ title, description, status, priority, dueDate });
    if (invalid) {
      return res.status(400).json({ success: false, message: invalid });
    }
    let task = await Task.findById(req.params.id);

    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found' });
    }

    if (task.user.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    if (title) task.title = title;
    if (description !== undefined) task.description = description;
    if (status) task.status = status;
    if (priority) task.priority = priority;
    if (dueDate !== undefined) task.dueDate = dueDate;

    await task.save();

    res.status(200).json({
      success: true,
      message: 'Task updated',
      task
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete task
// @route   DELETE /api/tasks/:id
export const deleteTask = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found' });
    }

    if (task.user.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    await Task.findByIdAndDelete(req.params.id);

    res.status(200).json({
      success: true,
      message: 'Task removed'
    });
  } catch (error) {
    next(error);
  }
};
