const express = require('express');
const { auth, authorize } = require('../middleware/auth');
const Course = require('../models/Course');
const { body, validationResult } = require('express-validator');

const router = express.Router();

// @route   GET /api/announcements
// @desc    Get announcements with filtering
// @access  Private
router.get('/', auth, async (req, res) => {
  try {
    const { courseId, isImportant, page = 1, limit = 20 } = req.query;

    let query = {};

    if (courseId) {
      query._id = courseId;
    }

    const courses = await Course.find(query)
      .populate('professor', 'firstName lastName')
      .select('courseCode courseName announcements');

    let allAnnouncements = [];

    courses.forEach(course => {
      course.announcements.forEach(announcement => {
        allAnnouncements.push({
          _id: announcement._id,
          title: announcement.title,
          content: announcement.content,
          isImportant: announcement.isImportant,
          createdAt: announcement.createdAt,
          course: {
            _id: course._id,
            courseCode: course.courseCode,
            courseName: course.courseName,
            professor: course.professor
          }
        });
      });
    });

    // Filter by importance if specified
    if (isImportant !== undefined) {
      allAnnouncements = allAnnouncements.filter(announcement => 
        announcement.isImportant === (isImportant === 'true')
      );
    }

    // Sort by creation date (newest first)
    allAnnouncements.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    // Pagination
    const startIndex = (page - 1) * limit;
    const endIndex = page * limit;
    const paginatedAnnouncements = allAnnouncements.slice(startIndex, endIndex);

    res.json({
      announcements: paginatedAnnouncements,
      totalPages: Math.ceil(allAnnouncements.length / limit),
      currentPage: page,
      total: allAnnouncements.length
    });
  } catch (error) {
    console.error('Get announcements error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/announcements
// @desc    Create new announcement
// @access  Private (Professor/Admin only)
router.post('/', auth, authorize('professor', 'admin'), [
  body('courseId').isMongoId().withMessage('Valid course ID is required'),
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

    const { courseId, title, content, isImportant = false } = req.body;

    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }

    // Check if professor has access to this course
    if (req.user.role === 'professor' && course.professor.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to create announcements for this course' });
    }

    const announcement = {
      title,
      content,
      createdBy: req.user._id,
      isImportant
    };

    course.announcements.push(announcement);
    await course.save();

    res.status(201).json({
      message: 'Announcement created successfully',
      announcement: {
        _id: course.announcements[course.announcements.length - 1]._id,
        title,
        content,
        isImportant,
        createdAt: course.announcements[course.announcements.length - 1].createdAt,
        course: {
          _id: course._id,
          courseCode: course.courseCode,
          courseName: course.courseName
        }
      }
    });
  } catch (error) {
    console.error('Create announcement error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;


