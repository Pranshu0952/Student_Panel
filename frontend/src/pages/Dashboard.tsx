import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { studentsAPI } from '../services/api';
import {
  AcademicCapIcon,
  ChartBarIcon,
  ClipboardDocumentListIcon,
  CalendarIcon,
  UserGroupIcon,
} from '@heroicons/react/24/outline';

interface DashboardData {
  student: {
    id: string;
    name: string;
    studentId: string;
    major: string;
    yearOfStudy: string;
    gpa: number;
  };
  enrolledCourses: number;
  recentGrades: any[];
  upcomingAssignments: any[];
  attendanceSummary: {
    totalClasses: number;
    attendedClasses: number;
    attendanceRate: number;
  };
}

const Dashboard: React.FC = () => {
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setIsLoading(true);
        const response = await studentsAPI.getDashboard();
        setDashboardData(response.data);
      } catch (err: any) {
        setError(err.response?.data?.message || 'Failed to load dashboard data');
      } finally {
        setIsLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-md">
        {error}
      </div>
    );
  }

  if (!dashboardData) {
    return <div>No data available</div>;
  }

  const stats = [
    {
      name: 'Enrolled Courses',
      value: dashboardData.enrolledCourses,
      icon: AcademicCapIcon,
      color: 'bg-blue-500',
    },
    {
      name: 'Current GPA',
      value: dashboardData.student.gpa.toFixed(2),
      icon: ChartBarIcon,
      color: 'bg-green-500',
    },
    {
      name: 'Upcoming Assignments',
      value: dashboardData.upcomingAssignments.length,
      icon: ClipboardDocumentListIcon,
      color: 'bg-yellow-500',
    },
    {
      name: 'Attendance Rate',
      value: `${dashboardData.attendanceSummary.attendanceRate}%`,
      icon: UserGroupIcon,
      color: 'bg-purple-500',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Welcome Section */}
      <div className="bg-white rounded-lg shadow p-6">
        <h1 className="text-2xl font-bold text-gray-900">
          Welcome back, {dashboardData.student.name}!
        </h1>
        <p className="text-gray-600 mt-2">
          {dashboardData.student.major} • {dashboardData.student.yearOfStudy} • Student ID: {dashboardData.student.studentId}
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.name} className="bg-white overflow-hidden shadow rounded-lg">
              <div className="p-5">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <div className={`p-3 rounded-md ${stat.color}`}>
                      <Icon className="h-6 w-6 text-white" />
                    </div>
                  </div>
                  <div className="ml-5 w-0 flex-1">
                    <dl>
                      <dt className="text-sm font-medium text-gray-500 truncate">
                        {stat.name}
                      </dt>
                      <dd className="text-lg font-medium text-gray-900">
                        {stat.value}
                      </dd>
                    </dl>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Grades */}
        <div className="bg-white shadow rounded-lg">
          <div className="px-4 py-5 sm:p-6">
            <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">
              Recent Grades
            </h3>
            {dashboardData.recentGrades.length > 0 ? (
              <div className="space-y-3">
                {dashboardData.recentGrades.map((grade, index) => (
                  <div key={index} className="flex items-center justify-between py-2 border-b border-gray-200 last:border-b-0">
                    <div>
                      <p className="text-sm font-medium text-gray-900">
                        {grade.course?.courseCode} - {grade.assignment?.title}
                      </p>
                      <p className="text-sm text-gray-500">
                        {grade.assignment?.assignmentType}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-medium text-gray-900">
                        {grade.letterGrade}
                      </p>
                      <p className="text-sm text-gray-500">
                        {grade.percentage}%
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-500 text-sm">No recent grades</p>
            )}
          </div>
        </div>

        {/* Upcoming Assignments */}
        <div className="bg-white shadow rounded-lg">
          <div className="px-4 py-5 sm:p-6">
            <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">
              Upcoming Assignments
            </h3>
            {dashboardData.upcomingAssignments.length > 0 ? (
              <div className="space-y-3">
                {dashboardData.upcomingAssignments.map((assignment, index) => (
                  <div key={index} className="flex items-center justify-between py-2 border-b border-gray-200 last:border-b-0">
                    <div>
                      <p className="text-sm font-medium text-gray-900">
                        {assignment.course?.courseCode} - {assignment.title}
                      </p>
                      <p className="text-sm text-gray-500">
                        {assignment.assignmentType}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-medium text-gray-900">
                        {new Date(assignment.dueDate).toLocaleDateString()}
                      </p>
                      <p className="text-sm text-gray-500">
                        {assignment.points} points
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-500 text-sm">No upcoming assignments</p>
            )}
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="bg-white shadow rounded-lg">
        <div className="px-4 py-5 sm:p-6">
          <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">
            Quick Actions
          </h3>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <a
              href="/courses"
              className="flex flex-col items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
            >
              <AcademicCapIcon className="h-8 w-8 text-primary-600 mb-2" />
              <span className="text-sm font-medium text-gray-900">View Courses</span>
            </a>
            <a
              href="/assignments"
              className="flex flex-col items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
            >
              <ClipboardDocumentListIcon className="h-8 w-8 text-primary-600 mb-2" />
              <span className="text-sm font-medium text-gray-900">Assignments</span>
            </a>
            <a
              href="/schedule"
              className="flex flex-col items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
            >
              <CalendarIcon className="h-8 w-8 text-primary-600 mb-2" />
              <span className="text-sm font-medium text-gray-900">Schedule</span>
            </a>
            <a
              href="/grades"
              className="flex flex-col items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
            >
              <ChartBarIcon className="h-8 w-8 text-primary-600 mb-2" />
              <span className="text-sm font-medium text-gray-900">Grades</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
