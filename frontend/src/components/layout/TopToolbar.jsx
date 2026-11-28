import React from 'react';
import { Search, SlidersHorizontal, Upload, RefreshCw, Sparkles, MapPin } from 'lucide-react';
import { useJob } from '../../context/JobContext';

export function TopToolbar() {
  const {
    searchQuery,
    setSearchQuery,
    setShowFilterModal,
    setShowUploadModal,
    isSyncingJobs,
    searchLiveJobs,
    searchForActiveResume,
    activeResume,
    selectedCityFilter
  } = useJob();

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      searchLiveJobs(searchQuery);
    }
  };

  return (
    <header className="h-14 bg-white border-b border-[#ECEAE4] px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-20">
      {/* Search Input Bar with Live Submit */}
      <form onSubmit={handleSearchSubmit} className="flex-1 max-w-md relative flex items-center gap-1.5">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#9B9A97]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search role (e.g. Embedded Engineer, VLSI, Python)..."
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-[#F7F6F3] hover:bg-[#F1F0EB] focus:bg-white border border-transparent focus:border-[#ECEAE4] rounded-xl outline-none transition-all placeholder:text-[#9B9A97]"
          />
        </div>
        <button
          type="submit"
          disabled={isSyncingJobs || !searchQuery.trim()}
          className="px-3 py-1.5 bg-[#37352F] hover:bg-[#201F1D] disabled:opacity-40 text-white rounded-xl text-xs font-semibold shrink-0 cursor-pointer transition-colors"
        >
          {isSyncingJobs ? 'Searching...' : 'Search'}
        </button>
      </form>

      {/* Action Buttons: Find for Resume, Modify Search, Upload Resume */}
      <div className="flex items-center gap-2">
        {/* Shortcut to search for active resume */}
        {activeResume && (
          <button
            onClick={searchForActiveResume}
            disabled={isSyncingJobs}
            className="hidden sm:flex items-center gap-1.5 py-1.5 px-3 bg-[#E8F5E9] hover:bg-[#C8E6C9] border border-[#C8E6C9] rounded-xl text-xs font-semibold text-[#2E7D32] transition-colors cursor-pointer"
            title={`Search live opportunities matching ${activeResume.label}`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Match Resume</span>
          </button>
        )}

        {/* City Quick Filter Badge */}
        {selectedCityFilter !== 'ALL' && (
          <div className="hidden sm:flex items-center gap-1 text-[11px] bg-[#F7F6F3] text-[#787774] px-2.5 py-1 rounded-lg border border-[#ECEAE4]">
            <MapPin className="w-3 h-3 text-[#2E7D32]" />
            <span>{selectedCityFilter}</span>
          </div>
        )}

        {/* Modify Search Button */}
        <button
          onClick={() => setShowFilterModal(true)}
          className="flex items-center gap-1.5 py-1.5 px-3 bg-white hover:bg-[#F7F6F3] border border-[#ECEAE4] rounded-xl text-xs font-medium text-[#37352F] transition-colors cursor-pointer"
          title="Adjust search filters, Indian hubs, and min score"
        >
          <SlidersHorizontal className="w-3.5 h-3.5 text-[#787774]" />
          <span>Filters</span>
        </button>

        {/* Upload Resume Primary Action Button */}
        <button
          onClick={() => setShowUploadModal(true)}
          className="flex items-center gap-1.5 py-1.5 px-3.5 bg-[#2E7D32] hover:bg-[#256829] text-white rounded-xl text-xs font-semibold shadow-xs transition-colors cursor-pointer"
          title="Upload & Parse Resume with Gemini 3 Flash"
        >
          <Upload className="w-3.5 h-3.5" />
          <span>Upload Resume</span>
        </button>
      </div>
    </header>
  );
}
