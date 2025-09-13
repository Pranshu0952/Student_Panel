const express = require('express');
const { auth, authorize } = require('../middleware/auth');
const { body, validationResult } = require('express-validator');

const router = express.Router();

// @route   GET /api/financial/balance
// @desc    Get student's financial balance
// @access  Private (Student only)
router.get('/balance', auth, authorize('student'), async (req, res) => {
  try {
    // Mock financial data - in real implementation, this would come from a financial system
    const financialData = {
      studentId: req.user.studentId,
      currentBalance: -2500.00, // Negative means amount owed
      semester: 'Fall 2024',
      tuition: 15000.00,
      fees: 500.00,
      paid: 13000.00,
      remaining: 2500.00,
      dueDate: '2024-12-15',
      paymentHistory: [
        {
          date: '2024-08-15',
          amount: 5000.00,
          method: 'Credit Card',
          status: 'completed'
        },
        {
          date: '2024-09-15',
          amount: 5000.00,
          method: 'Bank Transfer',
          status: 'completed'
        },
        {
          date: '2024-10-15',
          amount: 3000.00,
          method: 'Financial Aid',
          status: 'completed'
        }
      ],
      upcomingPayments: [
        {
          description: 'Fall 2024 Tuition',
          amount: 2500.00,
          dueDate: '2024-12-15',
          status: 'pending'
        }
      ]
    };

    res.json(financialData);
  } catch (error) {
    console.error('Get financial balance error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/financial/payment
// @desc    Process payment
// @access  Private (Student only)
router.post('/payment', auth, authorize('student'), [
  body('amount').isNumeric().withMessage('Amount must be numeric'),
  body('paymentMethod').isIn(['credit_card', 'bank_transfer', 'paypal']).withMessage('Invalid payment method'),
  body('description').optional().isString()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        message: 'Validation failed', 
        errors: errors.array() 
      });
    }

    const { amount, paymentMethod, description } = req.body;

    // Mock payment processing - in real implementation, integrate with Stripe/PayPal
    const paymentResult = {
      transactionId: `TXN_${Date.now()}`,
      amount: parseFloat(amount),
      paymentMethod,
      description: description || 'Tuition Payment',
      status: 'completed',
      processedAt: new Date(),
      studentId: req.user.studentId
    };

    res.json({
      message: 'Payment processed successfully',
      payment: paymentResult
    });
  } catch (error) {
    console.error('Process payment error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/financial/aid
// @desc    Get financial aid information
// @access  Private (Student only)
router.get('/aid', auth, authorize('student'), async (req, res) => {
  try {
    // Mock financial aid data
    const financialAid = {
      studentId: req.user.studentId,
      academicYear: '2024-2025',
      totalAid: 8000.00,
      aidBreakdown: [
        {
          type: 'Federal Pell Grant',
          amount: 3000.00,
          status: 'awarded',
          disbursed: true
        },
        {
          type: 'State Grant',
          amount: 2000.00,
          status: 'awarded',
          disbursed: true
        },
        {
          type: 'University Scholarship',
          amount: 3000.00,
          status: 'awarded',
          disbursed: false
        }
      ],
      requirements: [
        {
          description: 'Maintain 2.0 GPA',
          status: 'met',
          dueDate: null
        },
        {
          description: 'Complete FAFSA',
          status: 'completed',
          dueDate: '2024-06-30'
        }
      ]
    };

    res.json(financialAid);
  } catch (error) {
    console.error('Get financial aid error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;


