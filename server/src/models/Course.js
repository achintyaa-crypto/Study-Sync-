import mongoose from 'mongoose';

const courseSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: [true, 'Course code is required (e.g. CS101, ME202)'],
      unique: true,
      uppercase: true,
      trim: true
    },
    title: {
      type: String,
      required: [true, 'Course title is required'],
      trim: true
    },
    department: {
      type: String,
      required: [true, 'Department is required'],
      trim: true
    },
    semester: {
      type: Number,
      min: 1,
      max: 10,
      default: 1
    },
    description: {
      type: String,
      trim: true
    },
    credits: {
      type: Number,
      default: 4
    },
    icon: {
      type: String,
      default: 'BookOpen'
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  },
  {
    timestamps: true
  }
);

const Course = mongoose.models.Course || mongoose.model('Course', courseSchema);
export default Course;
