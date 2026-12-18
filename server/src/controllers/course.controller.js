import Course from '../models/Course.js';
import Note from '../models/Note.js';
import { isNonEmptyString } from '../utils/validate.js';

// @desc    Get all courses with notes count
// @route   GET /api/courses
export const getCourses = async (req, res, next) => {
  try {
    const courses = await Course.find().sort({ code: 1 }).lean();

    // Aggregate notes count per course
    const notesCounts = await Note.aggregate([
      { $match: { isApproved: true } },
      { $group: { _id: '$courseCode', count: { $sum: 1 } } }
    ]);

    const countMap = {};
    notesCounts.forEach((item) => {
      countMap[item._id] = item.count;
    });

    const coursesWithCount = courses.map((course) => ({
      ...course,
      resourcesCount: countMap[course.code] || 0
    }));

    res.status(200).json({
      success: true,
      count: coursesWithCount.length,
      courses: coursesWithCount
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create new course
// @route   POST /api/courses
export const createCourse = async (req, res, next) => {
  try {
    const { code, title, department, semester, description, credits } = req.body;

    if (!code || !title || !department) {
      return res.status(400).json({
        success: false,
        message: 'Code, title, and department are required'
      });
    }

    if (!isNonEmptyString(code, 20) || !isNonEmptyString(title, 200) || !isNonEmptyString(department, 100)) {
      return res.status(400).json({ success: false, message: 'Invalid code, title or department' });
    }

    const existingCourse = await Course.findOne({ code: code.toUpperCase() });
    if (existingCourse) {
      return res.status(400).json({
        success: false,
        message: `Course with code '${code.toUpperCase()}' already exists`
      });
    }

    const course = await Course.create({
      code: code.toUpperCase(),
      title,
      department,
      semester: semester || 1,
      description: description || '',
      credits: credits || 4,
      createdBy: req.user ? req.user.id : null
    });

    res.status(201).json({
      success: true,
      message: 'Course added to catalog',
      course
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single course by code with its resources
// @route   GET /api/courses/:code
export const getCourseByCode = async (req, res, next) => {
  try {
    const course = await Course.findOne({ code: req.params.code.toUpperCase() }).lean();
    if (!course) {
      return res.status(404).json({ success: false, message: 'Course not found' });
    }

    const notes = await Note.find({ courseCode: req.params.code.toUpperCase(), isApproved: true })
      .select('-embedding -content')
      .populate('author', 'name university avatar')
      .sort({ upvotesCount: -1 })
      .limit(50)
      .lean();

    res.status(200).json({
      success: true,
      course: {
        ...course,
        resources: notes
      }
    });
  } catch (error) {
    next(error);
  }
};
