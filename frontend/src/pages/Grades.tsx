import React, { useState, useEffect } from 'react';
import { studentsAPI } from '../services/api';
import { ChartBarIcon, AcademicCapIcon } from '@heroicons/react/24/outline';

interface Grade {
  _id: string;
  course: {
    _id: string;
    courseCode: string;
    courseName: string;
    credits: number;
    semester: string;
    year: number;
  };
  assignment: {
    _id: string;
    title: string;
    assignmentType: string;
    points: number;
  };
  pointsEarned: number;
  pointsPossible: number;
  percentage: number;
  letterGrade: string;
  feedback?: string;
  gradedAt: string;
  gradedBy: {
    firstName: string;
    lastName: string;
  };
}

interface GradesData {
  grades: Grade[];
  courseGPAs: any;
  overallGPA: number;
}

const Grades: React.FC = () => {
  const [gradesData, setGradesData] = useState<GradesData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedCourse, setSelectedCourse] = useState('');
  const [selectedSemester, setSelectedSemester] = useState('');

  useEffect(() => {
    const fetchGrades = async () => {
      try {
        setIsLoading(true);
        const response = await studentsAPI.getGrades({
          courseId: selectedCourse || undefined,
          semester: selectedSemester || undefined,
        });
        setGradesData(response.data);
      } catch (err: any) {
        setError(err.response?.data?.message || 'Failed to load grades');
      } finally {
        setIsLoading(false);
      }
    };

    fetchGrades();
  }, [selectedCourse, selectedSemester]);

  const getGradeColor = (letterGrade: string) => {
    switch (letterGrade) {
      case 'A+':
      case 'A':
      case 'A-':
        return 'text-green-600 bg-green-100';
      case 'B+':
      case 'B':
      case 'B-':
        return 'text-blue-600 bg-blue-100';
      case 'C+':
      case 'C':
      case 'C-':
        return 'text-yellow-600 bg-yellow-100';
      case 'D+':
      case 'D':
      case 'D-':
        return 'text-orange-600 bg-orange-100';
      case 'F':
        return 'text-red-600 bg-red-100';
      default:
        return 'text-gray-600 bg-gray-100';
    }
  };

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

  if (!gradesData) {
    return <div>No data available</div>;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-lg shadow p-6">
        <h1 className="text-2xl font-bold text-gray-900 mb-4">Grades</h1>
        
        {/* Overall GPA */}
        <div className="bg-primary-50 rounded-lg p-4 mb-6">
          <div className="flex items-center">
            <ChartBarIcon className="h-8 w-8 text-primary-600 mr-3" />
            <div>
              <h3 className="text-lg font-semibold text-primary-900">Overall GPA</h3>
              <p className="text-3xl font-bold text-primary-600">{gradesData.overallGPA}</p>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="sm:w-48">
            <select
              value={selectedCourse}
              onChange={(e) => setSelectedCourse(e.target.value)}
              className="input-field"
            >
              <option value="">All Courses</option>
              {/* Course options would be populated from API */}
            </select>
          </div>
          <div className="sm:w-48">
            <select
              value={selectedSemester}
              onChange={(e) => setSelectedSemester(e.target.value)}
              className="input-field"
            >
              <option value="">All Semesters</option>
              <option value="fall">Fall</option>
              <option value="spring">Spring</option>
              <option value="summer">Summer</option>
            </select>
          </div>
        </div>
      </div>

      {/* Grades Table */}
      <div className="bg-white shadow rounded-lg overflow-hidden">
        <div className="px-4 py-5 sm:p-6">
          <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">
            Grade History
          </h3>
          
          {gradesData.grades.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Course
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Assignment
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Points
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Grade
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Graded By
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Date
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {gradesData.grades.map((grade) => (
                    <tr key={grade._id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div>
                          <div className="text-sm font-medium text-gray-900">
                            {grade.course.courseCode}
                          </div>
                          <div className="text-sm text-gray-500">
                            {grade.course.courseName}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div>
                          <div className="text-sm font-medium text-gray-900">
                            {grade.assignment.title}
                          </div>
                          <div className="text-sm text-gray-500">
                            {grade.assignment.assignmentType}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {grade.pointsEarned}/{grade.pointsPossible}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getGradeColor(grade.letterGrade)}`}>
                          {grade.letterGrade} ({grade.percentage}%)
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {grade.gradedBy.firstName} {grade.gradedBy.lastName}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {new Date(grade.gradedAt).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-12">
              <AcademicCapIcon className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">No grades found</h3>
              <p className="mt-1 text-sm text-gray-500">
                Your grades will appear here once they are posted.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Grades;


