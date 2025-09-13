const express = require('express');
const { auth, authorize } = require('../middleware/auth');
const { body, validationResult } = require('express-validator');

const router = express.Router();

// @route   GET /api/events
// @desc    Get campus events
// @access  Private
router.get('/', auth, async (req, res) => {
  try {
    const { month, year, category } = req.query;

    // Mock event data - in real implementation, this would come from an events collection
    const mockEvents = [
      {
        _id: '1',
        title: 'Career Fair 2024',
        description: 'Annual career fair with top companies',
        date: '2024-02-15',
        time: '10:00 AM - 4:00 PM',
        location: 'Student Center',
        category: 'career',
        organizer: 'Career Services',
        maxAttendees: 500,
        currentAttendees: 150,
        isRegistrationRequired: true,
        registrationDeadline: '2024-02-10'
      },
      {
        _id: '2',
        title: 'Study Abroad Information Session',
        description: 'Learn about study abroad opportunities',
        date: '2024-01-25',
        time: '6:00 PM - 7:30 PM',
        location: 'Library Conference Room',
        category: 'academic',
        organizer: 'International Programs',
        maxAttendees: 50,
        currentAttendees: 25,
        isRegistrationRequired: false,
        registrationDeadline: null
      },
      {
        _id: '3',
        title: 'Basketball Game vs Rival University',
        description: 'Home basketball game',
        date: '2024-01-30',
        time: '7:00 PM - 9:00 PM',
        location: 'Sports Arena',
        category: 'sports',
        organizer: 'Athletics Department',
        maxAttendees: 2000,
        currentAttendees: 1200,
        isRegistrationRequired: false,
        registrationDeadline: null
      }
    ];

    let events = mockEvents;

    // Filter by month and year if provided
    if (month && year) {
      events = events.filter(event => {
        const eventDate = new Date(event.date);
        return eventDate.getMonth() + 1 === parseInt(month) && 
               eventDate.getFullYear() === parseInt(year);
      });
    }

    // Filter by category if provided
    if (category) {
      events = events.filter(event => event.category === category);
    }

    res.json({ events });
  } catch (error) {
    console.error('Get events error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/events
// @desc    Create new event
// @access  Private (Admin only)
router.post('/', auth, authorize('admin'), [
  body('title').trim().notEmpty().withMessage('Title is required'),
  body('description').trim().notEmpty().withMessage('Description is required'),
  body('date').isISO8601().withMessage('Valid date is required'),
  body('time').trim().notEmpty().withMessage('Time is required'),
  body('location').trim().notEmpty().withMessage('Location is required'),
  body('category').isIn(['academic', 'career', 'sports', 'social', 'cultural', 'other'])
    .withMessage('Invalid category')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        message: 'Validation failed', 
        errors: errors.array() 
      });
    }

    const eventData = {
      ...req.body,
      organizer: req.user.fullName,
      createdAt: new Date()
    };

    // Mock event creation - in real implementation, save to database
    const event = {
      _id: `event_${Date.now()}`,
      ...eventData
    };

    res.status(201).json({
      message: 'Event created successfully',
      event
    });
  } catch (error) {
    console.error('Create event error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;


