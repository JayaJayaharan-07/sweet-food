"""
Sweet Food — routes/enquiry.py
POST /api/enquiry        — submit food request
GET  /api/enquiry        — list all enquiries
GET  /api/enquiry/<id>   — single enquiry
"""

from flask import Blueprint, request, jsonify, g
from db.database import query_all, query_one, execute
from middleware.auth import optional_auth
import threading

enquiry_bp = Blueprint('enquiry', __name__)


# ── POST /api/enquiry ─────────────────────────────────────────
@enquiry_bp.route('/', methods=['POST'])
@optional_auth
def submit_enquiry():
    data = request.get_json(silent=True) or {}

    name            = (data.get('name')         or '').strip()
    contact         = (data.get('contact')       or '').strip()
    organisation    = (data.get('organisation')  or '').strip()
    org_type        = (data.get('org_type')      or '').strip()
    location        = (data.get('location')      or '').strip()
    people          = data.get('people')
    food_ref        = (data.get('food_ref')      or '').strip()
    urgency         = (data.get('urgency')       or 'today').strip()
    diet            = (data.get('diet')          or 'any').strip()
    message         = (data.get('message')       or '').strip()
    food_listing_id = data.get('food_listing_id')

    # Required validation
    missing = []
    if not name:     missing.append('name')
    if not contact:  missing.append('contact')
    if not location: missing.append('location')
    if people is None: missing.append('number of people')
    if not message:  missing.append('message')

    if missing:
        return jsonify(error=f"Missing required fields: {', '.join(missing)}."), 400

    try:
        people_int = int(people)
        if people_int < 1:
            raise ValueError
    except (ValueError, TypeError):
        return jsonify(error='People must be a positive integer.'), 400

    # Verify linked listing if provided
    if food_listing_id:
        listing = query_one('SELECT id FROM food_listings WHERE id = ?', (food_listing_id,))
        if not listing:
            return jsonify(error='Linked food listing not found.'), 404

    user_id = g.user['id'] if g.user else None

    rowid, _ = execute("""
        INSERT INTO enquiries
          (user_id, food_listing_id, name, contact, organisation, org_type,
           location, people, food_ref, urgency, diet, message)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (user_id, food_listing_id or None, name, contact,
          organisation, org_type, location, people_int,
          food_ref, urgency, diet, message))

    # Mark listing as claimed if linked
    if food_listing_id:
        execute(
            "UPDATE food_listings SET status = 'claimed' WHERE id = ? AND status = 'available'",
            (food_listing_id,)
        )

    enquiry = query_one('SELECT * FROM enquiries WHERE id = ?', (rowid,))
    ref     = f'ENQ-{str(rowid).zfill(5)}'

    # Fetch linked listing for email context (or use empty dict)
    listing = {}
    if food_listing_id:
        listing = query_one('SELECT * FROM food_listings WHERE id = ?', (food_listing_id,)) or {}

    # Send all emails in background threads (non-blocking)
    def send_emails():
        try:
            from mailer import (
                notify_donor_food_requested,
                notify_receiver_confirmation,
                notify_admin_new_enquiry
            )
            # 1. Email the donor (only if donor's contact is an email address)
            donor_contact = listing.get('contact', '')
            notify_donor_food_requested(donor_contact, enquiry, listing)

            # 2. Email the receiver confirmation (only if they entered an email)
            receiver_contact = enquiry.get('contact', '')
            notify_receiver_confirmation(receiver_contact, enquiry, listing)

            # 3. Always email admin
            notify_admin_new_enquiry(enquiry, listing)
        except Exception as e:
            print(f'   ⚠️  Email thread error: {e}')

    threading.Thread(target=send_emails, daemon=True).start()

    return jsonify(
        enquiry=enquiry,
        ref=ref,
        message='Enquiry submitted! We will contact you within 2 hours.'
    ), 201


# ── GET /api/enquiry ──────────────────────────────────────────
@enquiry_bp.route('/', methods=['GET'])
def list_enquiries():
    enquiries = query_all('SELECT * FROM enquiries ORDER BY created_at DESC')
    return jsonify(enquiries=enquiries, count=len(enquiries))


# ── GET /api/enquiry/<id> ─────────────────────────────────────
@enquiry_bp.route('/<int:enq_id>', methods=['GET'])
def get_enquiry(enq_id):
    enquiry = query_one('SELECT * FROM enquiries WHERE id = ?', (enq_id,))
    if not enquiry:
        return jsonify(error='Enquiry not found.'), 404
    return jsonify(enquiry=enquiry)