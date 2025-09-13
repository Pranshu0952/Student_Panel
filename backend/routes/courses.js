const express = require('express');
const { auth, authorize } = require('../middleware/auth');
const Course = require('../models/Course');
const User = require('../models/User');
const { body, validationResult } = require('express-validator');

const router = express.Router();

// @route   GET /api/courses
// @desc    Get all courses with filtering and pagination
// @access  Private
router.get('/', auth, async (req, res) => {
  try {
    const { 
      page = 1, 
      limit = 10, 
      semester, 
      year, 
      department, 
      search,
      professorId 
    } = req.query;

    let query = { isActive: true };

    if (semester) query.semester = semester;
    if (year) query.year = parseInt(year);
    if (department) query.department = new RegExp(department, 'i');
    if (professorId) query.professor = professorId;
    if (search) {
      query.$or = [
        { courseCode: new RegExp(search, 'i') },
        { courseName: new RegExp(search, 'i') },
        { description: new RegExp(search, 'i') }
      ];
    }

    const courses = await Course.find(query)
      .populate('professor', 'firstName lastName email officeLocation officeHours')
      .populate('prerequisites', 'courseCode courseName')
      .sort({ courseCode: 1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Course.countDocuments(query);

    res.json({
      courses,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total
    });
  } catch (error) {
    console.error('Get courses error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/courses/:id
// @desc    Get single course by ID
// @access  Private
router.get('/:id', auth, async (req, res) => {
  try {
    const course = await Course.findById(req.params.id)
      .populate('professor', 'firstName lastName email officeLocation officeHours')
      .populate('prerequisites', 'courseCode courseName')
      .populate('enrolledStudents', 'firstName lastName studentId email');

    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }

    res.json({ course });
  } catch (error) {
    console.error('Get course error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/courses
// @desc    Create new course
// @access  Private (Professor/Admin only)
router.post('/', auth, authorize('professor', 'admin'), [
  body('courseCode').trim().notEmpty().withMessage('Course code is required'),
  body('courseName').trim().notEmpty().withMessage('Course name is required'),
  body('credits').isInt({ min: 1, max: 6 }).withMessage('Credits must be between 1 and 6'),
  body('department').trim().notEmpty().withMessage('Department is required'),
  body('semester').isIn(['fall', 'spring', 'summer']).withMessage('Invalid semester'),
  body('year').isInt({ min: 2020 }).withMessage('Year must be 2020 or later'),
  body('schedule.days').isArray({ min: 1 }).withMessage('At least one day is required'),
  body('schedule.startTime').notEmpty().withMessage('Start time is required'),
  body('schedule.endTime').notEmpty().withMessage('End time is required'),
  body('schedule.location').trim().notEmpty().withMessage('Location is required'),
  body('capacity').isInt({ min: 1 }).withMessage('Capacity must be at least 1')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        message: 'Validation failed', 
        errors: errors.array() 
      });
    }

    const courseData = {
      ...req.body,
      professor: req.user.role === 'professor' ? req.user._id : req.body.professor
    };

    const course = new Course(courseData);
    await course.save();

    await course.populate('professor', 'firstName lastName email officeLocation officeHours');

    res.status(201).json({
      message: 'Course created successfully',
      course
    });
  } catch (error) {
    console.error('Create course error:', error);
    if (error.code === 11000) {
      return res.status(400).json({ message: 'Course code already exists' });
    }
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   PUT /api/courses/:id
// @desc    Update course
// @access  Private (Professor/Admin only)
router.put('/:id', auth, authorize('professor', 'admin'), async (req, res) => {
  try {
    const course = await Course.findById(req.params.id);
    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }

    // Check if professor owns the course (unless admin)
    if (req.user.role === 'professor' && course.professor.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to update this course' });
    }

    const allowedUpdates = [
      'courseName', 'description', 'credits', 'department', 'semester', 'year',
      'schedule', 'capacity', 'prerequisites', 'isActive'
    ];

    allowedUpdates.forEach(field => {
      if (req.body[field] !== undefined) {
        course[field] = req.body[field];
      }
    });

    await course.save();
    await course.populate('professor', 'firstName lastName email officeLocation officeHours');

    res.json({
      message: 'Course updated successfully',
      course
    });
  } catch (error) {
    console.error('Update course error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   DELETE /api/courses/:id
// @desc    Delete course
// @access  Private (Admin only)
router.delete('/:id', auth, authorize('admin'), async (req, res) => {
  try {
    const course = await Course.findById(req.params.id);
    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }

    // Check if course has enrolled students
    if (course.enrolledStudents.length > 0) {
      return res.status(400).json({ 
        message: 'Cannot delete course with enrolled students' 
      });
    }

    await Course.findByIdAndDelete(req.params.id);

    res.json({ message: 'Course deleted successfully' });
  } catch (error) {
    console.error('Delete course error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/courses/:id/enroll
// @desc    Enroll student in course
// @access  Private (Student only)
router.post('/:id/enroll', auth, authorize('student'), async (req, res) => {
  try {
    const course = await Course.findById(req.params.id);
    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }

    if (!course.isActive) {
      return res.status(400).json({ message: 'Course is not active' });
    }

    if (course.isFull()) {
      return res.status(400).json({ message: 'Course is full' });
    }

    if (course.isStudentEnrolled(req.user._id)) {
      return res.status(400).json({ message: 'Already enrolled in this course' });
    }

    // Check prerequisites
    if (course.prerequisites.length > 0) {
      const studentCourses = await Course.find({
        enrolledStudents: req.user._id,
        _id: { $in: course.prerequisites }
      });

      if (studentCourses.length !== course.prerequisites.length) {
        return res.status(400).json({ 
          message: 'Prerequisites not met' 
        });
      }
    }

    course.enrolledStudents.push(req.user._id);
    await course.save();

    res.json({ message: 'Successfully enrolled in course' });
  } catch (error) {
    console.error('Enroll error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/courses/:id/drop
// @desc    Drop student from course
// @access  Private (Student only)
router.post('/:id/drop', auth, authorize('student'), async (req, res) => {
  try {
    const course = await Course.findById(req.params.id);
    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }

    if (!course.isStudentEnrolled(req.user._id)) {
      return res.status(400).json({ message: 'Not enrolled in this course' });
    }

    course.enrolledStudents = course.enrolledStudents.filter(
      studentId => studentId.toString() !== req.user._id.toString()
    );
    await course.save();

    res.json({ message: 'Successfully dropped from course' });
  } catch (error) {
    console.error('Drop course error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/courses/:id/students
// @desc    Get enrolled students for a course
// @access  Private (Professor/Admin only)
router.get('/:id/students', auth, authorize('professor', 'admin'), async (req, res) => {
  try {
    const course = await Course.findById(req.params.id)
      .populate('enrolledStudents', 'firstName lastName studentId email phone');

    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }

    // Check if professor owns the course (unless admin)
    if (req.user.role === 'professor' && course.professor.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to view this course students' });
    }

    res.json({ students: course.enrolledStudents });
  } catch (error) {
    console.error('Get course students error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/courses/:id/materials
// @desc    Upload course material
// @access  Private (Professor/Admin only)
router.post('/:id/materials', auth, authorize('professor', 'admin'), [
  body('title').trim().notEmpty().withMessage('Title is required'),
  body('fileUrl').notEmpty().withMessage('File URL is required'),
  body('fileType').notEmpty().withMessage('File type is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        message: 'Validation failed', 
        errors: errors.array() 
      });
    }

    const course = await Course.findById(req.params.id);
    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }

    // Check if professor owns the course (unless admin)
    if (req.user.role === 'professor' && course.professor.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to upload materials for this course' });
    }

    const material = {
      title: req.body.title,
      description: req.body.description || '',
      fileUrl: req.body.fileUrl,
      fileType: req.body.fileType,
      uploadedBy: req.user._id
    };

    course.courseMaterials.push(material);
    await course.save();

    res.json({
      message: 'Course material uploaded successfully',
      material
    });
  } catch (error) {
    console.error('Upload material error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/courses/:id/announcements
// @desc    Create course announcement
// @access  Private (Professor/Admin only)
router.post('/:id/announcements', auth, authorize('professor', 'admin'), [
  body('title').trim().notEmpty().withMessage('Title is required'),
  body('content').trim().notEmpty().withMessage('Content is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        message: 'Validation failed', 
        errors: errors.array() 
      });
    }

    const course = await Course.findById(req.params.id);
    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }

    // Check if professor owns the course (unless admin)
    if (req.user.role === 'professor' && course.professor.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to create announcements for this course' });
    }

    const announcement = {
      title: req.body.title,
      content: req.body.content,
      createdBy: req.user._id,
      isImportant: req.body.isImportant || false
    };

    course.announcements.push(announcement);
    await course.save();

    res.json({
      message: 'Announcement created successfully',
      announcement
    });
  } catch (error) {
    console.error('Create announcement error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;


