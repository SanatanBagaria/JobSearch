"""
Candidate Preferences Routes
Manages user-specific search constraints, target CTC brackets, and priority focus skills.
"""

from flask import Blueprint, request, jsonify
from database import Database
from models.preference import UserPreferences
from .auth_routes import get_authenticated_user_id

preference_bp = Blueprint("preferences", __name__, url_prefix="/api/preferences")


@preference_bp.route("", methods=["GET"])
def get_preferences():
    """Retrieve search preferences strictly scoped to the active user."""
    user_id = get_authenticated_user_id() or request.args.get("user_id", "")
    if not user_id:
        return jsonify({"error": "Authentication required to fetch preferences"}), 401

    db = Database.get_db()
    prefs = db.preferences.find_one({"user_id": user_id}, {"_id": 0})
    if not prefs:
        prefs = UserPreferences(user_id=user_id).to_dict()
        db.preferences.insert_one(prefs.copy())

    return jsonify(prefs), 200


@preference_bp.route("", methods=["PUT"])
def update_preferences():
    """Update user search constraints and target criteria."""
    user_id = get_authenticated_user_id() or request.args.get("user_id", "")
    data = request.get_json(silent=True) or {}
    user_id = user_id or data.get("user_id", "")

    if not user_id:
        return jsonify({"error": "Authentication required to update preferences"}), 401

    data["user_id"] = user_id
    data.pop("_id", None)

    db = Database.get_db()
    db.preferences.update_one({"user_id": user_id}, {"$set": data}, upsert=True)
    updated = db.preferences.find_one({"user_id": user_id}, {"_id": 0})

    return jsonify(updated), 200
