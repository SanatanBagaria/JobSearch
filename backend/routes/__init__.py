"""
Routes Blueprint Registry
Registers all modular API blueprints with the Flask application.
"""

from flask import Flask
from .auth_routes import auth_bp
from .resume_routes import resume_bp
from .preference_routes import preference_bp
from .job_routes import job_bp


def register_routes(app: Flask) -> None:
    """Register active REST API blueprints."""
    app.register_blueprint(auth_bp)
    app.register_blueprint(resume_bp)
    app.register_blueprint(preference_bp)
    app.register_blueprint(job_bp)
