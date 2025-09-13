import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle auth errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  login: (email: string, password: string) =>
    api.post('/auth/login', { email, password }),
  register: (userData: any) =>
    api.post('/auth/register', userData),
  getProfile: () =>
    api.get('/auth/me'),
  updateProfile: (userData: any) =>
    api.put('/auth/profile', userData),
  changePassword: (currentPassword: string, newPassword: string) =>
    api.post('/auth/change-password', { currentPassword, newPassword }),
};

// Students API
export const studentsAPI = {
  getDashboard: () =>
    api.get('/students/dashboard'),
  getCourses: (params?: any) =>
    api.get('/students/courses', { params }),
  getGrades: (params?: any) =>
    api.get('/students/grades', { params }),
  getTranscript: () =>
    api.get('/students/transcript'),
  getSchedule: (params?: any) =>
    api.get('/students/schedule', { params }),
  getAssignments: (params?: any) =>
    api.get('/students/assignments', { params }),
};

// Courses API
export const coursesAPI = {
  getCourses: (params?: any) =>
    api.get('/courses', { params }),
  getCourse: (id: string) =>
    api.get(`/courses/${id}`),
  createCourse: (courseData: any) =>
    api.post('/courses', courseData),
  updateCourse: (id: string, courseData: any) =>
    api.put(`/courses/${id}`, courseData),
  deleteCourse: (id: string) =>
    api.delete(`/courses/${id}`),
  enrollCourse: (id: string) =>
    api.post(`/courses/${id}/enroll`),
  dropCourse: (id: string) =>
    api.post(`/courses/${id}/drop`),
  getCourseStudents: (id: string) =>
    api.get(`/courses/${id}/students`),
  uploadMaterial: (id: string, materialData: any) =>
    api.post(`/courses/${id}/materials`, materialData),
  createAnnouncement: (id: string, announcementData: any) =>
    api.post(`/courses/${id}/announcements`, announcementData),
};

// Grades API
export const gradesAPI = {
  getGrades: (params?: any) =>
    api.get('/grades', { params }),
  getGrade: (id: string) =>
    api.get(`/grades/${id}`),
  createGrade: (gradeData: any) =>
    api.post('/grades', gradeData),
  updateGrade: (id: string, gradeData: any) =>
    api.put(`/grades/${id}`, gradeData),
  deleteGrade: (id: string) =>
    api.delete(`/grades/${id}`),
  getCourseGrades: (courseId: string, params?: any) =>
    api.get(`/grades/course/${courseId}`, { params }),
  getStudentGrades: (studentId: string, params?: any) =>
    api.get(`/grades/student/${studentId}`, { params }),
  getGradeStatistics: (courseId: string) =>
    api.get(`/grades/statistics/${courseId}`),
};

// Assignments API
export const assignmentsAPI = {
  getAssignments: (params?: any) =>
    api.get('/assignments', { params }),
  getAssignment: (id: string) =>
    api.get(`/assignments/${id}`),
  createAssignment: (assignmentData: any) =>
    api.post('/assignments', assignmentData),
  updateAssignment: (id: string, assignmentData: any) =>
    api.put(`/assignments/${id}`, assignmentData),
  deleteAssignment: (id: string) =>
    api.delete(`/assignments/${id}`),
  submitAssignment: (id: string, submissionData: any) =>
    api.post(`/assignments/${id}/submit`, submissionData),
  getSubmissions: (id: string) =>
    api.get(`/assignments/${id}/submissions`),
  getCourseAssignments: (courseId: string) =>
    api.get(`/assignments/course/${courseId}`),
};

// Announcements API
export const announcementsAPI = {
  getAnnouncements: (params?: any) =>
    api.get('/announcements', { params }),
  createAnnouncement: (announcementData: any) =>
    api.post('/announcements', announcementData),
};

// Financial API
export const financialAPI = {
  getBalance: () =>
    api.get('/financial/balance'),
  processPayment: (paymentData: any) =>
    api.post('/financial/payment', paymentData),
  getFinancialAid: () =>
    api.get('/financial/aid'),
};

// Messages API
export const messagesAPI = {
  getMessages: (params?: any) =>
    api.get('/messages', { params }),
  sendMessage: (messageData: any) =>
    api.post('/messages', messageData),
  markAsRead: (id: string) =>
    api.put(`/messages/${id}/read`),
};

// Events API
export const eventsAPI = {
  getEvents: (params?: any) =>
    api.get('/events', { params }),
  createEvent: (eventData: any) =>
    api.post('/events', eventData),
};

export default api;


