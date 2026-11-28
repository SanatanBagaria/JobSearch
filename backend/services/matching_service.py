"""
Multi-Factor Candidate Matching Service
Computes multi-dimensional compatibility scores (0-99%) between candidate resumes,
user application preferences, and job requirements.
"""

from typing import Dict, Any, List, Optional


def score_job_against_resume(
    job: Dict[str, Any],
    resume: Optional[Dict[str, Any]],
    prefs: Dict[str, Any]
) -> Dict[str, Any]:
    """
    Compute 6-factor composite alignment score between a job and a single resume:
    1. Base Skill Overlap (0-35 points)
    2. Focus Priority Boost (0-25 points)
    3. Years of Experience (YoE) Fit (0-15 points)
    4. CTC / Package Fit (0-15 points)
    5. Location & Notice Period Alignment (0-10 points)
    6. Role Category Alignment Bonus (+3 points)
    """
    if not resume:
        return {
            "totalScore": 0,
            "resumeId": "",
            "resumeLabel": "None",
            "matchedSkills": [],
            "focusedHits": [],
            "missingSkills": job.get("skills", []),
            "breakdown": {
                "skillOverlap": 0,
                "focusBoost": 0,
                "yoeFit": 0,
                "lpaFit": 0,
                "locationFit": 0
            }
        }

    resume_skills = set(str(s).lower() for s in resume.get("skills", []))
    focus_skills = set(str(s).lower() for s in prefs.get("focusSkills", []))

    job_skills = job.get("skills", [])
    matched_skills = []
    focused_hits = []
    missing_skills = []

    for js in job_skills:
        low = str(js).lower()
        in_resume = low in resume_skills
        in_focus = low in focus_skills

        if in_resume and in_focus:
            matched_skills.append(js)
            focused_hits.append(js)
        elif in_focus:
            focused_hits.append(js)
            matched_skills.append(js)
        elif in_resume:
            matched_skills.append(js)
        else:
            missing_skills.append(js)

    # 1. Base Skill Overlap (35 pts max)
    # If candidate has skills, but job profile's skills field is empty -> award 25% of marks (9 pts)
    if not job_skills:
        skill_overlap = round(35 * 0.25) if (resume_skills or focus_skills) else 0
    else:
        skill_overlap = round((len(matched_skills) / len(job_skills)) * 35)

    # 2. Focus Priority Boost (25 pts max)
    # If candidate has focus skills, but job profile's skills field is empty -> award 25% of marks (6 pts)
    if not job_skills:
        focus_boost = round(25 * 0.25) if focus_skills else 0
    else:
        focus_target = max(min(len(focus_skills), 4), 1)
        focus_boost = min(25, round((len(focused_hits) / focus_target) * 25))

    # 3. YoE Alignment (15 pts max, with aggressive penalties if exceeding candidate experience)
    use_yoe_override = prefs.get("useYoeOverride", True)
    effective_yoe = float(prefs.get("yoeOverride", 3.0)) if use_yoe_override else float(resume.get("yoe", 3.0))
    has_min_yoe = job.get("minYoe") is not None
    min_yoe = float(job.get("minYoe", 0.0)) if has_min_yoe else None
    max_yoe = float(job.get("maxYoe", 5.0)) if job.get("maxYoe") is not None else None

    yoe_penalty = 0
    is_over_experience = False
    yoe_gap = 0.0

    if min_yoe is None:
        # Experience requirement field is empty in job profile -> award 25% of 15 pts (4 pts)
        yoe_fit = round(15 * 0.25)
        yoe_penalty = 0
        is_over_experience = False
    elif min_yoe > effective_yoe:
        yoe_gap = round(min_yoe - effective_yoe, 1)
        if yoe_gap <= 0.5:
            yoe_fit = 8
            yoe_penalty = 5
        elif yoe_gap <= 1.5:
            yoe_fit = 0
            yoe_penalty = 25
            is_over_experience = True
        else:
            yoe_fit = 0
            yoe_penalty = 45
            is_over_experience = True
    elif effective_yoe >= min_yoe and (max_yoe is None or effective_yoe <= max_yoe + 1.5):
        yoe_fit = 15
    else:
        yoe_fit = 10

    # 4. Package Hint Fit (15 pts max)
    min_target_lpa = float(prefs.get("minLpa", 0))
    has_job_lpa = (job.get("minLpa") is not None and float(job.get("minLpa", 0)) > 0) or \
                  (job.get("maxLpa") is not None and float(job.get("maxLpa", 0)) > 0)

    if not has_job_lpa:
        # Salary field is empty in job profile -> award 25% of 15 pts (4 pts)
        lpa_fit = round(15 * 0.25)
    else:
        job_max_lpa = float(job.get("maxLpa", 35))
        job_min_lpa = float(job.get("minLpa", 20))

        if min_target_lpa > 0:
            if job_max_lpa >= min_target_lpa and job_min_lpa >= min_target_lpa - 6:
                lpa_fit = 15
            elif job_max_lpa >= min_target_lpa - 3:
                lpa_fit = 10
            else:
                lpa_fit = 3
        else:
            lpa_fit = 10

    # 5. Location & Notice Period Alignment (10 pts max)
    loc_list = prefs.get("locations", [])
    mode_list = prefs.get("workModes", [])
    loc_set = set(str(loc).lower() for loc in loc_list)
    mode_set = set(str(mode).lower() for mode in mode_list)

    city = str(job.get("city", "")).strip().lower()
    work_mode = str(job.get("workMode", "")).strip().lower()

    if loc_list:
        if not city:
            # Empty city in job profile -> 25% of city points (1.25 pts)
            city_points = 1.25
        elif (city in loc_set) or (work_mode == "remote" and "remote" in loc_set):
            city_points = 5.0
        else:
            city_points = 1.0
    else:
        city_points = 3.0

    if mode_list:
        if not work_mode:
            # Empty work mode in job profile -> 25% of mode points (0.75 pts)
            mode_points = 0.75
        elif work_mode in mode_set:
            mode_points = 3.0
        else:
            mode_points = 0.5
    else:
        mode_points = 2.0

    user_notice = int(prefs.get("noticeDays", 30))
    has_notice = job.get("noticeMaxDays") is not None
    if not has_notice:
        # Empty notice period in job profile -> 25% of notice points (0.5 pts)
        notice_points = 0.5
    elif user_notice <= int(job.get("noticeMaxDays", 60)):
        notice_points = 2.0
    else:
        notice_points = 0.5

    location_fit = round(city_points + mode_points + notice_points)

    # 6. Target Role Bonus (+3 pts)
    target_role = prefs.get("targetRole", "ALL TRACKS")
    if target_role != "ALL TRACKS":
        role_cat = str(job.get("roleCategory", "")).strip()
        if not role_cat:
            # Empty role category in job profile -> 25% of 3 pts = 1 pt
            role_bonus = round(3 * 0.25)
        elif target_role == role_cat:
            role_bonus = 3
        else:
            role_bonus = 0
    else:
        role_bonus = 3

    raw_total = (skill_overlap + focus_boost + yoe_fit + lpa_fit + location_fit + role_bonus) - yoe_penalty
    total_score = max(5, min(99, raw_total))
    if is_over_experience and yoe_gap > 1.5:
        total_score = min(total_score, 35)

    return {
        "totalScore": total_score,
        "resumeId": resume.get("id", ""),
        "resumeLabel": resume.get("label", "Resume"),
        "resumeTrack": resume.get("track", ""),
        "matchedSkills": matched_skills,
        "focusedHits": focused_hits,
        "missingSkills": missing_skills,
        "isOverExperience": is_over_experience,
        "yoeGap": yoe_gap,
        "breakdown": {
            "skillOverlap": skill_overlap,
            "focusBoost": focus_boost,
            "yoeFit": yoe_fit,
            "yoePenalty": yoe_penalty,
            "lpaFit": lpa_fit,
            "locationFit": location_fit
        }
    }


def evaluate_jobs(
    jobs: List[Dict[str, Any]],
    resumes: List[Dict[str, Any]],
    prefs: Dict[str, Any],
    match_mode: str = "auto_best"
) -> List[Dict[str, Any]]:
    """Evaluates all candidate jobs against the best-matching resume or primary profile."""
    if not resumes:
        primary_resume = None
    else:
        primary_resume = next((r for r in resumes if r.get("isPrimary")), resumes[0])

    evaluated = []
    for job in jobs:
        if match_mode == "auto_best" and resumes:
            all_matches = [score_job_against_resume(job, r, prefs) for r in resumes]
            best_match = max(all_matches, key=lambda m: m["totalScore"])
        else:
            best_match = score_job_against_resume(job, primary_resume, prefs)

        evaluated.append({
            **job,
            "match": best_match
        })

    evaluated.sort(key=lambda j: j["match"]["totalScore"], reverse=True)
    return evaluated
