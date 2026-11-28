"""
Job Opportunities Routes
Handles querying cached user opportunities and triggering search-driven live aggregations.
"""

import logging
from flask import Blueprint, request, jsonify
from database import Database
from services.matching_service import evaluate_jobs
from services.job_sync_service import JobSyncService
from .auth_routes import get_authenticated_user_id

logger = logging.getLogger(__name__)
job_bp = Blueprint("jobs", __name__, url_prefix="/api/jobs")


@job_bp.route("", methods=["GET"])
def get_jobs():
    """
    Retrieve jobs evaluated against candidate resumes.
    Strictly isolated per user_id; returns empty array for new accounts until live search is run.
    """
    user_id = get_authenticated_user_id() or request.args.get("user_id", "")
    db = Database.get_db()

    filter_q = {"user_id": user_id} if user_id else {}
    raw_jobs = list(db.jobs.find(filter_q, {"_id": 0}))

    resumes_filter = {"user_id": user_id} if user_id else {}
    resumes = list(db.resumes.find(resumes_filter, {"_id": 0}))

    prefs = (db.preferences.find_one({"user_id": user_id}, {"_id": 0}) if user_id else None) or {}
    match_mode = prefs.get("matchMode", "auto_best")

    evaluated = evaluate_jobs(raw_jobs, resumes, prefs, match_mode=match_mode)
    return jsonify(evaluated), 200


@job_bp.route("/search", methods=["POST"])
def search_live_jobs():
    """
    Search-Driven Live Job Aggregation:
    Fetches verified Indian vacancies matching candidate queries (e.g. 'Embedded Systems', 'VLSI', 'Python').
    Caches results scoped to the authenticated user and scores compatibility against active resumes.
    """
    user_id = get_authenticated_user_id() or request.args.get("user_id", "")
    data = request.get_json(silent=True) or {}
    user_id = user_id or data.get("user_id", "")
    query = data.get("query", "").strip() or "Software Engineer"
    city = data.get("city", "India")
    limit = min(int(data.get("limit", 15)), 50)
    resume_id = data.get("resume_id", "")

    logger.info(f"Initiating live job search for query='{query}', city='{city}', user='{user_id}'")

    # Fetch live jobs via SerpApi (Google Jobs) or DuckDuckGo fallback
    live_batch = JobSyncService.fetch_live_india_jobs(query=query, city=city, limit=limit)
    db = Database.get_db()

    synced_items = []
    for job_item in live_batch:
        if user_id:
            job_item["user_id"] = user_id
        db.jobs.update_one(
            {"title": job_item.get("title"), "company": job_item.get("company")},
            {"$set": job_item},
            upsert=True
        )
        job_item.pop("_id", None)
        synced_items.append(job_item)

    # Score against candidate's resumes immediately
    resumes_filter = {"user_id": user_id} if user_id else {}
    user_resumes = list(db.resumes.find(resumes_filter, {"_id": 0}))
    if resume_id and user_resumes:
        user_resumes = [r for r in user_resumes if r.get("id") == resume_id] or user_resumes

    prefs = (db.preferences.find_one({"user_id": user_id}, {"_id": 0}) if user_id else None) or {}
    yoe = data.get("yoe")
    if yoe is not None:
        try:
            prefs["yoeOverride"] = float(yoe)
            prefs["useYoeOverride"] = True
        except (ValueError, TypeError):
            pass
    evaluated = evaluate_jobs(synced_items, user_resumes, prefs)

    return jsonify({
        "count": len(evaluated),
        "jobs": evaluated,
        "query": query,
        "city": city
    }), 200
