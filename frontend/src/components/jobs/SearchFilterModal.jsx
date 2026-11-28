import React from 'react';
import { X, SlidersHorizontal, Check } from 'lucide-react';
import { useJob } from '../../context/JobContext';
import { ALL_INDIAN_HUBS } from '../../constants/navigation';

export function SearchFilterModal() {
  const {
    showFilterModal,
    setShowFilterModal,
    minScoreFilter,
    setMinScoreFilter,
    selectedCityFilter,
    setSelectedCityFilter,
    experienceFilter,
    setExperienceFilter,
    filterByExperience,
    setFilterByExperience,
    prefs,
    setPrefs
  } = useJob();

  if (!showFilterModal) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/30 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white border border-[#ECEAE4] rounded-2xl shadow-xl max-w-md w-full p-6 space-y-5 animate-in fade-in zoom-in-95 duration-150">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-[#ECEAE4] pb-3">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-[#2E7D32]" />
            <h3 className="font-semibold text-sm text-[#37352F]">Modify Search Criteria</h3>
          </div>
          <button
            onClick={() => setShowFilterModal(false)}
            className="p-1 text-[#787774] hover:text-[#37352F] hover:bg-[#F7F6F3] rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 1. Experience Slider Filter */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-[#37352F]">
            <div className="flex items-center gap-2">
              <span>Experience Filter</span>
              <label className="inline-flex items-center gap-1.5 text-[11px] font-normal text-[#787774] cursor-pointer">
                <input
                  type="checkbox"
                  checked={filterByExperience}
                  onChange={(e) => setFilterByExperience(e.target.checked)}
                  className="rounded text-[#2E7D32] focus:ring-0 cursor-pointer"
                />
                <span>Active</span>
              </label>
            </div>
            <span className="text-[#2E7D32] bg-[#E8F5E9] px-2.5 py-0.5 rounded-full font-mono text-xs font-bold">
              {experienceFilter === 0 ? 'Fresher (0 Yrs)' : `${experienceFilter} Yrs Exp`}
            </span>
          </div>
          <input
            type="range"
            min="0"
            max="12"
            step="1"
            value={experienceFilter}
            onChange={(e) => setExperienceFilter(Number(e.target.value))}
            className="w-full accent-[#2E7D32] cursor-pointer"
          />
          <div className="flex justify-between text-[11px] text-[#9B9A97]">
            <span>Fresher (0y)</span>
            <span>Mid (3-5y)</span>
            <span>Senior (6-8y)</span>
            <span>Staff/Lead (10y+)</span>
          </div>
        </div>

        {/* 2. Min Match Threshold */}
        <div className="space-y-2 pt-2 border-t border-[#ECEAE4]">
          <div className="flex items-center justify-between text-xs font-semibold text-[#37352F]">
            <span>Minimum Match Score</span>
            <span className="text-[#2E7D32] bg-[#E8F5E9] px-2 py-0.5 rounded-full font-mono">
              {minScoreFilter}%
            </span>
          </div>
          <input
            type="range"
            min="30"
            max="90"
            step="5"
            value={minScoreFilter}
            onChange={(e) => setMinScoreFilter(Number(e.target.value))}
            className="w-full accent-[#2E7D32] cursor-pointer"
          />
          <div className="flex justify-between text-[11px] text-[#9B9A97]">
            <span>Broad (30%)</span>
            <span>Balanced (60%)</span>
            <span>Laser (90%)</span>
          </div>
        </div>

        {/* 2. Indian City Hub Filter */}
        <div className="space-y-2">
          <label className="block text-xs font-semibold text-[#37352F]">
            Preferred City Filter
          </label>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedCityFilter('ALL')}
              className={`px-2.5 py-1 text-xs rounded-lg transition-colors cursor-pointer ${
                selectedCityFilter === 'ALL'
                  ? 'bg-[#37352F] text-white font-medium'
                  : 'bg-[#F7F6F3] text-[#787774] hover:bg-[#EAE8E1]'
              }`}
            >
              All Hubs
            </button>
            {ALL_INDIAN_HUBS.map(hub => {
              const active = selectedCityFilter === hub;
              return (
                <button
                  key={hub}
                  type="button"
                  onClick={() => setSelectedCityFilter(hub)}
                  className={`px-2.5 py-1 text-xs rounded-lg transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#2E7D32] text-white font-medium'
                      : 'bg-[#F7F6F3] text-[#787774] hover:bg-[#EAE8E1]'
                  }`}
                >
                  {hub}
                </button>
              );
            })}
          </div>
        </div>

        {/* 3. Package Range Hint (₹ LPA) */}
        <div className="space-y-2 pt-2 border-t border-[#ECEAE4]">
          <div className="flex items-center justify-between text-xs font-semibold text-[#37352F]">
            <span>Minimum Target CTC</span>
            <span className="font-mono text-[#2E7D32]">₹{prefs.minLpa} LPA</span>
          </div>
          <input
            type="range"
            min="8"
            max="60"
            step="2"
            value={prefs.minLpa}
            onChange={(e) => setPrefs(prev => ({ ...prev, minLpa: Number(e.target.value) }))}
            className="w-full accent-[#2E7D32] cursor-pointer"
          />
        </div>

        {/* Done Button */}
        <button
          type="button"
          onClick={() => setShowFilterModal(false)}
          className="w-full py-2.5 bg-[#37352F] hover:bg-[#22211E] text-white rounded-xl text-xs font-semibold transition-colors cursor-pointer"
        >
          Apply Filters
        </button>
      </div>
    </div>
  );
}
