import React from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { JobProvider, useJob } from './context/JobContext';
import { AuthPage } from './components/auth/AuthPage';
import { SetupPage } from './components/setup/SetupPage';
import { JobsFeed } from './components/jobs/JobsFeed';

function MainApp() {
  const { isAuthenticated, isLoadingSession } = useAuth();
  const { activePage = 'SETUP', toast = null } = useJob();

  // 1. Initial Session Hydration State
  if (isLoadingSession) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-[#FAF8FD] dark:bg-[#0A0A10]">
        <div className="w-8 h-8 border-2 border-[#6366F1] border-t-transparent rounded-full animate-spin" />
        <span className="text-xs text-[#7E7A8D] dark:text-zinc-400 font-medium">Loading session...</span>
      </div>
    );
  }

  // 2. Unauthenticated Gate: Clean Login / Sign Up Page
  if (!isAuthenticated) {
    return <AuthPage />;
  }

  // 3. Authenticated 2-Page Workstation
  return (
    <div className="min-h-screen relative selection:bg-[#6366F1] selection:text-white">
      {/* Subtle Ambient Living Background Mesh */}
      <div className="ambient-bg">
        <div className="ambient-orb-1" />
        <div className="ambient-orb-2" />
      </div>

      {/* Dynamic 2-Page Flow */}
      {activePage === 'SETUP' && <SetupPage />}
      {activePage === 'JOBS' && <JobsFeed />}

      {/* Clean Notification Toast */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 glass-panel !bg-[#1E1B26] dark:!bg-[#12121A] text-white px-4 py-2.5 rounded-xl shadow-lg text-xs font-medium flex items-center gap-2 border border-purple-500/20 animate-in fade-in slide-in-from-bottom-2 duration-200">
          <span
            className={`w-2 h-2 rounded-full ${
              toast.type === 'warn' ? 'bg-[#F59E0B]' : toast.type === 'success' ? 'bg-[#10B981]' : 'bg-[#6366F1]'
            }`}
          />
          <span>{toast.msg}</span>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <JobProvider>
        <MainApp />
      </JobProvider>
    </AuthProvider>
  );
}

