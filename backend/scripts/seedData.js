const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();

// Import models
const User = require('../models/User');
const Course = require('../models/Course');
const Assignment = require('../models/Assignment');
const Grade = require('../models/Grade');

const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/student-portal');
    console.log('MongoDB connected for seeding');
  } catch (error) {
    console.error('Database connection error:', error);
    process.exit(1);
  }
};

const seedUsers = async () => {
  console.log('Seeding users...');
  
  // Create admin user
  const admin = new User({
    firstName: 'Admin',
    lastName: 'User',
    email: 'admin@university.edu',
    password: 'admin123',
    role: 'admin',
    isActive: true
  });
  await admin.save();

  // Create professor users
  const professor1 = new User({
    firstName: 'Dr. Sarah',
    lastName: 'Johnson',
    email: 'sarah.johnson@university.edu',
    password: 'prof123',
    role: 'professor',
    department: 'Computer Science',
    officeLocation: 'CS Building, Room 201',
    officeHours: 'Mon, Wed 2:00-4:00 PM',
    isActive: true
  });
  await professor1.save();

  const professor2 = new User({
    firstName: 'Dr. Michael',
    lastName: 'Chen',
    email: 'michael.chen@university.edu',
    password: 'prof123',
    role: 'professor',
    department: 'Mathematics',
    officeLocation: 'Math Building, Room 105',
    officeHours: 'Tue, Thu 10:00-12:00 PM',
    isActive: true
  });
  await professor2.save();

  // Create student users
  const student1 = new User({
    firstName: 'John',
    lastName: 'Doe',
    email: 'john.doe@university.edu',
    password: 'student123',
    role: 'student',
    studentId: 'STU001',
    major: 'Computer Science',
    yearOfStudy: 'junior',
    gpa: 3.5,
    isActive: true
  });
  await student1.save();

  const student2 = new User({
    firstName: 'Jane',
    lastName: 'Smith',
    email: 'jane.smith@university.edu',
    password: 'student123',
    role: 'student',
    studentId: 'STU002',
    major: 'Mathematics',
    yearOfStudy: 'sophomore',
    gpa: 3.8,
    isActive: true
  });
  await student2.save();

  const student3 = new User({
    firstName: 'Alex',
    lastName: 'Wilson',
    email: 'alex.wilson@university.edu',
    password: 'student123',
    role: 'student',
    studentId: 'STU003',
    major: 'Computer Science',
    yearOfStudy: 'senior',
    gpa: 3.2,
    isActive: true
  });
  await student3.save();

  console.log('Users seeded successfully');
  return { admin, professor1, professor2, student1, student2, student3 };
};

const seedCourses = async (users) => {
  console.log('Seeding courses...');
  
  const courses = [
    {
      courseCode: 'CS101',
      courseName: 'Introduction to Programming',
      description: 'Fundamental concepts of computer programming using Python',
      credits: 3,
      department: 'Computer Science',
      professor: users.professor1._id,
      semester: 'fall',
      year: 2024,
      schedule: {
        days: ['monday', 'wednesday', 'friday'],
        startTime: '10:00 AM',
        endTime: '11:00 AM',
        location: 'CS Building, Room 101'
      },
      capacity: 30,
      enrolledStudents: [users.student1._id, users.student3._id],
      isActive: true
    },
    {
      courseCode: 'CS201',
      courseName: 'Data Structures and Algorithms',
      description: 'Advanced programming concepts and algorithm design',
      credits: 4,
      department: 'Computer Science',
      professor: users.professor1._id,
      semester: 'fall',
      year: 2024,
      schedule: {
        days: ['tuesday', 'thursday'],
        startTime: '2:00 PM',
        endTime: '3:30 PM',
        location: 'CS Building, Room 201'
      },
      capacity: 25,
      enrolledStudents: [users.student1._id, users.student3._id],
      isActive: true
    },
    {
      courseCode: 'MATH101',
      courseName: 'Calculus I',
      description: 'Introduction to differential and integral calculus',
      credits: 4,
      department: 'Mathematics',
      professor: users.professor2._id,
      semester: 'fall',
      year: 2024,
      schedule: {
        days: ['monday', 'wednesday', 'friday'],
        startTime: '9:00 AM',
        endTime: '10:00 AM',
        location: 'Math Building, Room 105'
      },
      capacity: 35,
      enrolledStudents: [users.student2._id],
      isActive: true
    },
    {
      courseCode: 'CS301',
      courseName: 'Database Systems',
      description: 'Design and implementation of database systems',
      credits: 3,
      department: 'Computer Science',
      professor: users.professor1._id,
      semester: 'spring',
      year: 2025,
      schedule: {
        days: ['tuesday', 'thursday'],
        startTime: '11:00 AM',
        endTime: '12:30 PM',
        location: 'CS Building, Room 301'
      },
      capacity: 20,
      enrolledStudents: [],
      isActive: true
    }
  ];

  const createdCourses = [];
  for (const courseData of courses) {
    const course = new Course(courseData);
    await course.save();
    createdCourses.push(course);
  }

  console.log('Courses seeded successfully');
  return createdCourses;
};

const seedAssignments = async (courses) => {
  console.log('Seeding assignments...');
  
  const assignments = [
    {
      title: 'Python Basics Assignment',
      description: 'Complete the Python programming exercises covering variables, loops, and functions',
      course: courses[0]._id, // CS101
      createdBy: courses[0].professor,
      dueDate: new Date('2024-12-15'),
      points: 100,
      assignmentType: 'homework',
      instructions: 'Submit your Python files with proper comments and documentation',
      isActive: true
    },
    {
      title: 'Midterm Exam',
      description: 'Comprehensive exam covering all topics from weeks 1-8',
      course: courses[0]._id, // CS101
      createdBy: courses[0].professor,
      dueDate: new Date('2024-11-20'),
      points: 200,
      assignmentType: 'exam',
      instructions: 'Closed book exam. Bring a calculator and pencil.',
      isActive: true
    },
    {
      title: 'Data Structures Implementation',
      description: 'Implement linked list, stack, and queue data structures',
      course: courses[1]._id, // CS201
      createdBy: courses[1].professor,
      dueDate: new Date('2024-12-10'),
      points: 150,
      assignmentType: 'project',
      instructions: 'Submit working code with unit tests',
      isActive: true
    },
    {
      title: 'Calculus Problem Set 1',
      description: 'Solve problems on limits and continuity',
      course: courses[2]._id, // MATH101
      createdBy: courses[2].professor,
      dueDate: new Date('2024-11-25'),
      points: 50,
      assignmentType: 'homework',
      instructions: 'Show all work and clearly label your answers',
      isActive: true
    }
  ];

  const createdAssignments = [];
  for (const assignmentData of assignments) {
    const assignment = new Assignment(assignmentData);
    await assignment.save();
    createdAssignments.push(assignment);
  }

  console.log('Assignments seeded successfully');
  return createdAssignments;
};

const seedGrades = async (users, courses, assignments) => {
  console.log('Seeding grades...');
  
  const grades = [
    {
      student: users.student1._id,
      course: courses[0]._id, // CS101
      assignment: assignments[0]._id, // Python Basics Assignment
      pointsEarned: 85,
      pointsPossible: 100,
      letterGrade: 'B',
      feedback: 'Good work! Make sure to add more comments to your code.',
      gradedBy: courses[0].professor,
      gradedAt: new Date('2024-12-16')
    },
    {
      student: users.student1._id,
      course: courses[0]._id, // CS101
      assignment: assignments[1]._id, // Midterm Exam
      pointsEarned: 180,
      pointsPossible: 200,
      letterGrade: 'A-',
      feedback: 'Excellent performance on the exam.',
      gradedBy: courses[0].professor,
      gradedAt: new Date('2024-11-22')
    },
    {
      student: users.student3._id,
      course: courses[0]._id, // CS101
      assignment: assignments[0]._id, // Python Basics Assignment
      pointsEarned: 92,
      pointsPossible: 100,
      letterGrade: 'A-',
      feedback: 'Great job! Very clean and well-documented code.',
      gradedBy: courses[0].professor,
      gradedAt: new Date('2024-12-16')
    },
    {
      student: users.student2._id,
      course: courses[2]._id, // MATH101
      assignment: assignments[3]._id, // Calculus Problem Set 1
      pointsEarned: 48,
      pointsPossible: 50,
      letterGrade: 'A',
      feedback: 'Perfect work! All solutions are correct.',
      gradedBy: courses[2].professor,
      gradedAt: new Date('2024-11-26')
    }
  ];

  const createdGrades = [];
  for (const gradeData of grades) {
    const grade = new Grade(gradeData);
    await grade.save();
    createdGrades.push(grade);
  }

  console.log('Grades seeded successfully');
  return createdGrades;
};

const seedData = async () => {
  try {
    await connectDB();
    
    // Clear existing data
    await User.deleteMany({});
    await Course.deleteMany({});
    await Assignment.deleteMany({});
    await Grade.deleteMany({});
    
    console.log('Cleared existing data');
    
    // Seed data
    const users = await seedUsers();
    const courses = await seedCourses(users);
    const assignments = await seedAssignments(courses);
    const grades = await seedGrades(users, courses, assignments);
    
    console.log('Database seeded successfully!');
    console.log('\nTest Accounts:');
    console.log('Admin: admin@university.edu / admin123');
    console.log('Professor: sarah.johnson@university.edu / prof123');
    console.log('Student: john.doe@university.edu / student123');
    
    process.exit(0);
  } catch (error) {
    console.error('Seeding error:', error);
    process.exit(1);
  }
};

seedData();


