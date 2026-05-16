"""
Sweet Food — routes/auth.py
POST /api/auth/register  — create account (donor or receiver)
POST /api/auth/login     — sign in → JWT
GET  /api/auth/me        — current user profile
"""

import os
import jwt
import datetime
from flask import Blueprint, request, jsonify, g
from werkzeug.security import generate_password_hash, check_password_hash

from db.database import query_one, execute
from middleware.auth import require_auth

auth_bp = Blueprint('auth', __name__)

SECRET     = os.environ.get('JWT_SECRET', 'sweetfood_dev_secret_CHANGE_IN_PROD')
JWT_EXPIRY = datetime.timedelta(days=7)


def _sign_token(user: dict) -> str:
    payload = {
        'id':    user['id'],
        'email': user['email'],
        'role':  user['role'],
        'name':  user['name'],
        'exp':   datetime.datetime.utcnow() + JWT_EXPIRY,
    }
    return jwt.encode(payload, SECRET, algorithm='HS256')


def _safe_user(user: dict) -> dict:
    """Strip password hash before sending to client."""
    return {k: v for k, v in user.items() if k != 'password'}


def _valid_email(email: str) -> bool:
    import re
    return bool(re.match(r'^[^\s@]+@[^\s@]+\.[^\s@]+$', email))


# ── POST /api/auth/register ───────────────────────────────────
@auth_bp.route('/register', methods=['POST'])
def register():
    data = request.get_json(silent=True) or {}

    name     = (data.get('name')     or '').strip()
    email    = (data.get('email')    or '').strip().lower()
    password = (data.get('password') or '')
    phone    = (data.get('phone')    or '').strip() or None
    role     = (data.get('role')     or 'donor').strip()
    location = (data.get('location') or '').strip() or None

    # Validate
    if not name or not email or not password:
        return jsonify(error='Name, email, and password are required.'), 400
    if not _valid_email(email):
        return jsonify(error='Please enter a valid email address.'), 400
    if len(password) < 6:
        return jsonify(error='Password must be at least 6 characters.'), 400
    if role not in ('donor', 'receiver'):
        return jsonify(error='Role must be "donor" or "receiver".'), 400

    # Duplicate check
    if query_one('SELECT id FROM users WHERE email = ?', (email,)):
        return jsonify(error='An account with this email already exists.'), 409

    hashed = generate_password_hash(password)
    rowid, _ = execute(
        'INSERT INTO users (name, email, password, phone, role, location) VALUES (?, ?, ?, ?, ?, ?)',
        (name, email, hashed, phone, role, location)
    )

    user  = query_one('SELECT * FROM users WHERE id = ?', (rowid,))
    token = _sign_token(user)

    return jsonify(
        message='Account created successfully!',
        token=token,
        user=_safe_user(user)
    ), 201


# ── POST /api/auth/login ──────────────────────────────────────
@auth_bp.route('/login', methods=['POST'])
def login():
    data = request.get_json(silent=True) or {}

    email    = (data.get('email')    or '').strip().lower()
    password = (data.get('password') or '')

    if not email or not password:
        return jsonify(error='Email and password are required.'), 400

    user = query_one('SELECT * FROM users WHERE email = ?', (email,))
    if not user or not check_password_hash(user['password'], password):
        return jsonify(error='Invalid email or password.'), 401

    token = _sign_token(user)

    return jsonify(
        message=f"Welcome back, {user['name']}!",
        token=token,
        user=_safe_user(user)
    )


# ── GET /api/auth/me ──────────────────────────────────────────
@auth_bp.route('/me', methods=['GET'])
@require_auth
def me():
    user = query_one('SELECT * FROM users WHERE id = ?', (g.user['id'],))
    if not user:
        return jsonify(error='User not found.'), 404
    return jsonify(user=_safe_user(user))