"""
Authentication Routes
Provides JWT authentication, password hashing with bcrypt, registration, and session verification.
"""

from datetime import datetime, timedelta
import uuid
import re
import jwt
from flask import Blueprint, request, jsonify
from config import Config
from database import Database
from models.user import User

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")

EMAIL_REGEX = re.compile(r"^[\w\.-]+@[\w\.-]+\.\w+$")


def generate_jwt(user_id: str, email: str) -> str:
    """Generate HS256 JWT access token with configured expiration."""
    payload = {
        "sub": user_id,
        "email": email,
        "exp": datetime.utcnow() + timedelta(hours=Config.JWT_EXPIRATION_HOURS),
        "iat": datetime.utcnow()
    }
    return jwt.encode(payload, Config.JWT_SECRET_KEY, algorithm="HS256")


def get_authenticated_user_id() -> str:
    """Extract and verify user_id from Authorization Bearer header."""
    auth_header = request.headers.get("Authorization", "")
    if auth_header.startswith("Bearer "):
        token = auth_header.split(" ")[1]
        try:
            payload = jwt.decode(token, Config.JWT_SECRET_KEY, algorithms=["HS256"])
            return str(payload.get("sub", ""))
        except jwt.PyJWTError:
            pass
    return ""


@auth_bp.route("/register", methods=["POST"])
def register():
    """Register a new user account with hashed credentials."""
    data = request.get_json(silent=True) or {}
    email = data.get("email", "").strip().lower()
    name = data.get("name", "").strip() or email.split("@")[0]
    password = data.get("password", "")

    if not email or not password:
        return jsonify({"error": "Email and password are required"}), 400

    if not EMAIL_REGEX.match(email):
        return jsonify({"error": "Please provide a valid email address"}), 400

    if len(password) < 6:
        return jsonify({"error": "Password must be at least 6 characters long"}), 400

    db = Database.get_db()
    existing = db.users.find_one({"email": email})
    if existing:
        return jsonify({"error": "An account with this email already exists"}), 409

    user_id = f"usr_{uuid.uuid4().hex[:10]}"
    hashed_password = User.hash_password(password)

    user_obj = User(
        id=user_id,
        name=name,
        email=email,
        password_hash=hashed_password,
        role="Software Engineer",
        yoe=3.0,
        education="",
        location="Bengaluru, IN",
        target_lpa="24 - 40 LPA",
        notice_days=30,
        skills=[]
    )

    db.users.insert_one(user_obj.to_dict(include_sensitive=True))
    token = generate_jwt(user_id, email)

    return jsonify({
        "token": token,
        "user": user_obj.to_dict(include_sensitive=False)
    }), 201


@auth_bp.route("/login", methods=["POST"])
def login():
    """Authenticate user with email and password, returning JWT token."""
    data = request.get_json(silent=True) or {}
    email = data.get("email", "").strip().lower()
    password = data.get("password", "")

    if not email or not password:
        return jsonify({"error": "Email and password are required"}), 400

    db = Database.get_db()
    user_doc = db.users.find_one({"email": email})
    if not user_doc:
        return jsonify({"error": "Invalid email or password"}), 401

    stored_hash = user_doc.get("password_hash")
    if not User.verify_password(password, stored_hash):
        return jsonify({"error": "Invalid email or password"}), 401

    token = generate_jwt(user_doc["id"], user_doc["email"])
    user_doc.pop("password_hash", None)
    user_doc.pop("_id", None)

    return jsonify({
        "token": token,
        "user": user_doc
    }), 200


@auth_bp.route("/me", methods=["GET"])
def get_current_user():
    """Verify active JWT token and return authenticated user profile."""
    user_id = get_authenticated_user_id()
    if not user_id:
        return jsonify({"error": "Unauthorized or expired session"}), 401

    db = Database.get_db()
    user_doc = db.users.find_one({"id": user_id}, {"_id": 0, "password_hash": 0})
    if not user_doc:
        return jsonify({"error": "User account not found"}), 404

    return jsonify({"user": user_doc}), 200


# --- GitHub OAuth Flow ---

@auth_bp.route("/github/login", methods=["GET"])
def github_login():
    """Initiates GitHub OAuth flow by redirecting to GitHub authorization page."""
    client_id = Config.GITHUB_CLIENT_ID
    if not client_id:
        return jsonify({"error": "GitHub OAuth is not configured on this server"}), 500

    redirect_uri = f"https://github.com/login/oauth/authorize?client_id={client_id}&scope=user:email"
    from flask import redirect
    return redirect(redirect_uri)


@auth_bp.route("/github/callback", methods=["GET"])
def github_callback():
    """GitHub OAuth callback: exchanges authorization code for profile and JWT token."""
    from flask import redirect
    import requests

    code = request.args.get("code")
    if not code:
        return redirect(f"{Config.FRONTEND_URL}/?error=Missing+GitHub+code")

    try:
        # 1. Exchange authorization code for access token
        token_res = requests.post(
            "https://github.com/login/oauth/access_token",
            headers={"Accept": "application/json"},
            data={
                "client_id": Config.GITHUB_CLIENT_ID,
                "client_secret": Config.GITHUB_CLIENT_SECRET,
                "code": code
            },
            timeout=10
        )
        token_data = token_res.json()
        access_token = token_data.get("access_token")
        if not access_token:
            return redirect(f"{Config.FRONTEND_URL}/?error=GitHub+token+exchange+failed")

        # 2. Fetch authenticated GitHub user profile
        user_res = requests.get(
            "https://api.github.com/user",
            headers={"Authorization": f"Bearer {access_token}"},
            timeout=10
        )
        gh_user = user_res.json()
        email = gh_user.get("email")

        # 3. If primary email is private, fetch from emails endpoint
        if not email:
            emails_res = requests.get(
                "https://api.github.com/user/emails",
                headers={"Authorization": f"Bearer {access_token}"},
                timeout=10
            )
            for item in emails_res.json() if emails_res.ok else []:
                if item.get("primary") and item.get("verified"):
                    email = item.get("email")
                    break

        email = email or f"{gh_user.get('login', 'user')}@users.noreply.github.com"
        name = gh_user.get("name") or gh_user.get("login") or "GitHub User"
        gh_id = str(gh_user.get("id"))

        db = Database.get_db()
        # Find existing user by email or github id
        user_doc = db.users.find_one({"$or": [{"email": email}, {"github_id": gh_id}]})
        if not user_doc:
            user_id = f"usr_gh_{gh_id}"
            user_doc = {
                "id": user_id,
                "name": name,
                "email": email,
                "github_id": gh_id,
                "avatar_url": gh_user.get("avatar_url", ""),
                "auth_method": "GitHub OAuth 2.0",
                "role": "Software Engineer",
                "yoe": 3.0,
                "location": gh_user.get("location") or "Bengaluru, IN",
                "target_lpa": "24 - 40 LPA",
                "notice_days": 30,
                "skills": [],
                "created_at": datetime.utcnow().isoformat()
            }
            db.users.insert_one(user_doc)
        else:
            user_id = user_doc["id"]

        jwt_token = generate_jwt(user_id, email)
        return redirect(f"{Config.FRONTEND_URL}/?token={jwt_token}&auth=github")
    except Exception as e:
        return redirect(f"{Config.FRONTEND_URL}/?error={str(e)}")


# --- Google OAuth Flow ---

@auth_bp.route("/google/login", methods=["GET"])
def google_login():
    """Initiates Google OAuth flow by redirecting to Google authorization page."""
    from flask import redirect
    import urllib.parse

    client_id = Config.GOOGLE_CLIENT_ID
    if not client_id:
        return jsonify({"error": "Google OAuth is not configured on this server yet"}), 500

    redirect_uri = "http://localhost:5000/api/auth/google/callback"
    params = {
        "client_id": client_id,
        "redirect_uri": redirect_uri,
        "response_type": "code",
        "scope": "openid email profile",
        "access_type": "offline",
        "prompt": "consent"
    }
    url = f"https://accounts.google.com/o/oauth2/v2/auth?{urllib.parse.urlencode(params)}"
    return redirect(url)


@auth_bp.route("/google/callback", methods=["GET"])
def google_callback():
    """Google OAuth callback: exchanges authorization code for Google profile and JWT token."""
    from flask import redirect
    import requests

    code = request.args.get("code")
    if not code:
        return redirect(f"{Config.FRONTEND_URL}/?error=Missing+Google+code")

    try:
        redirect_uri = "http://localhost:5000/api/auth/google/callback"
        token_res = requests.post(
            "https://oauth2.googleapis.com/token",
            data={
                "code": code,
                "client_id": Config.GOOGLE_CLIENT_ID,
                "client_secret": Config.GOOGLE_CLIENT_SECRET,
                "redirect_uri": redirect_uri,
                "grant_type": "authorization_code"
            },
            timeout=10
        )
        token_data = token_res.json()
        access_token = token_data.get("access_token")
        if not access_token:
            return redirect(f"{Config.FRONTEND_URL}/?error=Google+token+exchange+failed")

        user_info_res = requests.get(
            "https://www.googleapis.com/oauth2/v2/userinfo",
            headers={"Authorization": f"Bearer {access_token}"},
            timeout=10
        )
        google_user = user_info_res.json()
        email = google_user.get("email")
        name = google_user.get("name") or "Google User"
        google_id = google_user.get("id")

        db = Database.get_db()
        user_doc = db.users.find_one({"$or": [{"email": email}, {"google_id": google_id}]})
        if not user_doc:
            user_id = f"usr_goog_{google_id}"
            user_doc = {
                "id": user_id,
                "name": name,
                "email": email,
                "google_id": google_id,
                "avatar_url": google_user.get("picture", ""),
                "auth_method": "Google OAuth 2.0",
                "role": "Software Engineer",
                "yoe": 3.0,
                "location": "Bengaluru, IN",
                "target_lpa": "24 - 40 LPA",
                "notice_days": 30,
                "skills": [],
                "created_at": datetime.utcnow().isoformat()
            }
            db.users.insert_one(user_doc)
        else:
            user_id = user_doc["id"]

        jwt_token = generate_jwt(user_id, email)
        return redirect(f"{Config.FRONTEND_URL}/?token={jwt_token}&auth=google")
    except Exception as e:
        return redirect(f"{Config.FRONTEND_URL}/?error={str(e)}")

