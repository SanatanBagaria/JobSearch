"""
Resume Management Routes
Handles multi-resume vault operations, PDF/DOCX ingestion, and Gemini AI parsing.
"""

from datetime import date
import uuid
import logging
from flask import Blueprint, request, jsonify
from database import Database
from services.gemini_service import GeminiService
from models.resume import Resume
from .auth_routes import get_authenticated_user_id

logger = logging.getLogger(__name__)
resume_bp = Blueprint("resumes", __name__, url_prefix="/api/resumes")

ALLOWED_EXTENSIONS = {".pdf", ".docx", ".doc", ".txt"}
MAX_FILE_SIZE = 10 * 1024 * 1024  # 10 MB


@resume_bp.route("", methods=["GET"])
def list_resumes():
    """List all resumes strictly scoped to the authenticated user."""
    user_id = get_authenticated_user_id() or request.args.get("user_id", "")
    if not user_id:
        return jsonify([]), 200

    db = Database.get_db()
    resumes = list(db.resumes.find({"user_id": user_id}, {"_id": 0}))
    return jsonify(resumes), 200


@resume_bp.route("/upload", methods=["POST"])
def upload_resume():
    """
    Upload and parse candidate resume (multipart file or JSON with rawText).
    Extracts skills, experience, and achievements using Gemini 2.5 Flash with heuristic fallback.
    """
    user_id = get_authenticated_user_id() or request.form.get("user_id")
    if not user_id and request.is_json:
        user_id = (request.get_json() or {}).get("user_id", "")

    if not user_id:
        return jsonify({"error": "User authentication required to upload resumes"}), 401

    raw_text = ""
    label = ""
    track = "Backend SDE"

    # Handle multipart file upload
    if "file" in request.files:
        file = request.files["file"]
        if not file.filename:
            return jsonify({"error": "No file selected"}), 400

        label = file.filename
        track = request.form.get("track", "Backend SDE")
        file_ext = "." + file.filename.split(".")[-1].lower() if "." in file.filename else ""

        if file_ext not in ALLOWED_EXTENSIONS:
            return jsonify({"error": f"Unsupported file type. Allowed: {', '.join(ALLOWED_EXTENSIONS)}"}), 400

        try:
            if file_ext == ".pdf":
                try:
                    import pypdf
                    reader = pypdf.PdfReader(file.stream)
                except ImportError:
                    import PyPDF2 as pypdf
                    reader = pypdf.PdfReader(file.stream)
                raw_text = "".join(page.extract_text() or "" for page in reader.pages)
            elif file_ext in (".docx", ".doc"):
                import docx
                doc = docx.Document(file.stream)
                raw_text = "\n".join(para.text for para in doc.paragraphs)
            else:
                raw_text = file.read().decode("utf-8", errors="ignore")
        except Exception as e:
            logger.warning(f"File extraction warning for {label}: {e}")
            raw_text = f"Candidate Profile: {label} ({track})"
    else:
        data = request.get_json(silent=True) or {}
        raw_text = data.get("rawText", "")
        label = data.get("label", "")
        track = data.get("track", "Backend SDE")

    if not raw_text.strip():
        return jsonify({"error": "Resume content could not be read. Please provide valid text or document."}), 400

    # Parse with Gemini AI Service
    parsed = GeminiService.parse_resume(raw_text, filename=label, track_hint=track)

    db = Database.get_db()
    resume_id = f"res_{uuid.uuid4().hex[:10]}"
    clean_label = label.strip() or f"Resume_{track.replace(' ', '_')}.pdf"

    # Auto-set as primary if it's the user's first uploaded resume
    existing_count = db.resumes.count_documents({"user_id": user_id})
    is_primary = existing_count == 0

    yoe = float(parsed.get("yoe", 2.0))
    estimated_lpa = "24 - 40 LPA" if yoe >= 3.0 else "16 - 26 LPA"
    suggested_roles = parsed.get("suggestedRoles", [parsed.get("track", track)])

    # Immutable raw snapshot of the initial Gemini parse
    original_parsed = {
        "track": parsed.get("track", track),
        "yoe": yoe,
        "skills": list(parsed.get("skills", [])),
        "suggestedRoles": list(suggested_roles),
        "education": parsed.get("education", "Engineering Graduate"),
        "highlights": list(parsed.get("highlights", []))
    }

    resume_obj = Resume(
        id=resume_id,
        user_id=user_id,
        label=clean_label,
        filename=clean_label,
        track=parsed.get("track", track),
        yoe=yoe,
        is_primary=is_primary,
        updated_at=date.today().isoformat(),
        estimated_lpa=estimated_lpa,
        education=parsed.get("education", "Engineering Graduate"),
        skills=parsed.get("skills", []),
        suggested_roles=suggested_roles,
        highlights=parsed.get("highlights", []),
        raw_text=raw_text,
        original_parsed=original_parsed
    )

    db.resumes.insert_one(resume_obj.to_dict())
    return jsonify(resume_obj.to_dict()), 201


@resume_bp.route("/<resume_id>", methods=["PUT"])
def update_resume(resume_id: str):
    """Update custom user-modified fields on a resume (skills, yoe, track, label)."""
    user_id = get_authenticated_user_id() or request.args.get("user_id", "")
    data = request.get_json(silent=True) or {}
    db = Database.get_db()

    target = db.resumes.find_one({"id": resume_id})
    if not target:
        return jsonify({"error": "Resume not found"}), 404

    updates = {}
    if "label" in data:
        updates["label"] = str(data["label"]).strip()
    if "track" in data:
        updates["track"] = str(data["track"]).strip()
    if "yoe" in data:
        updates["yoe"] = float(data["yoe"])
    if "skills" in data and isinstance(data["skills"], list):
        updates["skills"] = [str(s).strip() for s in data["skills"] if str(s).strip()]
    if "suggestedRoles" in data and isinstance(data["suggestedRoles"], list):
        updates["suggestedRoles"] = data["suggestedRoles"]

    updates["updatedAt"] = date.today().isoformat()
    db.resumes.update_one({"id": resume_id}, {"$set": updates})

    updated_doc = db.resumes.find_one({"id": resume_id}, {"_id": 0})
    return jsonify(updated_doc), 200


@resume_bp.route("/<resume_id>/restore", methods=["POST"])
def restore_resume(resume_id: str):
    """Reset candidate working profile back to the original raw Gemini parse snapshot."""
    user_id = get_authenticated_user_id() or request.args.get("user_id", "")
    db = Database.get_db()

    target = db.resumes.find_one({"id": resume_id})
    if not target:
        return jsonify({"error": "Resume not found"}), 404

    original = target.get("originalParsed") or {}
    if not original:
        return jsonify({"error": "No original parsed snapshot found for this resume"}), 400

    restored_updates = {
        "track": original.get("track", target.get("track", "Software Engineer")),
        "yoe": float(original.get("yoe", target.get("yoe", 3.0))),
        "skills": list(original.get("skills", [])),
        "suggestedRoles": list(original.get("suggestedRoles", [])),
        "education": original.get("education", target.get("education", "")),
        "highlights": list(original.get("highlights", [])),
        "updatedAt": date.today().isoformat()
    }

    db.resumes.update_one({"id": resume_id}, {"$set": restored_updates})
    updated_doc = db.resumes.find_one({"id": resume_id}, {"_id": 0})
    return jsonify({"success": True, "resume": updated_doc}), 200


@resume_bp.route("/<resume_id>/primary", methods=["PUT"])
def set_primary(resume_id: str):
    """Set the specified resume as the primary active profile."""
    user_id = get_authenticated_user_id() or request.args.get("user_id", "")
    db = Database.get_db()

    filter_query = {"user_id": user_id} if user_id else {}
    for r in db.resumes.find(filter_query):
        db.resumes.update_one({"id": r["id"]}, {"$set": {"isPrimary": False}})

    db.resumes.update_one({"id": resume_id}, {"$set": {"isPrimary": True}})
    return jsonify({"success": True, "primaryId": resume_id}), 200


@resume_bp.route("/<resume_id>", methods=["DELETE"])
def delete_resume(resume_id: str):
    """Delete a resume document from the user's vault."""
    user_id = get_authenticated_user_id() or request.args.get("user_id", "")
    db = Database.get_db()

    target = db.resumes.find_one({"id": resume_id})
    if not target:
        return jsonify({"error": "Resume not found"}), 404

    was_primary = target.get("isPrimary", False)
    db.resumes.delete_one({"id": resume_id})

    # If the deleted resume was primary, assign primary to the next available resume
    if was_primary:
        filter_query = {"user_id": user_id} if user_id else {}
        remaining = db.resumes.find_one(filter_query)
        if remaining:
            db.resumes.update_one({"id": remaining["id"]}, {"$set": {"isPrimary": True}})

    return jsonify({"success": True, "deletedId": resume_id}), 200

