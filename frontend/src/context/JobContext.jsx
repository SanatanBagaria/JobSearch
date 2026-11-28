import React, { createContext, useContext, useState, useMemo, useEffect, useCallback } from 'react';
import { scoreJobAgainstResume } from '../services/scoringEngine';
import { useAuth } from './AuthContext';
import { api } from '../services/api';

export const JobContext = createContext(null);

export function JobProvider({ children }) {
  const { user } = useAuth();

  // 1. Two-Page Apple Architecture: 'SETUP' (Page 1) | 'JOBS' (Page 2)
  const [activePage, setActivePage] = useState('SETUP');
  const [toast, setToast] = useState(null);

  // 2. Day & Dark Theme System
  const [theme, setTheme] = useState(() => {
    try {
      const saved = localStorage.getItem('jt_theme');
      if (saved) return saved;
      return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('jt_theme', theme);
      if (theme === 'dark') {
        document.documentElement.classList.add('dark');
        document.body.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
        document.body.classList.remove('dark');
      }
    } catch (e) {
      console.warn('Theme apply error:', e);
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme(prev => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  // 3. Resume Vault State
  const [resumes, setResumes] = useState([]);
  const [selectedResumeId, setSelectedResumeId] = useState(null);

  // 4. Candidate Search & Matching Preferences
  const [prefs, setPrefs] = useState({
    targetRole: 'Software Engineer',
    useYoeOverride: true,
    yoeOverride: 3.0,
    focusSkills: ['Python', 'Docker', 'PostgreSQL', 'FastAPI', 'AWS'],
    minLpa: 20,
    locations: ['Bengaluru', 'Remote'],
    workModes: ['Remote', 'Hybrid'],
    noticeDays: 30
  });

  // 5. Experience Filter Strictness (Option 3: Strict Eligibility Filter)
  const [strictExperienceFilter, setStrictExperienceFilter] = useState(true);
  const [showStretchRoles, setShowStretchRoles] = useState(false);

  // 6. Quick Tinker Bar Controls (for Page 2: Matches Feed)
  const [searchQuery, setSearchQuery] = useState('');
  const [minScoreFilter, setMinScoreFilter] = useState(30);
  const [selectedCityFilter, setSelectedCityFilter] = useState('ALL');
  const [isSyncingJobs, setIsSyncingJobs] = useState(false);

  // Jobs catalog
  const [jobs, setJobs] = useState([]);

  const triggerToast = useCallback((msg, type = 'info') => {
    setToast({ msg, type });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(timer);
  }, [toast]);

  // Load user jobs from server
  useEffect(() => {
    if (!user?.id) {
      setJobs([]);
      return;
    }
    api.getJobs(user.id)
      .then(data => {
        if (Array.isArray(data) && data.length > 0) {
          setJobs(data);
        }
      })
      .catch(err => {
        console.warn('Jobs fetch error:', err.message);
      });
  }, [user]);

  // Load user resumes from server
  useEffect(() => {
    if (!user?.id) {
      setResumes([]);
      setSelectedResumeId(null);
      return;
    }
    api.getResumes()
      .then(data => {
        if (Array.isArray(data) && data.length > 0) {
          setResumes(data);
          const primary = data.find(r => r.isPrimary) || data[0];
          setSelectedResumeId(primary.id);
        } else {
          setResumes([]);
          setSelectedResumeId(null);
        }
      })
      .catch(() => {
        setResumes([]);
        setSelectedResumeId(null);
      });
  }, [user]);

  // Determine active primary resume
  const activeResume = useMemo(() => {
    return resumes.find(r => r.id === selectedResumeId)
      || resumes.find(r => r.isPrimary)
      || resumes[0]
      || null;
  }, [resumes, selectedResumeId]);

  // When active resume changes, synchronize target role, experience, and focus skills
  useEffect(() => {
    if (activeResume) {
      setPrefs(prev => ({
        ...prev,
        targetRole: activeResume.track || prev.targetRole,
        yoeOverride: Number(activeResume.yoe ?? prev.yoeOverride),
        focusSkills: activeResume.skills && activeResume.skills.length > 0
          ? [...activeResume.skills]
          : prev.focusSkills
      }));
    }
  }, [activeResume?.id]);

  // Restore Active Resume to Original Gemini Snapshot (Zero API cost)
  const restoreActiveResume = useCallback(async () => {
    if (!activeResume) return;
    try {
      const res = await api.restoreResume(activeResume.id);
      if (res.resume) {
        setResumes(prev => prev.map(r => r.id === activeResume.id ? res.resume : r));
        setPrefs(prev => ({
          ...prev,
          targetRole: res.resume.track,
          yoeOverride: Number(res.resume.yoe),
          focusSkills: [...(res.resume.skills || [])]
        }));
        triggerToast('Restored to raw resume extracted data', 'success');
      }
    } catch (err) {
      triggerToast('Could not restore resume: ' + err.message, 'warn');
    }
  }, [activeResume, triggerToast]);

  // Update active resume's customized fields (skills, title, experience)
  const updateActiveResumeFields = useCallback(async (updates) => {
    if (!activeResume) return;
    try {
      const updated = await api.updateResume(activeResume.id, updates);
      setResumes(prev => prev.map(r => r.id === activeResume.id ? updated : r));
    } catch (err) {
      console.warn('Update resume error:', err);
    }
  }, [activeResume]);

  // Scored Jobs Engine with Option 3 Strict Filtering
  const { primaryMatches, stretchJobs } = useMemo(() => {
    const allScored = jobs.map(job => {
      const match = scoreJobAgainstResume(job, activeResume, prefs);

      return {
        id: job.id,
        title: job.title,
        company: job.company,
        city: job.city,
        workMode: job.workMode,
        minLpa: job.minLpa,
        maxLpa: job.maxLpa,
        minYoe: job.minYoe !== undefined ? job.minYoe : 2,
        maxYoe: job.maxYoe !== undefined ? job.maxYoe : 5,
        applyUrl: job.applyUrl,
        matchScore: match.totalScore,
        matchedSkills: match.matchedSkills,
        missingSkills: match.missingSkills,
        isOverExperience: match.isOverExperience,
        yoeGap: match.yoeGap,
        description: job.description
      };
    });

    // Filter by search text, city, and Minimum Expected CTC
    const targetMinLpa = Number(prefs.minLpa || 0);

    const filtered = allScored.filter(job => {
      if (selectedCityFilter !== 'ALL') {
        const matchCity = job.city?.toLowerCase() === selectedCityFilter.toLowerCase();
        const matchRemote = selectedCityFilter === 'Remote' && job.workMode === 'Remote';
        if (!matchCity && !matchRemote) return false;
      }

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const inTitle = (job.title || '').toLowerCase().includes(q);
        const inCompany = (job.company || '').toLowerCase().includes(q);
        if (!inTitle && !inCompany) return false;
      }

      // Minimum Expected CTC Filter:
      // If the job specifies a salary, its max potential must meet the target CTC.
      // If the salary field is empty / undisclosed, we retain it with 25% category marks.
      if (targetMinLpa > 0) {
        const jobMaxLpa = Number(job.maxLpa || 0);
        if (jobMaxLpa > 0 && jobMaxLpa < targetMinLpa) return false;
      }

      return true;
    }).sort((a, b) => b.matchScore - a.matchScore);

    // Option 3 Separation: Strict Eligibility vs Stretch Roles
    const primary = [];
    const stretch = [];

    filtered.forEach(job => {
      if (strictExperienceFilter && job.isOverExperience) {
        stretch.push(job);
      } else {
        if (job.matchScore >= minScoreFilter) {
          primary.push(job);
        }
      }
    });

    return {
      primaryMatches: primary,
      stretchJobs: stretch
    };
  }, [jobs, activeResume, prefs, minScoreFilter, selectedCityFilter, searchQuery, strictExperienceFilter]);

  // Resume Vault Handlers
  const addResume = useCallback((newResume) => {
    setResumes(prev => [newResume, ...prev]);
    setSelectedResumeId(newResume.id);
    triggerToast(`Added resume: ${newResume.label}`, 'success');
  }, [triggerToast]);

  const deleteResume = useCallback(async (id) => {
    try {
      await api.deleteResume(id);
    } catch (e) {
      console.warn('Backend delete error:', e);
    }
    setResumes(prev => {
      const filtered = prev.filter(r => r.id !== id);
      if (selectedResumeId === id) {
        setSelectedResumeId(filtered[0]?.id || null);
      }
      return filtered;
    });
    triggerToast('Resume deleted from vault', 'info');
  }, [selectedResumeId, triggerToast]);

  const setPrimaryResume = useCallback(async (id) => {
    try {
      await api.setPrimaryResume(id);
    } catch (e) {
      console.warn('Backend primary error:', e);
    }
    setResumes(prev => prev.map(r => ({
      ...r,
      isPrimary: r.id === id
    })));
    setSelectedResumeId(id);
    triggerToast('Active resume profile updated', 'success');
  }, [triggerToast]);

  // Search Live Jobs Handler (transitions to Page 2 on success)
  const searchLiveJobs = useCallback(async (customQuery, customCity) => {
    setIsSyncingJobs(true);
    // Clean role title: strip parentheses like '(SDE)' so Google Jobs search engine parses cleanly
    const rawRole = customQuery || prefs.targetRole || activeResume?.track || 'Software Engineer';
    const cleanRole = rawRole.replace(/\s*\([^)]*\)/g, '').trim() || 'Software Engineer';
    const targetCity = customCity || (prefs.locations && prefs.locations.length > 0 ? prefs.locations[0] : 'India');
    const effectiveYoe = Number(prefs.yoeOverride ?? activeResume?.yoe ?? 0);

    // If candidate is a student or fresher (YoE <= 1.0), use a clean single keyword
    let targetQuery = cleanRole;
    if (effectiveYoe === 0) {
      const lower = cleanRole.toLowerCase();
      if (!lower.includes('fresher') && !lower.includes('intern')) {
        targetQuery = `${cleanRole} Fresher`;
      }
    } else if (effectiveYoe <= 1.5) {
      const lower = cleanRole.toLowerCase();
      if (!lower.includes('junior') && !lower.includes('associate') && !lower.includes('fresher')) {
        targetQuery = `Junior ${cleanRole}`;
      }
    }

    try {
      const res = await api.searchJobs(targetQuery, targetCity, 15, user?.id, activeResume?.id, effectiveYoe);
      const incoming = res.jobs || [];
      if (incoming.length > 0) {
        setJobs(incoming);
        triggerToast(`Found ${incoming.length} matching jobs!`, 'success');
      } else {
        triggerToast(`No live openings found for "${targetQuery}". Try another role.`, 'warn');
      }
      setActivePage('JOBS');
      return incoming;
    } catch (err) {
      triggerToast('Search completed with cached dataset.', 'info');
      setActivePage('JOBS');
      return [];
    } finally {
      setIsSyncingJobs(false);
    }
  }, [prefs, activeResume, user, triggerToast]);

  const value = {
    activePage,
    setActivePage,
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
    updateActiveResumeFields,
    jobs,
    primaryMatches,
    stretchJobs,
    strictExperienceFilter,
    setStrictExperienceFilter,
    showStretchRoles,
    setShowStretchRoles,
    searchQuery,
    setSearchQuery,
    minScoreFilter,
    setMinScoreFilter,
    selectedCityFilter,
    setSelectedCityFilter,
    isSyncingJobs,
    searchLiveJobs,
    prefs,
    setPrefs,
    toast,
    triggerToast
  };

  return (
    <JobContext.Provider value={value}>
      {children}
    </JobContext.Provider>
  );
}

export function useJob() {
  const context = useContext(JobContext);
  if (!context) {
    throw new Error('useJob must be used within a JobProvider');
  }
  return context;
}

