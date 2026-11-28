import React, { useState } from 'react';
import { User, Save, Briefcase, MapPin } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useJob } from '../../context/JobContext';
import { ALL_INDIAN_HUBS } from '../../constants/navigation';

export function ProfilePage() {
  const { user, updateProfile } = useAuth();
  const { prefs, setPrefs, triggerToast } = useJob();

  const [form, setForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
    role: user?.role || 'Software Engineer',
    yoe: prefs.yoeOverride || user?.yoe || 3.0,
    education: user?.education || '',
    location: user?.location || 'Bengaluru, IN',
    minLpa: prefs.minLpa || 20,
    targetLpa: prefs.targetLpa || 36,
    noticeDays: prefs.noticeDays || 30,
    skills: prefs.focusSkills || []
  });

  const [newSkill, setNewSkill] = useState('');

  const getInitials = (name) => {
    if (!name) return 'U';
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return parts[0].slice(0, 2).toUpperCase();
  };

  const handleAddSkill = (e) => {
    e.preventDefault();
    if (!newSkill.trim()) return;
    if (!form.skills.some(s => s.toLowerCase() === newSkill.trim().toLowerCase())) {
      setForm(prev => ({ ...prev, skills: [...prev.skills, newSkill.trim()] }));
    }
    setNewSkill('');
  };

  const handleRemoveSkill = (skillToRemove) => {
    setForm(prev => ({
      ...prev,
      skills: prev.skills.filter(s => s !== skillToRemove)
    }));
  };

  const toggleLocation = (hub) => {
    setPrefs(prev => {
      const exists = prev.locations.includes(hub);
      return {
        ...prev,
        locations: exists ? prev.locations.filter(h => h !== hub) : [...prev.locations, hub]
      };
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    updateProfile({
      name: form.name,
      email: form.email,
      role: form.role,
      education: form.education,
      location: form.location
    });

    const updatedPrefs = {
      ...prefs,
      user_id: user?.id,
      yoeOverride: Number(form.yoe),
      minLpa: Number(form.minLpa),
      targetLpa: Number(form.targetLpa),
      noticeDays: Number(form.noticeDays),
      focusSkills: form.skills
    };

    setPrefs(updatedPrefs);

    try {
      if (user?.id) {
        await api.updatePreferences(updatedPrefs);
      }
    } catch (err) {
      console.warn('Preferences remote sync warning:', err.message);
    }

    triggerToast('Profile & preferences saved.', 'success');
  };

  return (
    <div className="max-w-3xl mx-auto py-8 px-4 sm:px-6 space-y-6">
      {/* Header */}
      <div className="border-b border-[#ECEAE4] pb-4">
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#37352F]">
          Profile &amp; Career Parameters
        </h1>
        <p className="text-xs sm:text-sm text-[#787774] mt-0.5">
          These fields directly tune the AI job scoring algorithm for Indian tech roles
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Profile Card with Plain Neutral Monogram Icon */}
        <div className="bg-white border border-[#ECEAE4] rounded-2xl p-6 flex flex-col sm:flex-row items-center gap-6 shadow-xs">
          {/* Plain Neutral Profile Icon */}
          <div className="w-16 h-16 rounded-full bg-[#E8E6DF] text-[#37352F] flex items-center justify-center font-bold text-lg border border-[#D3D0C7] shrink-0">
            {getInitials(form.name)}
          </div>

          <div className="flex-1 w-full space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#37352F] mb-1">Full Name</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="Your full name"
                  className="w-full px-3 py-2 text-xs bg-white border border-[#ECEAE4] focus:border-[#37352F] rounded-xl outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#37352F] mb-1">Target Role / Title</label>
                <input
                  type="text"
                  value={form.role}
                  onChange={(e) => setForm(prev => ({ ...prev, role: e.target.value }))}
                  placeholder="e.g. Backend SDE-2"
                  className="w-full px-3 py-2 text-xs bg-white border border-[#ECEAE4] focus:border-[#37352F] rounded-xl outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#37352F] mb-1">Email</label>
                <input
                  type="email"
                  disabled
                  value={form.email}
                  className="w-full px-3 py-2 text-xs bg-[#F7F6F3] border border-[#ECEAE4] text-[#787774] rounded-xl outline-none cursor-not-allowed"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#37352F] mb-1">Education / Alma Mater</label>
                <input
                  type="text"
                  value={form.education}
                  onChange={(e) => setForm(prev => ({ ...prev, education: e.target.value }))}
                  placeholder="e.g. B.Tech CSE"
                  className="w-full px-3 py-2 text-xs bg-white border border-[#ECEAE4] focus:border-[#37352F] rounded-xl outline-none"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Experience & Compensation Floor */}
        <div className="bg-white border border-[#ECEAE4] rounded-2xl p-6 space-y-5 shadow-xs">
          <h3 className="text-sm font-bold text-[#37352F] flex items-center gap-2">
            <Briefcase className="w-4 h-4 text-[#2E7D32]" />
            <span>Experience &amp; Compensation Floor</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#37352F] mb-1.5">
                Total YoE: <strong className="text-[#2E7D32]">{form.yoe} Years</strong>
              </label>
              <input
                type="range"
                min="0"
                max="12"
                step="0.5"
                value={form.yoe}
                onChange={(e) => setForm(prev => ({ ...prev, yoe: parseFloat(e.target.value) }))}
                className="w-full accent-[#2E7D32] cursor-pointer"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#37352F] mb-1.5">
                Minimum CTC: <strong className="text-[#2E7D32]">₹{form.minLpa} LPA</strong>
              </label>
              <input
                type="range"
                min="8"
                max="60"
                step="2"
                value={form.minLpa}
                onChange={(e) => setForm(prev => ({ ...prev, minLpa: parseInt(e.target.value, 10) }))}
                className="w-full accent-[#2E7D32] cursor-pointer"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#37352F] mb-1.5">
                Target CTC: <strong className="text-[#2E7D32]">₹{form.targetLpa} LPA</strong>
              </label>
              <input
                type="range"
                min="12"
                max="80"
                step="2"
                value={form.targetLpa}
                onChange={(e) => setForm(prev => ({ ...prev, targetLpa: parseInt(e.target.value, 10) }))}
                className="w-full accent-[#2E7D32] cursor-pointer"
              />
            </div>
          </div>

          <div className="pt-2 border-t border-[#ECEAE4]">
            <label className="block text-xs font-semibold text-[#37352F] mb-2">
              Notice Period
            </label>
            <div className="flex flex-wrap gap-2">
              {[0, 15, 30, 60].map(days => (
                <button
                  key={days}
                  type="button"
                  onClick={() => setForm(prev => ({ ...prev, noticeDays: days }))}
                  className={`px-3 py-1.5 text-xs rounded-xl font-medium transition-colors cursor-pointer ${
                    form.noticeDays === days
                      ? 'bg-[#37352F] text-white'
                      : 'bg-[#F7F6F3] text-[#787774] hover:bg-[#EAE8E1]'
                  }`}
                >
                  {days === 0 ? 'Immediate Joining' : `${days} Days`}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Core Skills & Preferred Hubs */}
        <div className="bg-white border border-[#ECEAE4] rounded-2xl p-6 space-y-5 shadow-xs">
          <h3 className="text-sm font-bold text-[#37352F] flex items-center gap-2">
            <MapPin className="w-4 h-4 text-[#1D64B4]" />
            <span>Target Tech Hubs &amp; Skills Priority</span>
          </h3>

          <div>
            <label className="block text-xs font-semibold text-[#37352F] mb-2">
              Preferred Indian Locations
            </label>
            <div className="flex flex-wrap gap-1.5">
              {ALL_INDIAN_HUBS.map(hub => {
                const selected = prefs.locations.includes(hub);
                return (
                  <button
                    key={hub}
                    type="button"
                    onClick={() => toggleLocation(hub)}
                    className={`px-3 py-1.5 text-xs rounded-xl font-medium transition-colors cursor-pointer ${
                      selected
                        ? 'bg-[#2E7D32] text-white'
                        : 'bg-[#F7F6F3] text-[#787774] hover:bg-[#EAE8E1]'
                    }`}
                  >
                    {selected ? '✓ ' : '+ '}{hub}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-2 border-t border-[#ECEAE4]">
            <div className="flex items-center justify-between mb-2">
              <label className="block text-xs font-semibold text-[#37352F]">
                Priority Focus Skills (Matched with 1.5x Weight)
              </label>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={newSkill}
                  onChange={(e) => setNewSkill(e.target.value)}
                  placeholder="Add skill..."
                  className="px-2.5 py-1 text-xs bg-white border border-[#ECEAE4] focus:border-[#37352F] rounded-lg outline-none"
                />
                <button
                  type="button"
                  onClick={handleAddSkill}
                  className="px-2.5 py-1 text-xs bg-[#F7F6F3] hover:bg-[#EAE8E1] rounded-lg text-[#37352F] font-medium transition-colors cursor-pointer"
                >
                  Add
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {form.skills.map(skill => (
                <span
                  key={skill}
                  className="bg-[#F7F6F3] text-[#37352F] px-2.5 py-1 rounded-lg text-xs font-medium flex items-center gap-1.5"
                >
                  <span>{skill}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveSkill(skill)}
                    className="text-[#9B9A97] hover:text-[#C62828] font-bold cursor-pointer"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Save Changes Button */}
        <div className="flex justify-end pt-2">
          <button
            type="submit"
            className="py-2.5 px-6 bg-[#2E7D32] hover:bg-[#256829] text-white text-xs font-semibold rounded-xl shadow-xs flex items-center gap-2 transition-colors cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>Save Preferences</span>
          </button>
        </div>
      </form>
    </div>
  );
}
