import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import KanbanBoard from '../KanbanBoard';

interface DashboardProps {}

function Dashboard(_props: DashboardProps): React.ReactElement {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const displayName = user?.email ?? user?.sub ?? 'User';

  function handleLogout(): void {
    logout();
    navigate('/login');
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="sticky top-0 z-10 bg-white shadow-sm px-4 py-3 flex items-center justify-between">
        <p className="text-sm font-medium text-gray-700 truncate">
          Welcome, {displayName}
        </p>
        <button
          type="button"
          onClick={handleLogout}
          className="ml-4 shrink-0 bg-red-600 text-white text-sm font-medium px-4 py-2 rounded-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2"
        >
          Log Out
        </button>
      </header>
      <main className="p-4">
        <KanbanBoard />
      </main>
    </div>
  );
}

export default Dashboard;
