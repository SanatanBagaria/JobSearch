import React, { useState } from 'react';
import {
  Briefcase, FileText, User, LogOut, ChevronLeft, ChevronRight,
  CheckCircle2, Plus
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useJob } from '../../context/JobContext';

export function Sidebar() {
  const { user, logout } = useAuth();
  const { activePage, setActivePage, resumes, activeResume, setPrimaryResume, setShowUploadModal } = useJob();
  const [isCollapsed, setIsCollapsed] = useState(false);

  // Compute clean plain monogram initials (e.g. "AS" or "U")
  const getInitials = (name) => {
    if (!name) return 'U';
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return parts[0].slice(0, 2).toUpperCase();
  };

  return (
    <aside
      className={`bg-[#F7F6F3] border-r border-[#ECEAE4] flex flex-col justify-between transition-all duration-200 select-none ${
        isCollapsed ? 'w-16' : 'w-64'
      }`}
    >
      {/* Top Section */}
      <div className="p-3 space-y-4">
        {/* Brand / Logo + Collapse Toggle */}
        <div className="flex items-center justify-between px-1.5 py-1">
          {!isCollapsed && (
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-[#2E7D32]/10 text-[#2E7D32] flex items-center justify-center font-bold text-sm">
                JT
              </div>
              <span className="font-semibold text-sm tracking-tight text-[#37352F]">
                Job Targeter
              </span>
            </div>
          )}
          <button
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="p-1 hover:bg-[#EAE8E1] rounded-md text-[#787774] transition-colors cursor-pointer ml-auto"
            title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        {/* User Profile Card (Plain Neutral Monogram Icon - No Photo) */}
        <div
          onClick={() => setActivePage('PROFILE')}
          className={`group flex items-center gap-2.5 p-2 rounded-xl border border-transparent hover:border-[#ECEAE4] hover:bg-white transition-all cursor-pointer ${
            activePage === 'PROFILE' ? 'bg-white border-[#ECEAE4] shadow-xs' : ''
          }`}
          title="Click to view and edit profile"
        >
          {/* Plain Neutral Profile Icon */}
          <div className="w-8 h-8 rounded-full bg-[#E8E6DF] text-[#37352F] flex items-center justify-center font-semibold text-xs border border-[#D3D0C7] shrink-0">
            {getInitials(user?.name)}
          </div>

          {!isCollapsed && (
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold text-[#37352F] truncate group-hover:text-[#2E7D32] transition-colors">
                {user?.name || user?.email?.split('@')[0] || 'My Account'}
              </div>
              <div className="text-[11px] text-[#787774] truncate">
                {user?.role || 'Profile Settings'}
              </div>
            </div>
          )}
        </div>

        {/* Primary Navigation Links */}
        <nav className="space-y-1">
          <button
            onClick={() => setActivePage('JOBS')}
            className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
              activePage === 'JOBS'
                ? 'bg-white text-[#37352F] shadow-xs border border-[#ECEAE4]'
                : 'text-[#787774] hover:text-[#37352F] hover:bg-[#EAE8E1]/60'
            }`}
          >
            <Briefcase className="w-4 h-4 shrink-0 text-[#2E7D32]" />
            {!isCollapsed && <span>Matched Jobs</span>}
          </button>

          <button
            onClick={() => setActivePage('RESUMES')}
            className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
              activePage === 'RESUMES'
                ? 'bg-white text-[#37352F] shadow-xs border border-[#ECEAE4]'
                : 'text-[#787774] hover:text-[#37352F] hover:bg-[#EAE8E1]/60'
            }`}
          >
            <FileText className="w-4 h-4 shrink-0 text-[#1D64B4]" />
            {!isCollapsed && (
              <div className="flex-1 flex items-center justify-between">
                <span>Resumes</span>
                <span className="text-[10px] text-[#787774] bg-[#ECEAE4] px-1.5 py-0.2 rounded-md font-mono">
                  {resumes.length}
                </span>
              </div>
            )}
          </button>
        </nav>

        {/* Expanded Resume Quick Switcher list */}
        {!isCollapsed && (
          <div className="pt-2 border-t border-[#ECEAE4]/80">
            <div className="px-2 mb-1.5 flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-[#9B9A97]">
              <span>Active Vault</span>
              <button
                onClick={() => setShowUploadModal(true)}
                className="hover:text-[#37352F] transition-colors cursor-pointer"
                title="Upload another resume"
              >
                <Plus className="w-3 h-3" />
              </button>
            </div>
            {resumes.length === 0 ? (
              <div className="px-2 py-2 text-[11px] text-[#9B9A97] italic">
                No resumes uploaded yet
              </div>
            ) : (
              <div className="space-y-1">
                {resumes.map(r => {
                  const isActive = activeResume?.id === r.id;
                  return (
                    <button
                      key={r.id}
                      onClick={() => setPrimaryResume(r.id)}
                      className={`w-full text-left px-2 py-1.5 rounded-lg text-[11px] truncate flex items-center justify-between transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-[#2E7D32]/10 text-[#2E7D32] font-semibold'
                          : 'text-[#787774] hover:text-[#37352F] hover:bg-[#EAE8E1]/50'
                      }`}
                    >
                      <span className="truncate">{r.label}</span>
                      {isActive && <CheckCircle2 className="w-3 h-3 shrink-0 ml-1 text-[#2E7D32]" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Bottom Section: Profile Settings & Logout */}
      <div className="p-3 border-t border-[#ECEAE4] space-y-1">
        <button
          onClick={() => setActivePage('PROFILE')}
          className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
            activePage === 'PROFILE'
              ? 'bg-white text-[#37352F] shadow-xs border border-[#ECEAE4]'
              : 'text-[#787774] hover:text-[#37352F] hover:bg-[#EAE8E1]/60'
          }`}
          title="Account & Matching Preferences"
        >
          <User className="w-4 h-4 shrink-0 text-[#787774]" />
          {!isCollapsed && <span>Profile &amp; Preferences</span>}
        </button>

        <button
          onClick={logout}
          className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-medium text-[#C62828] hover:bg-[#FFEBEE] transition-colors cursor-pointer"
          title="Log out of session"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          {!isCollapsed && <span>Log Out</span>}
        </button>
      </div>
    </aside>
  );
}
