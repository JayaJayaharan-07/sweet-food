"""
╔══════════════════════════════════════════════════════════════╗
║  Sweet Food — server.py                                      ║
║  Python / Flask REST API + SQLite backend                    ║
║  Stack: Flask · PyJWT · Werkzeug · sqlite3 (stdlib)          ║
╚══════════════════════════════════════════════════════════════╝

Routes
------
  POST /api/auth/register   — create account
  POST /api/auth/login      — sign in → JWT
  GET  /api/auth/me         — fetch own profile

  GET    /api/food           — list/search/filter food listings
  POST   /api/food           — add new listing
  GET    /api/food/<id>      — single listing
  PATCH  /api/food/<id>      — update status
  DELETE /api/food/<id>      — delete (owner / admin)

  POST /api/enquiry          — submit food request
  GET  /api/enquiry          — list all enquiries
  GET  /api/enquiry/<id>     — single enquiry

  POST /api/contact          — send contact message
  GET  /api/contact          — list messages (admin)

  GET  /api/stats            — public platform stats
  GET  /api/health           — server health check

  GET  /*                    — serve frontend static files
"""

import os
from dotenv import load_dotenv
load_dotenv()  # Load .env file — must be before any os.environ.get() calls

from flask import Flask, send_from_directory, jsonify
from flask.helpers import send_file

from db.database import init_db
from routes.auth    import auth_bp
from routes.food    import food_bp
from routes.enquiry import enquiry_bp
from routes.contact import contact_bp
from routes.stats   import stats_bp

# ─── App factory ──────────────────────────────────────────────
app = Flask(__name__, static_folder='public', static_url_path='')
app.url_map.strict_slashes = False  # Fix: /api/food and /api/food/ both work

# ─── Config ───────────────────────────────────────────────────
app.config['SECRET_KEY']   = os.environ.get('JWT_SECRET', 'sweetfood_dev_secret_CHANGE_IN_PROD')
app.config['DEBUG']        = os.environ.get('FLASK_DEBUG', 'false').lower() == 'true'
PORT                       = int(os.environ.get('PORT', 3000))

# ─── CORS — allow any origin in dev ───────────────────────────
@app.after_request
def add_cors(response):
    response.headers['Access-Control-Allow-Origin']  = '*'
    response.headers['Access-Control-Allow-Headers'] = 'Content-Type, Authorization'
    response.headers['Access-Control-Allow-Methods'] = 'GET, POST, PATCH, DELETE, OPTIONS'
    return response

@app.route('/', defaults={'path': ''}, methods=['OPTIONS'])
@app.route('/<path:path>', methods=['OPTIONS'])
def options_handler(path):
    return '', 204

# ─── Security headers ─────────────────────────────────────────
@app.after_request
def add_security_headers(response):
    response.headers['X-Content-Type-Options'] = 'nosniff'
    response.headers['X-Frame-Options']        = 'DENY'
    return response

# ─── Register blueprints ──────────────────────────────────────
app.register_blueprint(auth_bp,    url_prefix='/api/auth')
app.register_blueprint(food_bp,    url_prefix='/api/food')
app.register_blueprint(enquiry_bp, url_prefix='/api/enquiry')
app.register_blueprint(contact_bp, url_prefix='/api/contact')
app.register_blueprint(stats_bp,   url_prefix='/api/stats')

# ─── Health check ─────────────────────────────────────────────
@app.route('/api/health')
def health():
    from datetime import datetime
    return jsonify(status='ok', timestamp=datetime.utcnow().isoformat(), version='2.0.0')

# ─── Serve frontend for all non-API routes ────────────────────
@app.route('/', defaults={'path': ''})
@app.route('/<path:path>')
def serve_frontend(path):
    """Serve static frontend files from /public directory."""
    public = os.path.join(os.path.dirname(__file__), 'public')
    target = os.path.join(public, path)

    # If the path is an actual file, serve it
    if path and os.path.isfile(target):
        return send_from_directory(public, path)

    # For HTML page routes, serve the matching HTML file
    html_file = path if path.endswith('.html') else path + '.html'
    html_path  = os.path.join(public, html_file)
    if os.path.isfile(html_path):
        return send_from_directory(public, html_file)

    # Fallback: index.html
    return send_from_directory(public, 'index.html')


# ─── Global error handlers ────────────────────────────────────
@app.errorhandler(404)
def not_found(e):
    # API 404 → JSON; page 404 → frontend
    from flask import request
    if request.path.startswith('/api/'):
        return jsonify(error='Endpoint not found.'), 404
    public = os.path.join(os.path.dirname(__file__), 'public')
    return send_from_directory(public, 'index.html')

@app.errorhandler(500)
def server_error(e):
    return jsonify(error='Internal server error.'), 500


# ─── Boot ─────────────────────────────────────────────────────
if __name__ == '__main__':
    init_db()
    print('\n┌─────────────────────────────────────────────┐')
    print(f'│  🌾 Sweet Food Server (Python / Flask)       │')
    print(f'│  Running at  http://localhost:{PORT}           │')
    print(f'│  API base    http://localhost:{PORT}/api        │')
    print( '└─────────────────────────────────────────────┘\n')
    app.run(host='0.0.0.0', port=PORT, debug=app.config['DEBUG'])