/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppProvider, useApp } from './contexts/AppContext';
import { AppLayout } from './components/layout/AppLayout';
import { ToastContainer } from './components/ui/Common';
import { AuthPage } from './pages/AuthPage';
import { DashboardPage } from './pages/DashboardPage';
import { ExercisesPage } from './pages/ExercisesPage';
import { PlannerPage } from './pages/PlannerPage';
import { WorkoutSessionPage } from './pages/WorkoutSessionPage';
import { ProgressPage } from './pages/ProgressPage';
import { NutritionPage } from './pages/NutritionPage';
import { ToolsPage } from './pages/ToolsPage';
import { ReportsPage } from './pages/ReportsPage';
import { AdminPage } from './pages/AdminPage';
import { ProfilePage } from './pages/ProfilePage';

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error.message };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#09090B] text-zinc-100 flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-xl border border-zinc-800 bg-[#111114] p-6 text-center space-y-3">
            <h1 className="font-display text-2xl font-bold text-zinc-50">Something went wrong</h1>
            <p className="text-sm text-zinc-400">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 rounded-lg bg-[#A3FF12] text-[#09090B] text-sm font-semibold cursor-pointer"
            >
              Reload
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function AppRoutes() {
  const { isReady, currentUser, toasts, dismissToast } = useApp();

  if (!isReady) {
    return (
      <div className="min-h-screen bg-[#09090B] flex items-center justify-center">
        <div className="text-center space-y-2">
          <p className="font-display text-3xl font-bold tracking-wide text-zinc-50">
            FITNESS <span className="text-[#A3FF12]">PRO</span>
          </p>
          <p className="text-xs text-zinc-500">Loading workspace...</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <Routes>
        <Route
          path="/auth"
          element={currentUser ? <Navigate to="/" replace /> : <AuthPage />}
        />
        <Route
          path="/"
          element={currentUser ? <AppLayout /> : <Navigate to="/auth" replace />}
        >
          <Route index element={<DashboardPage />} />
          <Route path="exercises" element={<ExercisesPage />} />
          <Route path="planner" element={<PlannerPage />} />
          <Route path="session" element={<WorkoutSessionPage />} />
          <Route path="progress" element={<ProgressPage />} />
          <Route path="nutrition" element={<NutritionPage />} />
          <Route path="tools" element={<ToolsPage />} />
          <Route path="reports" element={<ReportsPage />} />
          <Route path="admin" element={<AdminPage />} />
          <Route path="profile" element={<ProfilePage />} />
        </Route>
        <Route path="*" element={<Navigate to={currentUser ? '/' : '/auth'} replace />} />
      </Routes>
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <HashRouter>
          <AppRoutes />
        </HashRouter>
      </AppProvider>
    </ErrorBoundary>
  );
}
