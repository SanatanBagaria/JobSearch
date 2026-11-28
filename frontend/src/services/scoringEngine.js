/**
 * Multi-Factor Candidate Scoring Engine (Frontend Client)
 * Computes deterministic composite score (0-99%) and breakdown metrics.
 */

export function scoreJobAgainstResume(job, resume, prefs = {}) {
  const jobSkills = Array.isArray(job?.skills) ? job.skills : [];

  const effectiveSkills = resume?.skills && resume.skills.length > 0
    ? resume.skills
    : (prefs?.focusSkills || []);

  const effectiveYoe = prefs?.useYoeOverride
    ? Number(prefs.yoeOverride || 3.0)
    : Number(resume?.yoe || 3.0);

  const resumeSkillSet = new Set((effectiveSkills || []).map(s => String(s).toLowerCase()));
  const focusSkillSet = new Set((prefs?.focusSkills || []).map(s => String(s).toLowerCase()));

  const matchedSkills = [];
  const focusedHits = [];
  const missingSkills = [];

  jobSkills.forEach(js => {
    const low = String(js).toLowerCase();
    const inResume = resumeSkillSet.has(low);
    const inFocus = focusSkillSet.has(low);

    if (inResume && inFocus) {
      matchedSkills.push(js);
      focusedHits.push(js);
    } else if (inFocus) {
      focusedHits.push(js);
      matchedSkills.push(js);
    } else if (inResume) {
      matchedSkills.push(js);
    } else {
      missingSkills.push(js);
    }
  });

  // 1. Base Skill Overlap (0-35 points)
  // If candidate has skills, but job profile's skills field is empty -> award 25% of marks (9 pts)
  let skillOverlap = 0;
  if (jobSkills.length === 0) {
    if (resumeSkillSet.size > 0 || focusSkillSet.size > 0) {
      skillOverlap = Math.round(35 * 0.25); // 25% of 35 = 9 pts
    }
  } else {
    skillOverlap = Math.round((matchedSkills.length / jobSkills.length) * 35);
  }

  // 2. Priority Focus Skills Boost (0-25 points)
  // If candidate has focus skills, but job profile's skills field is empty -> award 25% of marks (6 pts)
  let focusBoost = 0;
  if (jobSkills.length === 0) {
    if (focusSkillSet.size > 0) {
      focusBoost = Math.round(25 * 0.25); // 25% of 25 = 6 pts
    }
  } else {
    const focusCount = Math.max(Math.min(focusSkillSet.size, 4), 1);
    focusBoost = Math.min(25, Math.round((focusedHits.length / focusCount) * 25));
  }

  // 3. YoE Alignment (0-15 points, with aggressive penalty if exceeding candidate experience)
  // If candidate specified YoE, but job has no experience field specified -> award 25% of marks (4 pts)
  const hasJobYoe = job?.minYoe !== undefined && job?.minYoe !== null;
  const minYoe = hasJobYoe ? Number(job.minYoe) : null;
  const maxYoe = (job?.maxYoe !== undefined && job?.maxYoe !== null) ? Number(job.maxYoe) : null;

  let yoeFit = 10;
  let yoePenalty = 0;
  let isOverExperience = false;
  let yoeGap = 0.0;

  if (minYoe === null) {
    // Experience field is empty in job profile -> award 25% of 15 pts (4 pts)
    yoeFit = Math.round(15 * 0.25);
    yoePenalty = 0;
    isOverExperience = false;
  } else if (minYoe > effectiveYoe) {
    yoeGap = Math.round((minYoe - effectiveYoe) * 10) / 10;
    if (yoeGap <= 0.5) {
      yoeFit = 8;
      yoePenalty = 5;
    } else if (yoeGap <= 1.5) {
      yoeFit = 0;
      yoePenalty = 25;
      isOverExperience = true;
    } else {
      yoeFit = 0;
      yoePenalty = 45;
      isOverExperience = true;
    }
  } else if (effectiveYoe >= minYoe && (maxYoe === null || effectiveYoe <= maxYoe + 1.5)) {
    yoeFit = 15;
  } else {
    yoeFit = 10;
  }

  // 4. Package Hint Fit (0-15 points)
  // If candidate has a target CTC requirement (prefs.minLpa), but salary is empty in job profile -> award 25% of marks (4 pts)
  const minTargetLpa = Number(prefs.minLpa || 0);
  const hasJobLpa = (job?.minLpa !== undefined && job?.minLpa !== null && Number(job.minLpa) > 0) ||
                    (job?.maxLpa !== undefined && job?.maxLpa !== null && Number(job.maxLpa) > 0);

  let lpaFit = 4;
  if (!hasJobLpa) {
    // Salary field is empty in job profile -> award 25% of 15 pts (4 pts)
    lpaFit = Math.round(15 * 0.25);
  } else {
    const jobMaxLpa = Number(job?.maxLpa || 35);
    const jobMinLpa = Number(job?.minLpa || 20);

    if (minTargetLpa > 0) {
      if (jobMaxLpa >= minTargetLpa && jobMinLpa >= minTargetLpa - 6) {
        lpaFit = 15;
      } else if (jobMaxLpa >= minTargetLpa - 3) {
        lpaFit = 10;
      } else {
        lpaFit = 3;
      }
    } else {
      lpaFit = 10;
    }
  }

  // 5. Location & Notice Fit (0-10 points)
  // If candidate has location/mode/notice requirement, but field is empty in job profile -> award 25% of marks
  const locList = prefs.locations || [];
  const modeList = prefs.workModes || [];
  const locSet = new Set(locList.map(l => String(l).toLowerCase()));
  const modeSet = new Set(modeList.map(m => String(m).toLowerCase()));

  const city = String(job?.city || '').trim().toLowerCase();
  const workMode = String(job?.workMode || '').trim().toLowerCase();

  let cityPoints = 0;
  if (locList.length > 0) {
    if (!city) {
      // Empty city in job profile -> 25% of city marks (5 pts max * 0.25 = 1.25)
      cityPoints = 1.25;
    } else if (locSet.has(city) || (workMode === 'remote' && locSet.has('remote'))) {
      cityPoints = 5;
    } else {
      cityPoints = 1;
    }
  } else {
    cityPoints = 3;
  }

  let modePoints = 0;
  if (modeList.length > 0) {
    if (!workMode) {
      // Empty work mode in job profile -> 25% of mode marks (3 pts max * 0.25 = 0.75)
      modePoints = 0.75;
    } else if (modeSet.has(workMode)) {
      modePoints = 3;
    } else {
      modePoints = 0.5;
    }
  } else {
    modePoints = 2;
  }

  let noticePoints = 0;
  const userNotice = Number(prefs.noticeDays || 30);
  const hasJobNotice = job?.noticeMaxDays !== undefined && job?.noticeMaxDays !== null;
  if (!hasJobNotice) {
    // Empty notice period in job profile -> 25% of notice marks (2 pts max * 0.25 = 0.5)
    noticePoints = 0.5;
  } else if (userNotice <= Number(job.noticeMaxDays)) {
    noticePoints = 2;
  } else {
    noticePoints = 0.5;
  }

  const locationFit = Math.round(cityPoints + modePoints + noticePoints);

  // 6. Target Role Bonus (+3 points)
  const targetRole = prefs.targetRole || 'ALL TRACKS';
  let roleBonus = 0;
  if (targetRole !== 'ALL TRACKS') {
    if (!job?.roleCategory || String(job.roleCategory).trim() === '') {
      // Empty role category in job profile -> 25% of 3 pts = 1 pt
      roleBonus = Math.round(3 * 0.25);
    } else if (targetRole === job.roleCategory) {
      roleBonus = 3;
    }
  } else {
    roleBonus = 3;
  }

  const rawTotal = (skillOverlap + focusBoost + yoeFit + lpaFit + locationFit + roleBonus) - yoePenalty;
  let totalScore = Math.max(5, Math.min(99, rawTotal));
  if (isOverExperience && yoeGap > 1.5) {
    totalScore = Math.min(totalScore, 35);
  }

  return {
    totalScore,
    resumeId: resume?.id || '',
    resumeLabel: resume?.label || 'Target Preferences',
    resumeTrack: resume?.track || prefs?.targetRole || 'Software Engineer',
    matchedSkills,
    focusedHits,
    missingSkills,
    isOverExperience,
    yoeGap,
    breakdown: {
      skillOverlap,
      focusBoost,
      yoeFit,
      yoePenalty,
      lpaFit,
      locationFit
    }
  };
}
