const express = require('express');
const { auth, authorize } = require('../middleware/auth');
const Grade = require('../models/Grade');
const Course = require('../models/Course');
const Assignment = require('../models/Assignment');
const User = require('../models/User');
const { body, validationResult } = require('express-validator');

const router = express.Router();

// @route   GET /api/grades
// @desc    Get grades with filtering
// @access  Private
router.get('/', auth, async (req, res) => {
  try {
    const { 
      studentId, 
      courseId, 
      assignmentId, 
      semester, 
      year,
      page = 1,
      limit = 20
    } = req.query;

    let query = {};

    // Students can only see their own grades
    if (req.user.role === 'student') {
      query.student = req.user._id;
    } else if (studentId) {
      query.student = studentId;
    }

    if (courseId) query.course = courseId;
    if (assignmentId) query.assignment = assignmentId;

    const grades = await Grade.find(query)
      .populate('student', 'firstName lastName studentId email')
      .populate('course', 'courseCode courseName credits semester year')
      .populate('assignment', 'title assignmentType points')
      .populate('gradedBy', 'firstName lastName')
      .sort({ gradedAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    // Filter by semester and year if provided
    let filteredGrades = grades;
    if (semester || year) {
      filteredGrades = grades.filter(grade => {
        const course = grade.course;
        if (semester && course.semester !== semester) return false;
        if (year && course.year !== parseInt(year)) return false;
        return true;
      });
    }

    const total = await Grade.countDocuments(query);

    res.json({
      grades: filteredGrades,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total
    });
  } catch (error) {
    console.error('Get grades error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/grades/:id
// @desc    Get single grade by ID
// @access  Private
router.get('/:id', auth, async (req, res) => {
  try {
    const grade = await Grade.findById(req.params.id)
      .populate('student', 'firstName lastName studentId email')
      .populate('course', 'courseCode courseName credits semester year')
      .populate('assignment', 'title assignmentType points')
      .populate('gradedBy', 'firstName lastName');

    if (!grade) {
      return res.status(404).json({ message: 'Grade not found' });
    }

    // Students can only see their own grades
    if (req.user.role === 'student' && grade.student._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to view this grade' });
    }

    res.json({ grade });
  } catch (error) {
    console.error('Get grade error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/grades
// @desc    Create new grade
// @access  Private (Professor/Admin only)
router.post('/', auth, authorize('professor', 'admin'), [
  body('student').isMongoId().withMessage('Valid student ID is required'),
  body('course').isMongoId().withMessage('Valid course ID is required'),
  body('assignment').isMongoId().withMessage('Valid assignment ID is required'),
  body('pointsEarned').isNumeric().withMessage('Points earned must be numeric'),
  body('pointsPossible').isNumeric().withMessage('Points possible must be numeric'),
  body('letterGrade').optional().isIn(['A+', 'A', 'A-', 'B+', 'B', 'B-', 'C+', 'C', 'C-', 'D+', 'D', 'D-', 'F', 'P', 'NP', 'I', 'W'])
    .withMessage('Invalid letter grade'),
  body('feedback').optional().isString()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        message: 'Validation failed', 
        errors: errors.array() 
      });
    }

    const { student, course, assignment, pointsEarned, pointsPossible, letterGrade, feedback } = req.body;

    // Verify course exists and professor has access
    const courseDoc = await Course.findById(course);
    if (!courseDoc) {
      return res.status(404).json({ message: 'Course not found' });
    }

    if (req.user.role === 'professor' && courseDoc.professor.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to grade for this course' });
    }

    // Verify assignment exists and belongs to course
    const assignmentDoc = await Assignment.findById(assignment);
    if (!assignmentDoc) {
      return res.status(404).json({ message: 'Assignment not found' });
    }

    if (assignmentDoc.course.toString() !== course) {
      return res.status(400).json({ message: 'Assignment does not belong to this course' });
    }

    // Verify student is enrolled in course
    if (!courseDoc.enrolledStudents.includes(student)) {
      return res.status(400).json({ message: 'Student is not enrolled in this course' });
    }

    // Check if grade already exists
    const existingGrade = await Grade.findOne({ student, course, assignment });
    if (existingGrade) {
      return res.status(400).json({ message: 'Grade already exists for this assignment' });
    }

    const gradeData = {
      student,
      course,
      assignment,
      pointsEarned: parseFloat(pointsEarned),
      pointsPossible: parseFloat(pointsPossible),
      letterGrade,
      feedback,
      gradedBy: req.user._id
    };

    const grade = new Grade(gradeData);
    await grade.save();

    await grade.populate('student', 'firstName lastName studentId email');
    await grade.populate('course', 'courseCode courseName');
    await grade.populate('assignment', 'title assignmentType');

    res.status(201).json({
      message: 'Grade created successfully',
      grade
    });
  } catch (error) {
    console.error('Create grade error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   PUT /api/grades/:id
// @desc    Update grade
// @access  Private (Professor/Admin only)
router.put('/:id', auth, authorize('professor', 'admin'), [
  body('pointsEarned').optional().isNumeric().withMessage('Points earned must be numeric'),
  body('pointsPossible').optional().isNumeric().withMessage('Points possible must be numeric'),
  body('letterGrade').optional().isIn(['A+', 'A', 'A-', 'B+', 'B', 'B-', 'C+', 'C', 'C-', 'D+', 'D', 'D-', 'F', 'P', 'NP', 'I', 'W'])
    .withMessage('Invalid letter grade'),
  body('feedback').optional().isString()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        message: 'Validation failed', 
        errors: errors.array() 
      });
    }

    const grade = await Grade.findById(req.params.id);
    if (!grade) {
      return res.status(404).json({ message: 'Grade not found' });
    }

    // Verify professor has access to this course
    const course = await Course.findById(grade.course);
    if (req.user.role === 'professor' && course.professor.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to update this grade' });
    }

    const allowedUpdates = ['pointsEarned', 'pointsPossible', 'letterGrade', 'feedback'];
    allowedUpdates.forEach(field => {
      if (req.body[field] !== undefined) {
        grade[field] = req.body[field];
      }
    });

    await grade.save();

    await grade.populate('student', 'firstName lastName studentId email');
    await grade.populate('course', 'courseCode courseName');
    await grade.populate('assignment', 'title assignmentType');

    res.json({
      message: 'Grade updated successfully',
      grade
    });
  } catch (error) {
    console.error('Update grade error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   DELETE /api/grades/:id
// @desc    Delete grade
// @access  Private (Professor/Admin only)
router.delete('/:id', auth, authorize('professor', 'admin'), async (req, res) => {
  try {
    const grade = await Grade.findById(req.params.id);
    if (!grade) {
      return res.status(404).json({ message: 'Grade not found' });
    }

    // Verify professor has access to this course
    const course = await Course.findById(grade.course);
    if (req.user.role === 'professor' && course.professor.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to delete this grade' });
    }

    await Grade.findByIdAndDelete(req.params.id);

    res.json({ message: 'Grade deleted successfully' });
  } catch (error) {
    console.error('Delete grade error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/grades/course/:courseId
// @desc    Get all grades for a specific course
// @access  Private
router.get('/course/:courseId', auth, async (req, res) => {
  try {
    const { courseId } = req.params;
    const { studentId } = req.query;

    let query = { course: courseId };

    // Students can only see their own grades
    if (req.user.role === 'student') {
      query.student = req.user._id;
    } else if (studentId) {
      query.student = studentId;
    }

    const grades = await Grade.find(query)
      .populate('student', 'firstName lastName studentId email')
      .populate('assignment', 'title assignmentType points dueDate')
      .populate('gradedBy', 'firstName lastName')
      .sort({ 'assignment.dueDate': 1 });

    res.json({ grades });
  } catch (error) {
    console.error('Get course grades error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/grades/student/:studentId
// @desc    Get all grades for a specific student
// @access  Private (Professor/Admin only)
router.get('/student/:studentId', auth, authorize('professor', 'admin'), async (req, res) => {
  try {
    const { studentId } = req.params;
    const { courseId, semester, year } = req.query;

    let query = { student: studentId };

    if (courseId) query.course = courseId;

    const grades = await Grade.find(query)
      .populate('course', 'courseCode courseName credits semester year')
      .populate('assignment', 'title assignmentType points')
      .populate('gradedBy', 'firstName lastName')
      .sort({ gradedAt: -1 });

    // Filter by semester and year if provided
    let filteredGrades = grades;
    if (semester || year) {
      filteredGrades = grades.filter(grade => {
        const course = grade.course;
        if (semester && course.semester !== semester) return false;
        if (year && course.year !== parseInt(year)) return false;
        return true;
      });
    }

    res.json({ grades: filteredGrades });
  } catch (error) {
    console.error('Get student grades error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/grades/statistics/:courseId
// @desc    Get grade statistics for a course
// @access  Private (Professor/Admin only)
router.get('/statistics/:courseId', auth, authorize('professor', 'admin'), async (req, res) => {
  try {
    const { courseId } = req.params;

    const grades = await Grade.find({ course: courseId })
      .populate('assignment', 'title assignmentType points');

    if (grades.length === 0) {
      return res.json({
        totalStudents: 0,
        averageGrade: 0,
        gradeDistribution: {},
        assignmentAverages: []
      });
    }

    // Calculate statistics
    const totalStudents = new Set(grades.map(g => g.student.toString())).size;
    const averageGrade = grades.reduce((sum, g) => sum + g.percentage, 0) / grades.length;

    // Grade distribution
    const gradeDistribution = {};
    grades.forEach(grade => {
      const letter = grade.letterGrade;
      gradeDistribution[letter] = (gradeDistribution[letter] || 0) + 1;
    });

    // Assignment averages
    const assignmentAverages = {};
    grades.forEach(grade => {
      const assignmentId = grade.assignment._id.toString();
      if (!assignmentAverages[assignmentId]) {
        assignmentAverages[assignmentId] = {
          assignment: grade.assignment,
          grades: []
        };
      }
      assignmentAverages[assignmentId].grades.push(grade.percentage);
    });

    const assignmentStats = Object.values(assignmentAverages).map(assignment => ({
      assignment: assignment.assignment,
      average: assignment.grades.reduce((sum, g) => sum + g, 0) / assignment.grades.length,
      count: assignment.grades.length
    }));

    res.json({
      totalStudents,
      averageGrade: Math.round(averageGrade * 100) / 100,
      gradeDistribution,
      assignmentAverages: assignmentStats
    });
  } catch (error) {
    console.error('Get grade statistics error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;


