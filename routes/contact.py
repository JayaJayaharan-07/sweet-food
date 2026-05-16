"""
Sweet Food — routes/contact.py
POST /api/contact  — save contact message
GET  /api/contact  — list messages
"""

import re
from flask import Blueprint, request, jsonify
from db.database import query_all, execute

contact_bp = Blueprint('contact', __name__)


# ── POST /api/contact ─────────────────────────────────────────
@contact_bp.route('/', methods=['POST'])
def send_message():
    data = request.get_json(silent=True) or {}

    name    = (data.get('name')    or '').strip()
    email   = (data.get('email')   or '').strip().lower()
    subject = (data.get('subject') or '').strip()
    message = (data.get('message') or '').strip()

    if not name or not email or not message:
        return jsonify(error='Name, email, and message are required.'), 400

    if not re.match(r'^[^\s@]+@[^\s@]+\.[^\s@]+$', email):
        return jsonify(error='Please enter a valid email address.'), 400

    if len(message) < 10:
        return jsonify(error='Message must be at least 10 characters.'), 400

    rowid, _ = execute(
        'INSERT INTO contact_messages (name, email, subject, message) VALUES (?, ?, ?, ?)',
        (name, email, subject, message)
    )

    ref = f'MSG-{str(rowid).zfill(5)}'

    return jsonify(
        ref=ref,
        message='Your message has been received. We will reply within 24 hours!'
    ), 201


# ── GET /api/contact ──────────────────────────────────────────
@contact_bp.route('/', methods=['GET'])
def list_messages():
    messages = query_all(
        'SELECT id, name, email, subject, created_at FROM contact_messages ORDER BY created_at DESC'
    )
    return jsonify(messages=messages, count=len(messages))