import React, { useState, useEffect } from 'react';
import { studentsAPI } from '../services/api';
import { ClipboardDocumentListIcon } from '@heroicons/react/24/outline';

const Assignments: React.FC = () => {
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchAssignments = async () => {
      try {
        setIsLoading(true);
        await studentsAPI.getAssignments();
      } catch (err: any) {
        setError(err.response?.data?.message || 'Failed to load assignments');
      } finally {
        setIsLoading(false);
      }
    };

    fetchAssignments();
  }, []);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow p-6">
        <h1 className="text-2xl font-bold text-gray-900">Assignments</h1>
        <p className="text-gray-600 mt-2">Manage your course assignments and submissions</p>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-md">
          {error}
        </div>
      )}

      <div className="text-center py-12">
        <ClipboardDocumentListIcon className="mx-auto h-12 w-12 text-gray-400" />
        <h3 className="mt-2 text-sm font-medium text-gray-900">Assignments Coming Soon</h3>
        <p className="mt-1 text-sm text-gray-500">
          Assignment management features will be available here.
        </p>
      </div>
    </div>
  );
};

export default Assignments;
