const express = require('express');
const { auth, authorize } = require('../middleware/auth');
const { body, validationResult } = require('express-validator');

const router = express.Router();

// @route   GET /api/messages
// @desc    Get user's messages
// @access  Private
router.get('/', auth, async (req, res) => {
  try {
    const { page = 1, limit = 20, unreadOnly = false } = req.query;

    // Mock message data - in real implementation, this would come from a messages collection
    const mockMessages = [
      {
        _id: '1',
        from: {
          _id: 'prof1',
          name: 'Dr. Smith',
          email: 'smith@university.edu',
          role: 'professor'
        },
        to: {
          _id: req.user._id,
          name: req.user.fullName,
          email: req.user.email,
          role: req.user.role
        },
        subject: 'Assignment Feedback',
        content: 'Your assignment has been graded. Please check your grades.',
        isRead: false,
        createdAt: new Date('2024-01-15'),
        priority: 'normal'
      },
      {
        _id: '2',
        from: {
          _id: 'admin1',
          name: 'Registrar Office',
          email: 'registrar@university.edu',
          role: 'admin'
        },
        to: {
          _id: req.user._id,
          name: req.user.fullName,
          email: req.user.email,
          role: req.user.role
        },
        subject: 'Registration Reminder',
        content: 'Registration for Spring 2024 opens next week.',
        isRead: true,
        createdAt: new Date('2024-01-10'),
        priority: 'high'
      }
    ];

    let messages = mockMessages;

    // Filter by unread if requested
    if (unreadOnly === 'true') {
      messages = messages.filter(message => !message.isRead);
    }

    // Pagination
    const startIndex = (page - 1) * limit;
    const endIndex = page * limit;
    const paginatedMessages = messages.slice(startIndex, endIndex);

    res.json({
      messages: paginatedMessages,
      totalPages: Math.ceil(messages.length / limit),
      currentPage: page,
      total: messages.length,
      unreadCount: messages.filter(m => !m.isRead).length
    });
  } catch (error) {
    console.error('Get messages error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/messages
// @desc    Send new message
// @access  Private
router.post('/', auth, [
  body('to').isMongoId().withMessage('Valid recipient ID is required'),
  body('subject').trim().notEmpty().withMessage('Subject is required'),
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

    const { to, subject, content, priority = 'normal' } = req.body;

    // Mock message creation - in real implementation, save to database
    const message = {
      _id: `msg_${Date.now()}`,
      from: {
        _id: req.user._id,
        name: req.user.fullName,
        email: req.user.email,
        role: req.user.role
      },
      to: {
        _id: to,
        name: 'Recipient Name', // Would be fetched from database
        email: 'recipient@university.edu',
        role: 'student'
      },
      subject,
      content,
      isRead: false,
      createdAt: new Date(),
      priority
    };

    res.status(201).json({
      message: 'Message sent successfully',
      messageData: message
    });
  } catch (error) {
    console.error('Send message error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   PUT /api/messages/:id/read
// @desc    Mark message as read
// @access  Private
router.put('/:id/read', auth, async (req, res) => {
  try {
    // Mock message update - in real implementation, update in database
    res.json({ message: 'Message marked as read' });
  } catch (error) {
    console.error('Mark message read error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;


