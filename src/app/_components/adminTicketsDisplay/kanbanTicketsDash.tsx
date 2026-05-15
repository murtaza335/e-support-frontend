'use client';

import { useState } from 'react';
import { KanbanColumn } from './kanbanColumn';

interface Ticket {
  id: string;
  title: string;
  assignee: string;
  raisedBy: string;
  dueDate: string;
  timeAgo: string;
}

interface Column {
  id: string;
  title: string;
  tickets: Ticket[];
}

export const KanbanDashboard = () => {
  // Sample data - replace with real data from your API
  const [columns] = useState<Column[]>([
    {
      id: 'todo',
      title: 'To Do',
      tickets: [
        {
          id: '1',
          title: 'Fix login authentication bug',
          assignee: 'John Doe',
          raisedBy: 'Admin',
          dueDate: '2024-05-15',
          timeAgo: '2h ago'
        },
        {
          id: '2',
          title: 'Update user dashboard design',
          assignee: 'Jane Smith',
          raisedBy: 'Manager',
          dueDate: '2024-05-20',
          timeAgo: '1d ago'
        }
      ]
    },
    {
      id: 'in-progress',
      title: 'In Progress',
      tickets: [
        {
          id: '3',
          title: 'Implement notification system',
          assignee: 'John Doe',
          raisedBy: 'Admin',
          dueDate: '2024-05-10',
          timeAgo: '3h ago'
        }
      ]
    },
    {
      id: 'review',
      title: 'In Review',
      tickets: [
        {
          id: '4',
          title: 'Add profile image upload feature',
          assignee: 'Mike Johnson',
          raisedBy: 'Team Lead',
          dueDate: '2024-05-12',
          timeAgo: '5h ago'
        },
        {
          id: '5',
          title: 'Create admin panel',
          assignee: 'Sarah Wilson',
          raisedBy: 'Manager',
          dueDate: '2024-05-18',
          timeAgo: '1d ago'
        }
      ]
    },
    {
      id: 'done',
      title: 'Done',
      tickets: [
        {
          id: '6',
          title: 'Setup database schema',
          assignee: 'John Doe',
          raisedBy: 'Admin',
          dueDate: '2024-04-30',
          timeAgo: '1w ago'
        },
        {
          id: '7',
          title: 'Configure email service',
          assignee: 'Jane Smith',
          raisedBy: 'Admin',
          dueDate: '2024-05-01',
          timeAgo: '1w ago'
        }
      ]
    }
  ]);

  return (
    <div className="w-full h-full bg-white">
      {/* Header */}
      <div className="p-6 border-b border-gray-200">
        <h1 className="text-2xl font-bold text-gray-900">Kanban Board</h1>
        <p className="text-gray-600 mt-1">Manage and track your tickets</p>
      </div>

      {/* Horizontal Scrollable Container */}
      <div
        className="flex gap-6 p-6 overflow-x-auto"
        style={{
          scrollbarWidth: 'thin',
          scrollbarColor: '#d1d5db #f3f4f6'
        }}
      >
        {columns.map((column) => (
          <KanbanColumn
            key={column.id}
            title={column.title}
            tickets={column.tickets}
            columnId={column.id}
          />
        ))}
      </div>
    </div>
  );
};

export default KanbanDashboard;
