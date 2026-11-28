import React, { useState } from 'react';
import { useJob } from '../../context/JobContext';
import { useAuth } from '../../context/AuthContext';
import {
  ArrowLeft,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  MapPin,
  IndianRupee,
  Briefcase,
  AlertCircle,
  Sun,
  Moon,
  Sparkles,
  SlidersHorizontal,
  Check,
  Search
} from 'lucide-react';

export function JobsFeed() {
  const { user } = useAuth();
  const {
    setActivePage,
    theme,
    toggleTheme,
    primaryMatches,
    stretchJobs,
    strictExperienceFilter,
    setStrictExperienceFilter,
    showStretchRoles,
    setShowStretchRoles,
    minScoreFilter,
    setMinScoreFilter,
    selectedCityFilter,
    setSelectedCityFilter,
    searchQuery,
    setSearchQuery,
    prefs,
    setPrefs,
    activeResume,
    isSyncingJobs,
    searchLiveJobs
  } = useJob();

  const [expandedJobId, setExpandedJobId] = useState(null);

  const toggleExpand = (id) => {
    setExpandedJobId(prev => (prev === id ? null : id));
  };

  const availableCities = ['ALL', 'Bengaluru', 'Hyderabad', 'Pune', 'Remote'];

  return (
    <div className="min-h-screen relative z-10 flex flex-col">
      {/* Top Header */}
      <header className="border-b border-purple-100/50 dark:border-purple-950/40 bg-white/60 dark:bg-[#0B0B12]/70 backdrop-blur-md px-6 py-4 sticky top-0 z-20 transition-colors">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setActivePage('SETUP')}
              className="inline-flex items-center gap-2 py-2 px-3.5 rounded-xl border border-purple-200/60 dark:border-purple-900/50 bg-white/70 dark:bg-zinc-900/60 text-xs font-semibold text-[#1E1B26] dark:text-white hover:bg-purple-50/50 dark:hover:bg-zinc-800 transition-all cursor-pointer shadow-2xs"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Setup</span>
            </button>

            <div className="hidden sm:block h-4 w-px bg-purple-200 dark:bg-purple-900/50" />

            <div className="hidden sm:block">
              <span className="text-sm font-semibold text-[#1E1B26] dark:text-white">
                Matching Openings for {prefs.targetRole || 'Software Engineer'}
              </span>
              <span className="ml-2 text-xs text-[#7E7A8D] dark:text-zinc-400">
                ({primaryMatches.length} {primaryMatches.length === 1 ? 'match' : 'matches'})
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={toggleTheme}
              className="p-2 rounded-xl border border-purple-100 dark:border-purple-950/60 bg-white/70 dark:bg-zinc-900/60 text-[#4A4754] dark:text-zinc-300 hover:text-[#1E1B26] dark:hover:text-white transition-all cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-indigo-600" />}
            </button>

            <button
              type="button"
              disabled={isSyncingJobs}
              onClick={() => searchLiveJobs()}
              className="inline-flex items-center gap-1.5 py-1.5 px-3 rounded-xl bg-purple-50 dark:bg-purple-950/60 border border-purple-200/60 dark:border-purple-800/40 text-xs font-semibold text-[#6366F1] dark:text-purple-300 hover:bg-purple-100 transition-all cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{isSyncingJobs ? 'Refreshing...' : 'Refresh Matches'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Feed Container */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-8 space-y-6">
        
        {/* Quick Tinker Bar */}
        <div className="glass-panel rounded-2xl p-4 sm:p-5 transition-all space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#1E1B26] dark:text-white">
              <SlidersHorizontal className="w-4 h-4 text-[#6366F1]" />
              <span>Quick Tinker Bar</span>
            </div>

            {/* Strict Experience Toggle Pill (Option 3) */}
            <button
              type="button"
              onClick={() => setStrictExperienceFilter(prev => !prev)}
              className={`inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-full border transition-all cursor-pointer ${
                strictExperienceFilter
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border-emerald-300/60 dark:border-emerald-800/40'
                  : 'bg-white/60 dark:bg-zinc-900/40 text-[#7E7A8D] dark:text-zinc-400 border-purple-200/50 dark:border-purple-900/40'
              }`}
            >
              {strictExperienceFilter && <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />}
              <span>Strict Experience ({prefs.yoeOverride}y max)</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-center pt-1 border-t border-purple-100/40 dark:border-purple-950/40">
            {/* City Location Pills */}
            <div className="md:col-span-4 flex items-center gap-1.5 flex-wrap">
              <span className="text-[11px] text-[#7E7A8D] dark:text-zinc-400 mr-1">Hub:</span>
              {availableCities.map(city => (
                <button
                  key={city}
                  type="button"
                  onClick={() => setSelectedCityFilter(city)}
                  className={`text-xs px-2.5 py-1 rounded-full border transition-all cursor-pointer ${
                    selectedCityFilter === city
                      ? 'bg-[#6366F1] text-white border-[#6366F1] shadow-2xs'
                      : 'bg-white/60 dark:bg-zinc-900/40 border-purple-100 dark:border-purple-950 text-[#5D5A68] dark:text-zinc-400 hover:border-purple-200'
                  }`}
                >
                  {city}
                </button>
              ))}
            </div>

            {/* Min Match Score Slider */}
            <div className="md:col-span-2 flex items-center gap-1.5">
              <span className="text-[11px] text-[#7E7A8D] dark:text-zinc-400 shrink-0">Fit:</span>
              <input
                type="range"
                min="10"
                max="85"
                step="5"
                value={minScoreFilter}
                onChange={(e) => setMinScoreFilter(parseInt(e.target.value))}
                className="w-full"
              />
              <span className="text-xs font-bold text-[#6366F1] dark:text-purple-300 shrink-0">
                {minScoreFilter}%
              </span>
            </div>

            {/* Min CTC Target Slider */}
            <div className="md:col-span-3 flex items-center gap-1.5">
              <span className="text-[11px] text-[#7E7A8D] dark:text-zinc-400 shrink-0">Min CTC:</span>
              <input
                type="range"
                min="3"
                max="45"
                step="1"
                value={prefs.minLpa || 10}
                onChange={(e) => setPrefs(prev => ({ ...prev, minLpa: parseInt(e.target.value) }))}
                className="w-full"
              />
              <span className="text-xs font-bold text-[#10B981] dark:text-emerald-400 shrink-0 whitespace-nowrap">
                {prefs.minLpa || 10} LPA
              </span>
            </div>

            {/* Keyword Filter Input */}
            <div className="md:col-span-3 relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#9A96A8]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter title / company..."
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-white/70 dark:bg-zinc-900/60 border border-purple-100 dark:border-purple-950/60 rounded-xl text-[#1E1B26] dark:text-white outline-none focus:border-[#6366F1]"
              />
            </div>
          </div>
        </div>

        {/* Primary Matched Jobs Feed */}
        <div className="space-y-4">
          {primaryMatches.length === 0 ? (
            <div className="glass-panel rounded-2xl p-10 text-center space-y-3">
              <div className="w-10 h-10 mx-auto rounded-full bg-purple-50 dark:bg-purple-950/50 text-[#6366F1] flex items-center justify-center">
                <Briefcase className="w-5 h-5" />
              </div>
              <h3 className="text-sm font-semibold text-[#1E1B26] dark:text-white">
                No matching openings in this filter
              </h3>
              <p className="text-xs text-[#7E7A8D] dark:text-zinc-400 max-w-md mx-auto">
                Try lowering the minimum score slider or widening your preferred hubs in the tinker bar above.
              </p>
            </div>
          ) : (
            primaryMatches.map(job => {
              const isExpanded = expandedJobId === job.id;
              const isHighMatch = job.matchScore >= 75;

              return (
                <div
                  key={job.id}
                  className="glass-panel rounded-2xl p-5 sm:p-6 transition-all hover:border-purple-300 dark:hover:border-purple-800 shadow-xs"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    
                    {/* Left: Score Badge & Core Details */}
                    <div className="flex items-start gap-4">
                      {/* Match Score Indicator */}
                      <div className="shrink-0 flex flex-col items-center justify-center w-14 h-14 rounded-2xl bg-emerald-50/80 dark:bg-emerald-950/40 border border-emerald-200/70 dark:border-emerald-800/50 text-emerald-800 dark:text-emerald-300 shadow-2xs">
                        <span className="text-base font-extrabold tracking-tight">{job.matchScore}%</span>
                        <span className="text-[9px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 -mt-0.5">Match</span>
                      </div>

                      {/* Job Title & Metadata */}
                      <div className="space-y-1">
                        <h3 className="text-sm sm:text-base font-bold text-[#1E1B26] dark:text-white">
                          {job.title}
                        </h3>

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#5D5A68] dark:text-zinc-300">
                          <span className="font-semibold text-[#1E1B26] dark:text-zinc-100">{job.company}</span>
                          <span>•</span>
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-[#7E7A8D]" />
                            {job.city} ({job.workMode})
                          </span>
                          <span>•</span>
                          <span className="inline-flex items-center gap-1 font-semibold text-[#10B981]">
                            <IndianRupee className="w-3 h-3" />
                            {job.minLpa} - {job.maxLpa} LPA
                          </span>
                          <span>•</span>
                          <span>{job.minYoe}-{job.maxYoe} yrs exp</span>
                        </div>
                      </div>
                    </div>

                    {/* Right: Actions */}
                    <div className="flex items-center gap-2.5 sm:self-center shrink-0">
                      <button
                        type="button"
                        onClick={() => toggleExpand(job.id)}
                        className="p-2 rounded-xl border border-purple-100 dark:border-purple-900/50 hover:bg-purple-50/60 dark:hover:bg-zinc-800 text-[#5D5A68] dark:text-zinc-300 text-xs font-medium inline-flex items-center gap-1 transition-all cursor-pointer"
                      >
                        <span>Details</span>
                        {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                      </button>

                      {job.applyUrl && (
                        <a
                          href={job.applyUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="py-2 px-4 rounded-xl bg-gradient-to-r from-[#4F46E5] to-[#7C3AED] hover:from-[#4338CA] hover:to-[#6D28D9] text-white text-xs font-semibold shadow-xs inline-flex items-center gap-1.5 transition-all"
                        >
                          <span>Apply</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  </div>

                  {/* Skills Match Summary Chips */}
                  <div className="mt-4 pt-3 border-t border-purple-100/50 dark:border-purple-950/40 flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] text-[#7E7A8D] dark:text-zinc-400 mr-1">Skills:</span>
                    {job.matchedSkills?.map(s => (
                      <span
                        key={s}
                        className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 border border-emerald-200/60 dark:border-emerald-800/40"
                      >
                        ✓ {s}
                      </span>
                    ))}
                    {job.missingSkills?.slice(0, 3).map(s => (
                      <span
                        key={s}
                        className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-zinc-100 dark:bg-zinc-800/70 text-zinc-600 dark:text-zinc-400 border border-zinc-200/60 dark:border-zinc-700/50"
                      >
                        + {s}
                      </span>
                    ))}
                  </div>

                  {/* Expandable Details Section */}
                  {isExpanded && (
                    <div className="mt-4 pt-4 border-t border-purple-100/60 dark:border-purple-950/40 text-xs text-[#4A4754] dark:text-zinc-300 space-y-2">
                      <p className="leading-relaxed">
                        {job.description || 'Verified job requisition. Detailed tech stack and application instructions are available on the source portal.'}
                      </p>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Option 3: Collapsible Stretch Roles Drawer */}
        {strictExperienceFilter && stretchJobs.length > 0 && (
          <div className="mt-8 pt-4 border-t border-purple-200/40 dark:border-purple-950/40">
            <button
              type="button"
              onClick={() => setShowStretchRoles(prev => !prev)}
              className="w-full py-3 px-5 rounded-2xl border border-amber-200/60 dark:border-amber-900/40 bg-amber-50/40 dark:bg-amber-950/20 text-xs font-semibold text-amber-900 dark:text-amber-200 flex items-center justify-between transition-all cursor-pointer"
            >
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <span>
                  {stretchJobs.length} Senior openings requiring more than {prefs.yoeOverride} years experience
                </span>
              </div>
              <div className="flex items-center gap-1 text-[11px] font-medium">
                <span>{showStretchRoles ? 'Hide stretch roles' : 'View stretch roles'}</span>
                {showStretchRoles ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </div>
            </button>

            {showStretchRoles && (
              <div className="mt-4 space-y-3 pl-2 sm:pl-4 border-l-2 border-amber-300 dark:border-amber-700">
                {stretchJobs.map(job => (
                  <div
                    key={job.id}
                    className="glass-panel rounded-2xl p-4 sm:p-5 opacity-85 hover:opacity-100 transition-opacity"
                  >
                    <div className="flex items-center justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="text-sm font-bold text-[#1E1B26] dark:text-white">{job.title}</h4>
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-300">
                            Requires {job.minYoe}+ yrs (You: {prefs.yoeOverride} yrs)
                          </span>
                        </div>
                        <span className="text-xs text-[#6B6877] dark:text-zinc-400 mt-0.5 block">
                          {job.company} • {job.city} • {job.minLpa}-{job.maxLpa} LPA
                        </span>
                      </div>

                      {job.applyUrl && (
                        <a
                          href={job.applyUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="py-1.5 px-3 rounded-xl border border-purple-200 dark:border-purple-800 text-xs font-semibold text-[#6366F1] dark:text-purple-300 inline-flex items-center gap-1"
                        >
                          <span>Apply</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

      </main>
    </div>
  );
}
