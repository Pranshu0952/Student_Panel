import React from 'react';
import { CalendarIcon } from '@heroicons/react/24/outline';

const Schedule: React.FC = () => {
  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow p-6">
        <h1 className="text-2xl font-bold text-gray-900">Class Schedule</h1>
        <p className="text-gray-600 mt-2">View your weekly class schedule</p>
      </div>

      <div className="text-center py-12">
        <CalendarIcon className="mx-auto h-12 w-12 text-gray-400" />
        <h3 className="mt-2 text-sm font-medium text-gray-900">Schedule Coming Soon</h3>
        <p className="mt-1 text-sm text-gray-500">
          Schedule view features will be available here.
        </p>
      </div>
    </div>
  );
};

export default Schedule;


