"""
Flask Application Factory
Configures CORS, registers routes, sets up database singleton, and defines standard error handlers.
"""

import logging
from flask import Flask, jsonify
from flask_cors import CORS
from config import Config
from database import Database
from routes import register_routes

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format="[%(asctime)s] %(levelname)s in %(module)s: %(message)s"
)
logger = logging.getLogger(__name__)


def create_app() -> Flask:
    """Application factory for Flask REST API."""
    app = Flask(__name__)
    app.config.from_object(Config)

    # Enable CORS for frontend clients
    CORS(app, resources={r"/api/*": {"origins": "*"}}, supports_credentials=True)

    # Initialize Database connection
    with app.app_context():
        Database.connect()

    # Register API Blueprints
    register_routes(app)

    @app.route("/api/health", methods=["GET"])
    def health_check():
        return jsonify({
            "status": "ONLINE",
            "service": "Job Radar Workstation API",
            "database": "Persistent Mock Database" if Database.is_mock else "MongoDB Live Cluster",
            "geminiModel": Config.GEMINI_MODEL,
            "version": "2.1.0"
        }), 200

    @app.errorhandler(400)
    def bad_request(e):
        return jsonify({"error": "Bad request", "details": str(e)}), 400

    @app.errorhandler(401)
    def unauthorized(e):
        return jsonify({"error": "Unauthorized access", "details": str(e)}), 401

    @app.errorhandler(404)
    def not_found(e):
        return jsonify({"error": "Resource not found"}), 404

    @app.errorhandler(405)
    def method_not_allowed(e):
        return jsonify({"error": "Method not allowed"}), 405

    @app.errorhandler(500)
    def server_error(e):
        logger.error(f"Internal server error: {e}")
        return jsonify({"error": "Internal server error"}), 500

    return app


if __name__ == "__main__":
    app = create_app()
    logger.info(f"Starting Backend API Server on port {Config.PORT}...")
    app.run(host="0.0.0.0", port=Config.PORT, debug=False, use_reloader=False)
