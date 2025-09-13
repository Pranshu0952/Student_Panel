const express = require('express');
const { auth, authorize } = require('../middleware/auth');
const Assignment = require('../models/Assignment');
const Course = require('../models/Course');
const Grade = require('../models/Grade');
const { body, validationResult } = require('express-validator');

const router = express.Router();

// @route   GET /api/assignments
// @desc    Get assignments with filtering
// @access  Private
router.get('/', auth, async (req, res) => {
  try {
    const { 
      courseId, 
      professorId, 
      assignmentType, 
      status,
      page = 1,
      limit = 20
    } = req.query;

    let query = { isActive: true };

    if (courseId) query.course = courseId;
    if (professorId) query.createdBy = professorId;
    if (assignmentType) query.assignmentType = assignmentType;

    // For students, only show assignments from their enrolled courses
    if (req.user.role === 'student') {
      const enrolledCourses = await Course.find({
        enrolledStudents: req.user._id,
        isActive: true
      });
      const courseIds = enrolledCourses.map(course => course._id);
      query.course = { $in: courseIds };
    }

    const assignments = await Assignment.find(query)
      .populate('course', 'courseCode courseName semester year')
      .populate('createdBy', 'firstName lastName email')
      .sort({ dueDate: 1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    // Add submission status for students
    let assignmentsWithStatus = assignments;
    if (req.user.role === 'student') {
      assignmentsWithStatus = assignments.map(assignment => {
        const submission = assignment.getStudentSubmission(req.user._id);
        const isOverdue = assignment.isOverdue();
        const isSubmitted = !!submission;

        let assignmentStatus = 'pending';
        if (isSubmitted) {
          assignmentStatus = isOverdue ? 'submitted_late' : 'submitted';
        } else if (isOverdue) {
          assignmentStatus = 'overdue';
        }

        return {
          ...assignment.toObject(),
          status: assignmentStatus,
          submission: submission || null
        };
      });
    }

    // Filter by status if provided
    if (status) {
      assignmentsWithStatus = assignmentsWithStatus.filter(assignment => 
        assignment.status === status
      );
    }

    const total = await Assignment.countDocuments(query);

    res.json({
      assignments: assignmentsWithStatus,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total
    });
  } catch (error) {
    console.error('Get assignments error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/assignments/:id
// @desc    Get single assignment by ID
// @access  Private
router.get('/:id', auth, async (req, res) => {
  try {
    const assignment = await Assignment.findById(req.params.id)
      .populate('course', 'courseCode courseName semester year')
      .populate('createdBy', 'firstName lastName email')
      .populate('submissions.student', 'firstName lastName studentId email');

    if (!assignment) {
      return res.status(404).json({ message: 'Assignment not found' });
    }

    // Check if student has access to this assignment
    if (req.user.role === 'student') {
      const course = await Course.findById(assignment.course);
      if (!course.enrolledStudents.includes(req.user._id)) {
        return res.status(403).json({ message: 'Not enrolled in this course' });
      }
    }

    // Add submission status for students
    let assignmentWithStatus = assignment.toObject();
    if (req.user.role === 'student') {
      const submission = assignment.getStudentSubmission(req.user._id);
      const isOverdue = assignment.isOverdue();
      const isSubmitted = !!submission;

      let assignmentStatus = 'pending';
      if (isSubmitted) {
        assignmentStatus = isOverdue ? 'submitted_late' : 'submitted';
      } else if (isOverdue) {
        assignmentStatus = 'overdue';
      }

      assignmentWithStatus.status = assignmentStatus;
      assignmentWithStatus.submission = submission || null;
    }

    res.json({ assignment: assignmentWithStatus });
  } catch (error) {
    console.error('Get assignment error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/assignments
// @desc    Create new assignment
// @access  Private (Professor/Admin only)
router.post('/', auth, authorize('professor', 'admin'), [
  body('title').trim().notEmpty().withMessage('Title is required'),
  body('description').trim().notEmpty().withMessage('Description is required'),
  body('course').isMongoId().withMessage('Valid course ID is required'),
  body('dueDate').isISO8601().withMessage('Valid due date is required'),
  body('points').isInt({ min: 1 }).withMessage('Points must be at least 1'),
  body('assignmentType').isIn(['homework', 'quiz', 'exam', 'project', 'lab', 'essay', 'presentation'])
    .withMessage('Invalid assignment type')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        message: 'Validation failed', 
        errors: errors.array() 
      });
    }

    const { course, title, description, dueDate, points, assignmentType, instructions } = req.body;

    // Verify course exists and professor has access
    const courseDoc = await Course.findById(course);
    if (!courseDoc) {
      return res.status(404).json({ message: 'Course not found' });
    }

    if (req.user.role === 'professor' && courseDoc.professor.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to create assignments for this course' });
    }

    const assignmentData = {
      title,
      description,
      course,
      createdBy: req.user._id,
      dueDate: new Date(dueDate),
      points: parseInt(points),
      assignmentType,
      instructions
    };

    const assignment = new Assignment(assignmentData);
    await assignment.save();

    await assignment.populate('course', 'courseCode courseName');
    await assignment.populate('createdBy', 'firstName lastName');

    res.status(201).json({
      message: 'Assignment created successfully',
      assignment
    });
  } catch (error) {
    console.error('Create assignment error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   PUT /api/assignments/:id
// @desc    Update assignment
// @access  Private (Professor/Admin only)
router.put('/:id', auth, authorize('professor', 'admin'), [
  body('title').optional().trim().notEmpty().withMessage('Title cannot be empty'),
  body('description').optional().trim().notEmpty().withMessage('Description cannot be empty'),
  body('dueDate').optional().isISO8601().withMessage('Valid due date is required'),
  body('points').optional().isInt({ min: 1 }).withMessage('Points must be at least 1'),
  body('assignmentType').optional().isIn(['homework', 'quiz', 'exam', 'project', 'lab', 'essay', 'presentation'])
    .withMessage('Invalid assignment type')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        message: 'Validation failed', 
        errors: errors.array() 
      });
    }

    const assignment = await Assignment.findById(req.params.id);
    if (!assignment) {
      return res.status(404).json({ message: 'Assignment not found' });
    }

    // Verify professor has access to this course
    const course = await Course.findById(assignment.course);
    if (req.user.role === 'professor' && course.professor.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to update this assignment' });
    }

    const allowedUpdates = [
      'title', 'description', 'dueDate', 'points', 'assignmentType', 
      'instructions', 'allowLateSubmission', 'latePenaltyPercentage', 
      'maxAttempts', 'isActive'
    ];

    allowedUpdates.forEach(field => {
      if (req.body[field] !== undefined) {
        assignment[field] = req.body[field];
      }
    });

    await assignment.save();

    await assignment.populate('course', 'courseCode courseName');
    await assignment.populate('createdBy', 'firstName lastName');

    res.json({
      message: 'Assignment updated successfully',
      assignment
    });
  } catch (error) {
    console.error('Update assignment error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   DELETE /api/assignments/:id
// @desc    Delete assignment
// @access  Private (Professor/Admin only)
router.delete('/:id', auth, authorize('professor', 'admin'), async (req, res) => {
  try {
    const assignment = await Assignment.findById(req.params.id);
    if (!assignment) {
      return res.status(404).json({ message: 'Assignment not found' });
    }

    // Verify professor has access to this course
    const course = await Course.findById(assignment.course);
    if (req.user.role === 'professor' && course.professor.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to delete this assignment' });
    }

    // Check if there are any submissions
    if (assignment.submissions.length > 0) {
      return res.status(400).json({ 
        message: 'Cannot delete assignment with submissions' 
      });
    }

    await Assignment.findByIdAndDelete(req.params.id);

    res.json({ message: 'Assignment deleted successfully' });
  } catch (error) {
    console.error('Delete assignment error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/assignments/:id/submit
// @desc    Submit assignment
// @access  Private (Student only)
router.post('/:id/submit', auth, authorize('student'), [
  body('files').isArray({ min: 1 }).withMessage('At least one file is required'),
  body('comments').optional().isString()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        message: 'Validation failed', 
        errors: errors.array() 
      });
    }

    const assignment = await Assignment.findById(req.params.id);
    if (!assignment) {
      return res.status(404).json({ message: 'Assignment not found' });
    }

    // Check if student is enrolled in the course
    const course = await Course.findById(assignment.course);
    if (!course.enrolledStudents.includes(req.user._id)) {
      return res.status(403).json({ message: 'Not enrolled in this course' });
    }

    // Check if assignment is still active
    if (!assignment.isActive) {
      return res.status(400).json({ message: 'Assignment is no longer active' });
    }

    // Check if student has already submitted
    const existingSubmission = assignment.getStudentSubmission(req.user._id);
    if (existingSubmission) {
      return res.status(400).json({ message: 'Assignment already submitted' });
    }

    // Check max attempts
    const studentSubmissions = assignment.submissions.filter(
      sub => sub.student.toString() === req.user._id.toString()
    );
    if (studentSubmissions.length >= assignment.maxAttempts) {
      return res.status(400).json({ message: 'Maximum submission attempts reached' });
    }

    const { files, comments } = req.body;
    const submittedAt = new Date();
    const isLate = submittedAt > assignment.dueDate;
    const latePenalty = isLate ? assignment.calculateLatePenalty(submittedAt) : 0;

    const submission = {
      student: req.user._id,
      submittedAt,
      files,
      comments,
      isLate,
      latePenalty
    };

    assignment.submissions.push(submission);
    await assignment.save();

    res.json({
      message: 'Assignment submitted successfully',
      submission: {
        ...submission,
        student: {
          id: req.user._id,
          name: req.user.fullName,
          studentId: req.user.studentId
        }
      }
    });
  } catch (error) {
    console.error('Submit assignment error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/assignments/:id/submissions
// @desc    Get assignment submissions
// @access  Private (Professor/Admin only)
router.get('/:id/submissions', auth, authorize('professor', 'admin'), async (req, res) => {
  try {
    const assignment = await Assignment.findById(req.params.id)
      .populate('submissions.student', 'firstName lastName studentId email')
      .populate('course', 'courseCode courseName');

    if (!assignment) {
      return res.status(404).json({ message: 'Assignment not found' });
    }

    // Verify professor has access to this course
    const course = await Course.findById(assignment.course);
    if (req.user.role === 'professor' && course.professor.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to view submissions for this assignment' });
    }

    res.json({ 
      assignment: {
        id: assignment._id,
        title: assignment.title,
        course: assignment.course,
        dueDate: assignment.dueDate,
        points: assignment.points
      },
      submissions: assignment.submissions
    });
  } catch (error) {
    console.error('Get submissions error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/assignments/course/:courseId
// @desc    Get all assignments for a course
// @access  Private
router.get('/course/:courseId', auth, async (req, res) => {
  try {
    const { courseId } = req.params;

    // Check if user has access to this course
    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }

    if (req.user.role === 'student' && !course.enrolledStudents.includes(req.user._id)) {
      return res.status(403).json({ message: 'Not enrolled in this course' });
    }

    const assignments = await Assignment.find({ 
      course: courseId, 
      isActive: true 
    })
    .populate('createdBy', 'firstName lastName')
    .sort({ dueDate: 1 });

    // Add submission status for students
    let assignmentsWithStatus = assignments;
    if (req.user.role === 'student') {
      assignmentsWithStatus = assignments.map(assignment => {
        const submission = assignment.getStudentSubmission(req.user._id);
        const isOverdue = assignment.isOverdue();
        const isSubmitted = !!submission;

        let assignmentStatus = 'pending';
        if (isSubmitted) {
          assignmentStatus = isOverdue ? 'submitted_late' : 'submitted';
        } else if (isOverdue) {
          assignmentStatus = 'overdue';
        }

        return {
          ...assignment.toObject(),
          status: assignmentStatus,
          submission: submission || null
        };
      });
    }

    res.json({ assignments: assignmentsWithStatus });
  } catch (error) {
    console.error('Get course assignments error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;


