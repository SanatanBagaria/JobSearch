import React, { useState, useRef } from 'react';
import { useJob } from '../../context/JobContext';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import {
  UploadCloud,
  FileText,
  Trash2,
  CheckCircle2,
  RotateCcw,
  Sun,
  Moon,
  LogOut,
  ArrowRight,
  Plus,
  X,
  Sparkles
} from 'lucide-react';

export function SetupPage() {
  const { user, logout } = useAuth();
  const {
    theme,
    toggleTheme,
    resumes,
    activeResume,
    selectedResumeId,
    setSelectedResumeId,
    addResume,
    deleteResume,
    setPrimaryResume,
    restoreActiveResume,
    prefs,
    setPrefs,
    searchLiveJobs,
    isSyncingJobs,
    triggerToast
  } = useJob();

  const fileInputRef = useRef(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [newSkillInput, setNewSkillInput] = useState('');

  // Handle file drop / upload
  const handleFileUpload = async (file) => {
    if (!file) return;
    const allowed = ['.pdf', '.docx', '.doc', '.txt'];
    const ext = '.' + file.name.split('.').pop().toLowerCase();
    if (!allowed.includes(ext)) {
      triggerToast('Please upload a PDF or DOCX file.', 'warn');
      return;
    }

    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      if (user?.id) formData.append('user_id', user.id);

      const newResume = await api.uploadResume(formData);
      addResume(newResume);
      triggerToast('Resume analyzed and added to vault!', 'success');
    } catch (err) {
      triggerToast(err.message || 'Failed to parse resume.', 'warn');
    } finally {
      setIsUploading(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileUpload(e.dataTransfer.files[0]);
    }
  };

  // Add / remove skill tags
  const handleAddSkill = (e) => {
    e?.preventDefault();
    const trimmed = newSkillInput.trim();
    if (!trimmed) return;
    if (prefs.focusSkills.map(s => s.toLowerCase()).includes(trimmed.toLowerCase())) {
      setNewSkillInput('');
      return;
    }
    setPrefs(prev => ({
      ...prev,
      focusSkills: [...prev.focusSkills, trimmed]
    }));
    setNewSkillInput('');
  };

  const handleRemoveSkill = (skillToRemove) => {
    setPrefs(prev => ({
      ...prev,
      focusSkills: prev.focusSkills.filter(s => s !== skillToRemove)
    }));
  };

  // Toggle location chip
  const toggleLocation = (loc) => {
    setPrefs(prev => {
      const exists = prev.locations.includes(loc);
      const updated = exists
        ? prev.locations.filter(l => l !== loc)
        : [...prev.locations, loc];
      return { ...prev, locations: updated.length ? updated : ['Remote'] };
    });
  };

  // Toggle work mode
  const toggleWorkMode = (mode) => {
    setPrefs(prev => {
      const exists = prev.workModes.includes(mode);
      const updated = exists
        ? prev.workModes.filter(m => m !== mode)
        : [...prev.workModes, mode];
      return { ...prev, workModes: updated.length ? updated : ['Remote'] };
    });
  };

  const availableCities = ['Bengaluru', 'Hyderabad', 'Pune', 'NCR (Delhi/Gurgaon)', 'Mumbai', 'Chennai', 'Remote'];
  const suggestedRoles = activeResume?.suggestedRoles || ['Backend Engineer', 'Software Engineer', 'Fullstack Developer'];

  return (
    <div className="min-h-screen relative z-10 flex flex-col">
      {/* Top Studio Header */}
      <header className="border-b border-purple-100/50 dark:border-purple-950/40 bg-white/60 dark:bg-[#0B0B12]/70 backdrop-blur-md px-6 py-4 transition-colors">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-[#4F46E5] to-[#7C3AED] flex items-center justify-center text-white shadow-sm shadow-indigo-500/20">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <span className="font-semibold text-base tracking-tight text-[#1E1B26] dark:text-white">
                Job Targeter
              </span>
              <span className="hidden sm:inline-block ml-2.5 text-[11px] font-medium tracking-wide uppercase px-2 py-0.5 rounded-full bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border border-purple-200/50 dark:border-purple-800/40">
                Setup &amp; Preferences
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Theme Toggle Button */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle Theme"
              className="p-2 rounded-xl border border-purple-100 dark:border-purple-950/60 bg-white/70 dark:bg-zinc-900/60 text-[#4A4754] dark:text-zinc-300 hover:text-[#1E1B26] dark:hover:text-white transition-all cursor-pointer shadow-xs"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-indigo-600" />}
            </button>

            {/* User Profile Info */}
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl border border-purple-100 dark:border-purple-950/60 bg-white/50 dark:bg-zinc-900/40 text-xs text-[#5D5A68] dark:text-zinc-300">
              <span className="w-2 h-2 rounded-full bg-[#10B981]" />
              <span className="max-w-[150px] truncate font-medium">{user?.name || user?.email || 'Candidate'}</span>
            </div>

            {/* Logout */}
            <button
              type="button"
              onClick={logout}
              title="Sign Out"
              className="p-2 rounded-xl text-[#787586] hover:text-[#EF4444] hover:bg-red-50/50 dark:hover:bg-red-950/20 transition-all cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Setup Workspace */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* LEFT COLUMN: Resume Vault (col-span-5) */}
          <div className="lg:col-span-5 space-y-5">
            <div className="glass-panel rounded-2xl p-6 transition-all">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-base font-semibold text-[#1E1B26] dark:text-white">Resume Vault</h2>
                  <p className="text-xs text-[#6B6877] dark:text-zinc-400 mt-0.5">
                    Your active document drives AI semantic job scoring
                  </p>
                </div>
                <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-purple-50 dark:bg-purple-950/50 text-purple-700 dark:text-purple-300">
                  {resumes.length} {resumes.length === 1 ? 'file' : 'files'}
                </span>
              </div>

              {/* Drag & Drop Upload Zone */}
              <div
                onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all ${
                  isDragging
                    ? 'border-[#6366F1] bg-indigo-50/40 dark:bg-indigo-950/30'
                    : 'border-purple-200/70 dark:border-purple-900/50 hover:border-purple-300 dark:hover:border-purple-700 bg-white/40 dark:bg-zinc-900/30'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.docx,.doc,.txt"
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files && e.target.files[0]) {
                      handleFileUpload(e.target.files[0]);
                    }
                  }}
                />

                <div className="w-10 h-10 mx-auto mb-2.5 rounded-xl bg-purple-100/70 dark:bg-purple-950/60 text-[#6366F1] dark:text-purple-300 flex items-center justify-center">
                  <UploadCloud className="w-5 h-5" />
                </div>
                <span className="block text-xs font-semibold text-[#1E1B26] dark:text-white">
                  {isUploading ? 'Parsing with Gemini AI...' : 'Drag & drop or click to upload'}
                </span>
                <span className="block text-[11px] text-[#7E7A8D] dark:text-zinc-400 mt-1">
                  Accepts PDF, DOCX (up to 10 MB)
                </span>
              </div>

              {/* Uploaded Resumes List */}
              <div className="mt-5 space-y-2.5">
                {resumes.length === 0 ? (
                  <div className="p-4 rounded-xl border border-purple-100/50 dark:border-purple-950/30 bg-purple-50/30 dark:bg-zinc-900/20 text-center">
                    <p className="text-xs text-[#7E7A8D] dark:text-zinc-400">
                      No resume uploaded yet. Upload your PDF to auto-fill your target skills and experience.
                    </p>
                  </div>
                ) : (
                  resumes.map(r => {
                    const isActive = r.id === (selectedResumeId || activeResume?.id);
                    return (
                      <div
                        key={r.id}
                        onClick={() => setSelectedResumeId(r.id)}
                        className={`p-3.5 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-3 ${
                          isActive
                            ? 'border-[#6366F1]/50 bg-indigo-50/50 dark:bg-indigo-950/30 shadow-xs'
                            : 'border-purple-100/70 dark:border-purple-950/40 bg-white/50 dark:bg-zinc-900/40 hover:bg-purple-50/30 dark:hover:bg-zinc-800/40'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <FileText className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#6366F1]' : 'text-[#8C889C] dark:text-zinc-400'}`} />
                          <div className="min-w-0">
                            <span className="block text-xs font-medium text-[#1E1B26] dark:text-white truncate">
                              {r.label || r.filename}
                            </span>
                            <span className="block text-[10px] text-[#7E7A8D] dark:text-zinc-400 mt-0.5">
                              {r.yoe || 3} yrs exp • {r.skills?.length || 0} skills
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {isActive ? (
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#10B981]/15 text-[#10B981] flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3" />
                              Active
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={(e) => { e.stopPropagation(); setPrimaryResume(r.id); }}
                              className="text-[11px] text-[#6366F1] hover:underline"
                            >
                              Set Active
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={(e) => { e.stopPropagation(); deleteResume(r.id); }}
                            className="p-1 rounded-md text-[#A29EAF] hover:text-[#EF4444] hover:bg-red-50 dark:hover:bg-red-950/30 transition-all cursor-pointer"
                            title="Delete resume"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: Target Preferences (col-span-7) */}
          <div className="lg:col-span-7 space-y-6">
            <div className="glass-panel rounded-2xl p-6 sm:p-7 space-y-6 transition-all">
              
              {/* Header with Restore Button */}
              <div className="flex items-center justify-between pb-3 border-b border-purple-100/60 dark:border-purple-950/40">
                <div>
                  <h2 className="text-base font-semibold text-[#1E1B26] dark:text-white">Target Preferences</h2>
                  <p className="text-xs text-[#6B6877] dark:text-zinc-400 mt-0.5">
                    Tune how the scoring engine matches live vacancies
                  </p>
                </div>

                {activeResume?.originalParsed && (
                  <button
                    type="button"
                    onClick={restoreActiveResume}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6366F1] dark:text-purple-300 hover:text-[#4F46E5] dark:hover:text-purple-200 transition-colors cursor-pointer"
                    title="Reset all fields back to raw Gemini extraction"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Restore original resume data</span>
                  </button>
                )}
              </div>

              {/* 1. Target Role with Suggested Roles */}
              <div>
                <label className="block text-xs font-semibold text-[#2D2A38] dark:text-zinc-200 mb-1.5">
                  Target Job Role
                </label>
                <input
                  type="text"
                  value={prefs.targetRole}
                  onChange={(e) => setPrefs(prev => ({ ...prev, targetRole: e.target.value }))}
                  placeholder="e.g. Backend Engineer, Fullstack SDE"
                  className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-white/70 dark:bg-zinc-900/60 border border-purple-200/60 dark:border-purple-900/50 rounded-xl focus:border-[#6366F1] focus:ring-1 focus:ring-[#6366F1] text-[#1E1B26] dark:text-white outline-none transition-all"
                />

                {/* Suggested Roles Chips */}
                {suggestedRoles && suggestedRoles.length > 0 && (
                  <div className="mt-2.5 flex items-center gap-1.5 flex-wrap">
                    <span className="text-[11px] text-[#7E7A8D] dark:text-zinc-400">Suggested for your resume:</span>
                    {suggestedRoles.map((role) => (
                      <button
                        key={role}
                        type="button"
                        onClick={() => setPrefs(prev => ({ ...prev, targetRole: role }))}
                        className={`text-[11px] px-2.5 py-0.5 rounded-full border transition-all cursor-pointer ${
                          prefs.targetRole === role
                            ? 'bg-[#6366F1] text-white border-[#6366F1]'
                            : 'bg-purple-50/70 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 border-purple-200/60 dark:border-purple-800/40 hover:bg-purple-100/70'
                        }`}
                      >
                        {role}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* 2. Experience Slider */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-semibold text-[#2D2A38] dark:text-zinc-200">
                    Years of Experience (YoE)
                  </label>
                  <span className="text-xs font-bold text-[#6366F1] dark:text-purple-300">
                    {prefs.yoeOverride} {prefs.yoeOverride === 1 ? 'Year' : 'Years'}
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="12"
                  step="0.5"
                  value={prefs.yoeOverride}
                  onChange={(e) => setPrefs(prev => ({ ...prev, yoeOverride: parseFloat(e.target.value) }))}
                  className="w-full"
                />
                <div className="flex justify-between text-[10px] text-[#8C889C] dark:text-zinc-500 mt-1">
                  <span>Fresher / 0 yrs</span>
                  <span>Senior / 6 yrs</span>
                  <span>Lead / 12+ yrs</span>
                </div>
              </div>

              {/* 3. Skill Cloud (Interactive Tags) */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-semibold text-[#2D2A38] dark:text-zinc-200">
                    Core Skills to Match ({prefs.focusSkills.length})
                  </label>
                  <span className="text-[11px] text-[#7E7A8D] dark:text-zinc-400">
                    Click ✕ to remove, or type to add
                  </span>
                </div>

                {/* Tag Pills */}
                <div className="flex flex-wrap gap-2 p-3 rounded-xl border border-purple-100/70 dark:border-purple-950/40 bg-white/40 dark:bg-zinc-900/30 min-h-[58px]">
                  {prefs.focusSkills.map(skill => (
                    <span
                      key={skill}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-purple-50/80 dark:bg-purple-950/50 text-purple-950 dark:text-purple-200 border border-purple-200/60 dark:border-purple-800/40 shadow-2xs group"
                    >
                      <span>{skill}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveSkill(skill)}
                        className="text-purple-400 hover:text-red-500 transition-colors cursor-pointer"
                        title={`Remove ${skill}`}
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}

                  {/* Add skill input form */}
                  <form onSubmit={handleAddSkill} className="inline-flex items-center gap-1">
                    <input
                      type="text"
                      value={newSkillInput}
                      onChange={(e) => setNewSkillInput(e.target.value)}
                      placeholder="+ Add skill..."
                      className="px-2 py-0.5 text-xs bg-transparent border-none text-[#1E1B26] dark:text-white outline-none w-24 placeholder:text-[#A29EAF]"
                    />
                    {newSkillInput.trim() && (
                      <button
                        type="submit"
                        className="p-1 text-xs bg-[#6366F1] text-white rounded-md cursor-pointer hover:bg-[#4F46E5]"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    )}
                  </form>
                </div>
              </div>

              {/* 4. Work Modes (Segmented Toggle) */}
              <div>
                <label className="block text-xs font-semibold text-[#2D2A38] dark:text-zinc-200 mb-2">
                  Work Mode
                </label>
                <div className="flex p-1 rounded-xl bg-purple-50/50 dark:bg-zinc-900/50 border border-purple-100/60 dark:border-purple-950/40">
                  {['Remote', 'Hybrid', 'Onsite'].map(mode => {
                    const isSelected = prefs.workModes.includes(mode);
                    return (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => toggleWorkMode(mode)}
                        className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-white dark:bg-zinc-800 text-[#1E1B26] dark:text-white shadow-xs'
                            : 'text-[#7E7A8D] dark:text-zinc-400 hover:text-[#1E1B26] dark:hover:text-white'
                        }`}
                      >
                        {mode}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 5. Preferred Cities (Chips) */}
              <div>
                <label className="block text-xs font-semibold text-[#2D2A38] dark:text-zinc-200 mb-2">
                  Target Locations
                </label>
                <div className="flex flex-wrap gap-2">
                  {availableCities.map(city => {
                    const isSelected = prefs.locations.includes(city);
                    return (
                      <button
                        key={city}
                        type="button"
                        onClick={() => toggleLocation(city)}
                        className={`text-xs px-3 py-1.5 rounded-full border transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-[#6366F1] text-white border-[#6366F1] shadow-2xs'
                            : 'bg-white/60 dark:bg-zinc-900/40 border-purple-200/60 dark:border-purple-900/40 text-[#4A4754] dark:text-zinc-300 hover:border-purple-300 dark:hover:border-purple-700'
                        }`}
                      >
                        {city}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 6. Minimum CTC Expected */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-semibold text-[#2D2A38] dark:text-zinc-200">
                    Minimum Target CTC
                  </label>
                  <span className="text-xs font-bold text-[#6366F1] dark:text-purple-300">
                    {prefs.minLpa} LPA
                  </span>
                </div>
                <input
                  type="range"
                  min="3"
                  max="55"
                  step="1"
                  value={prefs.minLpa}
                  onChange={(e) => setPrefs(prev => ({ ...prev, minLpa: parseInt(e.target.value) }))}
                  className="w-full"
                />
              </div>

              {/* PRIMARY ACTION: Find Matching Jobs */}
              <div className="pt-3">
                <button
                  type="button"
                  disabled={isSyncingJobs}
                  onClick={() => searchLiveJobs()}
                  className="w-full py-3.5 px-6 rounded-xl bg-gradient-to-r from-[#4F46E5] to-[#7C3AED] hover:from-[#4338CA] hover:to-[#6D28D9] text-white text-sm font-semibold shadow-md shadow-indigo-500/20 flex items-center justify-center gap-2.5 transition-all cursor-pointer"
                >
                  <span>{isSyncingJobs ? 'Aggregating verified openings...' : 'Find Matching Jobs'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <p className="text-center text-[11px] text-[#7E7A8D] dark:text-zinc-400 mt-2">
                  Matches {prefs.focusSkills.length} skills against verified Indian openings in {prefs.locations.join(', ')}
                </p>
              </div>

            </div>
          </div>

        </div>
      </main>
    </div>
  );
}
