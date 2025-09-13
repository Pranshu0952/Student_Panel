# Student Portal - MERN Stack Application

A comprehensive Student Portal web application built with MongoDB, Express.js, React, and Node.js. This application provides students, professors, and administrators with a complete platform for managing academic activities, grades, assignments, and more.

## 🚀 Features

### 🎓 Academic Information
- **Grades & Transcripts** - View grades with GPA calculation
- **Class Schedule** - Weekly schedule with timings, professor, and location
- **Course Registration** - Add/drop/search courses with prerequisites checking
- **Degree Progress Tracker** - Track completed vs remaining courses
- **Attendance Records** - Monitor attendance statistics

### 📚 Course Management & Learning
- **Course Materials** - Upload and view PDF, PPT, Notes
- **Assignment Submission** - Submit assignments with file uploads
- **Course Announcements** - Receive updates from professors

### 💰 Financial Services
- **Tuition & Fees Overview** - View current balance and payment history
- **Secure Online Payments** - Stripe/PayPal integration ready
- **Financial Aid Status** - Track aid applications and disbursements

### 💬 Communication & Alerts
- **University Announcements** - Official communications
- **Messaging System** - Student ↔️ faculty/advisor communication
- **Notifications** - Real-time alerts for deadlines, grades, events

### 🧑‍💻 Personal & Campus Resources
- **Profile Management** - Update personal information
- **Campus Events Calendar** - View upcoming events
- **Resource Links** - Access to library, IT helpdesk, career services

## 🛠️ Technology Stack

### Backend
- **Node.js** - Runtime environment
- **Express.js** - Web framework
- **MongoDB** - Database
- **Mongoose** - ODM for MongoDB
- **JWT** - Authentication
- **bcryptjs** - Password hashing
- **Express Validator** - Input validation
- **Multer** - File upload handling

### Frontend
- **React 18** - UI library
- **TypeScript** - Type safety
- **Tailwind CSS** - Styling
- **React Router** - Navigation
- **Axios** - HTTP client
- **React Hook Form** - Form handling
- **Headless UI** - Accessible components
- **Heroicons** - Icons

## 📁 Project Structure

```
student-portal/
├── backend/
│   ├── config/
│   │   └── database.js
│   ├── middleware/
│   │   └── auth.js
│   ├── models/
│   │   ├── User.js
│   │   ├── Course.js
│   │   ├── Grade.js
│   │   └── Assignment.js
│   ├── routes/
│   │   ├── auth.js
│   │   ├── students.js
│   │   ├── courses.js
│   │   ├── grades.js
│   │   ├── assignments.js
│   │   ├── announcements.js
│   │   ├── financial.js
│   │   ├── messages.js
│   │   └── events.js
│   ├── scripts/
│   │   └── seedData.js
│   └── server.js
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Layout.tsx
│   │   │   ├── Header.tsx
│   │   │   ├── Sidebar.tsx
│   │   │   └── LoadingSpinner.tsx
│   │   ├── contexts/
│   │   │   └── AuthContext.tsx
│   │   ├── pages/
│   │   │   ├── Login.tsx
│   │   │   ├── Register.tsx
│   │   │   ├── Dashboard.tsx
│   │   │   ├── Courses.tsx
│   │   │   ├── Grades.tsx
│   │   │   ├── Assignments.tsx
│   │   │   ├── Schedule.tsx
│   │   │   ├── Profile.tsx
│   │   │   ├── Financial.tsx
│   │   │   ├── Messages.tsx
│   │   │   └── Events.tsx
│   │   ├── services/
│   │   │   └── api.ts
│   │   ├── App.tsx
│   │   └── index.css
│   ├── tailwind.config.js
│   └── package.json
├── package.json
└── README.md
```

## 🚀 Getting Started

### Prerequisites
- Node.js (v14 or higher)
- MongoDB (v4.4 or higher)
- npm or yarn

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd student-portal
   ```

2. **Install dependencies**
   ```bash
   # Install root dependencies
   npm install
   
   # Install backend dependencies
   npm run install-server
   
   # Install frontend dependencies
   npm run install-client
   ```

3. **Environment Setup**
   
   Create a `.env` file in the backend directory:
   ```env
   NODE_ENV=development
   PORT=5000
   MONGODB_URI=mongodb://localhost:27017/student-portal
   JWT_SECRET=your_jwt_secret_key_here
   JWT_EXPIRE=7d
   CLIENT_URL=http://localhost:3000
   ```

4. **Start MongoDB**
   ```bash
   # Make sure MongoDB is running on your system
   mongod
   ```

5. **Seed the database**
   ```bash
   cd backend
   node scripts/seedData.js
   ```

6. **Start the application**
   ```bash
   # Start both backend and frontend
   npm run dev
   
   # Or start them separately:
   # Backend (Terminal 1)
   npm run server
   
   # Frontend (Terminal 2)
   npm run client
   ```

7. **Access the application**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:5000

## 🔐 Test Accounts

After seeding the database, you can use these test accounts:

### Admin
- **Email:** admin@university.edu
- **Password:** admin123

### Professor
- **Email:** sarah.johnson@university.edu
- **Password:** prof123

### Student
- **Email:** john.doe@university.edu
- **Password:** student123

## 📚 API Documentation

### Authentication Endpoints
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user
- `PUT /api/auth/profile` - Update user profile
- `POST /api/auth/change-password` - Change password

### Student Endpoints
- `GET /api/students/dashboard` - Get dashboard data
- `GET /api/students/courses` - Get enrolled courses
- `GET /api/students/grades` - Get grades
- `GET /api/students/transcript` - Get academic transcript
- `GET /api/students/schedule` - Get class schedule
- `GET /api/students/assignments` - Get assignments

### Course Endpoints
- `GET /api/courses` - Get all courses
- `GET /api/courses/:id` - Get single course
- `POST /api/courses` - Create course (Professor/Admin)
- `PUT /api/courses/:id` - Update course (Professor/Admin)
- `DELETE /api/courses/:id` - Delete course (Admin)
- `POST /api/courses/:id/enroll` - Enroll in course (Student)
- `POST /api/courses/:id/drop` - Drop course (Student)

### Grade Endpoints
- `GET /api/grades` - Get grades
- `POST /api/grades` - Create grade (Professor/Admin)
- `PUT /api/grades/:id` - Update grade (Professor/Admin)
- `DELETE /api/grades/:id` - Delete grade (Professor/Admin)

### Assignment Endpoints
- `GET /api/assignments` - Get assignments
- `POST /api/assignments` - Create assignment (Professor/Admin)
- `PUT /api/assignments/:id` - Update assignment (Professor/Admin)
- `DELETE /api/assignments/:id` - Delete assignment (Professor/Admin)
- `POST /api/assignments/:id/submit` - Submit assignment (Student)

## 🎨 UI Components

The application uses a modern, responsive design with:
- **Tailwind CSS** for styling
- **Headless UI** for accessible components
- **Heroicons** for consistent iconography
- **Mobile-first** responsive design

## 🔧 Development

### Available Scripts

```bash
# Development
npm run dev          # Start both backend and frontend
npm run server       # Start backend only
npm run client       # Start frontend only

# Production
npm run build        # Build frontend for production

# Database
npm run seed         # Seed the database with sample data
```

### Code Structure

- **Backend** follows MVC pattern with clear separation of concerns
- **Frontend** uses React functional components with hooks
- **Authentication** is handled with JWT tokens
- **API** follows RESTful conventions
- **Database** uses MongoDB with Mongoose ODM

## 🚀 Deployment

### Backend Deployment
1. Set up MongoDB Atlas or use a MongoDB hosting service
2. Configure environment variables for production
3. Deploy to platforms like Heroku, Railway, or AWS

### Frontend Deployment
1. Build the React app: `npm run build`
2. Deploy to platforms like Vercel, Netlify, or AWS S3

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📝 License

This project is licensed under the MIT License.

## 🆘 Support

For support and questions:
- Create an issue in the repository
- Contact the development team

## 🔮 Future Enhancements

- [ ] Real-time notifications with WebSocket
- [ ] Mobile app with React Native
- [ ] Advanced analytics and reporting
- [ ] Integration with external systems
- [ ] Video conferencing for online classes
- [ ] AI-powered grade prediction
- [ ] Advanced file management system
- [ ] Multi-language support

---

**Built with ❤️ using the MERN stack**

