const express = require('express');
const { auth, authorize } = require('../middleware/auth');
const User = require('../models/User');
const Course = require('../models/Course');
const Grade = require('../models/Grade');
const Assignment = require('../models/Assignment');

const router = express.Router();

// @route   GET /api/students/dashboard
// @desc    Get student dashboard data
// @access  Private (Student only)
router.get('/dashboard', auth, authorize('student'), async (req, res) => {
  try {
    const studentId = req.user._id;

    // Get enrolled courses
    const enrolledCourses = await Course.find({
      enrolledStudents: studentId,
      isActive: true
    }).populate('professor', 'firstName lastName email officeLocation officeHours');

    // Get recent grades
    const recentGrades = await Grade.find({ student: studentId })
      .populate('course', 'courseCode courseName')
      .populate('assignment', 'title assignmentType')
      .sort({ gradedAt: -1 })
      .limit(5);

    // Get upcoming assignments
    const upcomingAssignments = await Assignment.find({
      course: { $in: enrolledCourses.map(course => course._id) },
      dueDate: { $gte: new Date() },
      isActive: true
    })
    .populate('course', 'courseCode courseName')
    .sort({ dueDate: 1 })
    .limit(5);

    // Calculate GPA
    const allGrades = await Grade.find({ student: studentId });
    const gpa = calculateGPA(allGrades);

    // Get attendance summary (placeholder - would need attendance model)
    const attendanceSummary = {
      totalClasses: 0,
      attendedClasses: 0,
      attendanceRate: 0
    };

    res.json({
      student: {
        id: req.user._id,
        name: req.user.fullName,
        studentId: req.user.studentId,
        major: req.user.major,
        yearOfStudy: req.user.yearOfStudy,
        gpa: gpa
      },
      enrolledCourses: enrolledCourses.length,
      recentGrades,
      upcomingAssignments,
      attendanceSummary
    });
  } catch (error) {
    console.error('Dashboard error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/students/courses
// @desc    Get student's enrolled courses
// @access  Private (Student only)
router.get('/courses', auth, authorize('student'), async (req, res) => {
  try {
    const studentId = req.user._id;
    const { semester, year } = req.query;

    let query = {
      enrolledStudents: studentId,
      isActive: true
    };

    if (semester) query.semester = semester;
    if (year) query.year = parseInt(year);

    const courses = await Course.find(query)
      .populate('professor', 'firstName lastName email officeLocation officeHours')
      .sort({ courseCode: 1 });

    res.json({ courses });
  } catch (error) {
    console.error('Get courses error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/students/grades
// @desc    Get student's grades
// @access  Private (Student only)
router.get('/grades', auth, authorize('student'), async (req, res) => {
  try {
    const studentId = req.user._id;
    const { courseId, semester, year } = req.query;

    let query = { student: studentId };

    if (courseId) {
      query.course = courseId;
    }

    const grades = await Grade.find(query)
      .populate('course', 'courseCode courseName credits semester year')
      .populate('assignment', 'title assignmentType points')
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

    // Calculate course GPAs
    const courseGPAs = calculateCourseGPAs(filteredGrades);

    res.json({
      grades: filteredGrades,
      courseGPAs,
      overallGPA: calculateGPA(filteredGrades)
    });
  } catch (error) {
    console.error('Get grades error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/students/transcript
// @desc    Get student's academic transcript
// @access  Private (Student only)
router.get('/transcript', auth, authorize('student'), async (req, res) => {
  try {
    const studentId = req.user._id;

    const grades = await Grade.find({ student: studentId })
      .populate('course', 'courseCode courseName credits semester year')
      .populate('assignment', 'title assignmentType')
      .sort({ 'course.year': 1, 'course.semester': 1, 'course.courseCode': 1 });

    // Group grades by course
    const courseGrades = {};
    grades.forEach(grade => {
      const courseId = grade.course._id.toString();
      if (!courseGrades[courseId]) {
        courseGrades[courseId] = {
          course: grade.course,
          grades: []
        };
      }
      courseGrades[courseId].grades.push(grade);
    });

    // Calculate final grades for each course
    const transcript = Object.values(courseGrades).map(courseData => {
      const finalGrade = calculateFinalGrade(courseData.grades);
      return {
        course: courseData.course,
        finalGrade,
        credits: courseData.course.credits
      };
    });

    const overallGPA = calculateGPA(grades);

    res.json({
      student: {
        name: req.user.fullName,
        studentId: req.user.studentId,
        major: req.user.major
      },
      transcript,
      overallGPA,
      totalCredits: transcript.reduce((sum, course) => sum + course.credits, 0)
    });
  } catch (error) {
    console.error('Get transcript error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/students/schedule
// @desc    Get student's class schedule
// @access  Private (Student only)
router.get('/schedule', auth, authorize('student'), async (req, res) => {
  try {
    const studentId = req.user._id;
    const { semester, year } = req.query;

    let query = {
      enrolledStudents: studentId,
      isActive: true
    };

    if (semester) query.semester = semester;
    if (year) query.year = parseInt(year);

    const courses = await Course.find(query)
      .populate('professor', 'firstName lastName')
      .sort({ 'schedule.days': 1, 'schedule.startTime': 1 });

    // Group courses by day
    const schedule = {
      monday: [],
      tuesday: [],
      wednesday: [],
      thursday: [],
      friday: [],
      saturday: [],
      sunday: []
    };

    courses.forEach(course => {
      course.schedule.days.forEach(day => {
        schedule[day].push({
          courseCode: course.courseCode,
          courseName: course.courseName,
          professor: course.professor,
          startTime: course.schedule.startTime,
          endTime: course.schedule.endTime,
          location: course.schedule.location
        });
      });
    });

    res.json({ schedule });
  } catch (error) {
    console.error('Get schedule error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/students/assignments
// @desc    Get student's assignments
// @access  Private (Student only)
router.get('/assignments', auth, authorize('student'), async (req, res) => {
  try {
    const studentId = req.user._id;
    const { courseId, status } = req.query;

    // Get enrolled courses
    const enrolledCourses = await Course.find({
      enrolledStudents: studentId,
      isActive: true
    });

    const courseIds = enrolledCourses.map(course => course._id);

    let query = {
      course: { $in: courseIds },
      isActive: true
    };

    if (courseId) {
      query.course = courseId;
    }

    const assignments = await Assignment.find(query)
      .populate('course', 'courseCode courseName')
      .populate('createdBy', 'firstName lastName')
      .sort({ dueDate: 1 });

    // Add submission status for each assignment
    const assignmentsWithStatus = assignments.map(assignment => {
      const submission = assignment.getStudentSubmission(studentId);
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

    // Filter by status if provided
    let filteredAssignments = assignmentsWithStatus;
    if (status) {
      filteredAssignments = assignmentsWithStatus.filter(assignment => 
        assignment.status === status
      );
    }

    res.json({ assignments: filteredAssignments });
  } catch (error) {
    console.error('Get assignments error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Helper functions
function calculateGPA(grades) {
  if (!grades || grades.length === 0) return 0;

  const gradePoints = {
    'A+': 4.0, 'A': 4.0, 'A-': 3.7,
    'B+': 3.3, 'B': 3.0, 'B-': 2.7,
    'C+': 2.3, 'C': 2.0, 'C-': 1.7,
    'D+': 1.3, 'D': 1.0, 'D-': 0.7,
    'F': 0.0
  };

  // Group grades by course and calculate course averages
  const courseGrades = {};
  grades.forEach(grade => {
    const courseId = grade.course._id.toString();
    if (!courseGrades[courseId]) {
      courseGrades[courseId] = [];
    }
    courseGrades[courseId].push(grade);
  });

  let totalPoints = 0;
  let totalCredits = 0;

  Object.values(courseGrades).forEach(courseGradeList => {
    const course = courseGradeList[0].course;
    const finalGrade = calculateFinalGrade(courseGradeList);
    const points = gradePoints[finalGrade] || 0;
    const credits = course.credits || 0;

    totalPoints += points * credits;
    totalCredits += credits;
  });

  return totalCredits > 0 ? (totalPoints / totalCredits).toFixed(2) : 0;
}

function calculateCourseGPAs(grades) {
  const courseGrades = {};
  grades.forEach(grade => {
    const courseId = grade.course._id.toString();
    if (!courseGrades[courseId]) {
      courseGrades[courseId] = {
        course: grade.course,
        grades: []
      };
    }
    courseGrades[courseId].grades.push(grade);
  });

  const courseGPAs = {};
  Object.entries(courseGrades).forEach(([courseId, data]) => {
    const finalGrade = calculateFinalGrade(data.grades);
    courseGPAs[courseId] = {
      course: data.course,
      finalGrade,
      gpa: calculateGPA(data.grades)
    };
  });

  return courseGPAs;
}

function calculateFinalGrade(grades) {
  if (!grades || grades.length === 0) return 'F';

  // Simple average calculation - in real implementation, this would be more complex
  const totalPoints = grades.reduce((sum, grade) => sum + grade.pointsEarned, 0);
  const totalPossible = grades.reduce((sum, grade) => sum + grade.pointsPossible, 0);
  
  if (totalPossible === 0) return 'F';

  const percentage = (totalPoints / totalPossible) * 100;

  if (percentage >= 97) return 'A+';
  if (percentage >= 93) return 'A';
  if (percentage >= 90) return 'A-';
  if (percentage >= 87) return 'B+';
  if (percentage >= 83) return 'B';
  if (percentage >= 80) return 'B-';
  if (percentage >= 77) return 'C+';
  if (percentage >= 73) return 'C';
  if (percentage >= 70) return 'C-';
  if (percentage >= 67) return 'D+';
  if (percentage >= 63) return 'D';
  if (percentage >= 60) return 'D-';
  return 'F';
}

module.exports = router;


