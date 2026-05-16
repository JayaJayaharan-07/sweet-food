"""
Sweet Food — routes/food.py
GET    /api/food        — list, search, filter, sort
POST   /api/food        — add new listing (auth optional)
GET    /api/food/<id>   — single listing
PATCH  /api/food/<id>   — update status
DELETE /api/food/<id>   — delete (owner or admin)
"""

from flask import Blueprint, request, jsonify, g
from db.database import query_all, query_one, execute
from middleware.auth import require_auth, optional_auth
import threading

food_bp = Blueprint('food', __name__)

VALID_TYPES  = {'cooked', 'raw', 'bakery', 'fruits', 'snacks', 'other'}
VALID_STATUS = {'available', 'claimed', 'expired'}

SORT_MAP = {
    'newest':      'created_at DESC',
    'oldest':      'created_at ASC',
    'serves-high': 'serves DESC',
    'serves-low':  'serves ASC',
}


# ── GET /api/food ─────────────────────────────────────────────
@food_bp.route('/', methods=['GET'])
def list_food():
    search = (request.args.get('search') or '').strip()
    ftype  = (request.args.get('type')   or 'all').strip()
    sort   = (request.args.get('sort')   or 'newest').strip()
    status = (request.args.get('status') or 'available').strip()

    sql    = 'SELECT * FROM food_listings WHERE 1=1'
    params = []

    # Status filter
    if status != 'all' and status in VALID_STATUS:
        sql += ' AND status = ?'
        params.append(status)

    # Type filter
    if ftype != 'all' and ftype in VALID_TYPES:
        sql += ' AND food_type = ?'
        params.append(ftype)

    # Full-text search
    if search:
        sql += ' AND (food_name LIKE ? OR location LIKE ? OR donor_name LIKE ? OR notes LIKE ?)'
        q = f'%{search}%'
        params.extend([q, q, q, q])

    # Sort
    sql += f" ORDER BY {SORT_MAP.get(sort, SORT_MAP['newest'])}"

    listings = query_all(sql, params)

    # Badge count
    stat_row = query_one("SELECT COUNT(*) as n FROM food_listings WHERE status='available'")
    total_available = stat_row['n'] if stat_row else 0

    return jsonify(listings=listings, count=len(listings), total_available=total_available)


# ── GET /api/food/<id> ────────────────────────────────────────
@food_bp.route('/<int:food_id>', methods=['GET'])
def get_food(food_id):
    listing = query_one('SELECT * FROM food_listings WHERE id = ?', (food_id,))
    if not listing:
        return jsonify(error='Listing not found.'), 404
    return jsonify(listing=listing)


# ── POST /api/food ────────────────────────────────────────────
@food_bp.route('/', methods=['POST'])
@optional_auth
def add_food():
    data = request.get_json(silent=True) or {}

    donor_name  = (data.get('donor_name')  or '').strip()
    contact     = (data.get('contact')     or '').strip()
    location    = (data.get('location')    or '').strip()
    food_name   = (data.get('food_name')   or '').strip()
    food_type   = (data.get('food_type')   or '').strip()
    quantity    = (data.get('quantity')    or '').strip()
    serves      = data.get('serves')
    pickup_time = (data.get('pickup_time') or '').strip()
    notes       = (data.get('notes')       or '').strip()

    # Validate required fields
    missing = []
    if not donor_name:  missing.append('donor name')
    if not contact:     missing.append('contact')
    if not location:    missing.append('location')
    if not food_name:   missing.append('food name')
    if not food_type:   missing.append('food type')
    if not quantity:    missing.append('quantity')
    if serves is None:  missing.append('number of serves')
    if not pickup_time: missing.append('pickup time')

    if missing:
        return jsonify(error=f"Missing required fields: {', '.join(missing)}."), 400

    if food_type not in VALID_TYPES:
        return jsonify(error=f"food_type must be one of: {', '.join(VALID_TYPES)}."), 400

    try:
        serves_int = int(serves)
        if serves_int < 1:
            raise ValueError
    except (ValueError, TypeError):
        return jsonify(error='serves must be a positive integer.'), 400

    user_id = g.user['id'] if g.user else None

    rowid, _ = execute("""
        INSERT INTO food_listings
          (user_id, donor_name, contact, location, food_name,
           food_type, quantity, serves, pickup_time, notes)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (user_id, donor_name, contact, location, food_name,
          food_type, quantity, serves_int, pickup_time, notes))

    listing = query_one('SELECT * FROM food_listings WHERE id = ?', (rowid,))
    ref     = f'FOOD-{str(rowid).zfill(5)}'

    # Send admin notification email in background (non-blocking)
    try:
        from mailer import notify_admin_new_listing
        threading.Thread(
            target=notify_admin_new_listing,
            args=(listing,),
            daemon=True
        ).start()
    except Exception:
        pass  # Email failure never blocks the API response

    return jsonify(listing=listing, ref=ref, message='Food listing added successfully!'), 201


# ── PATCH /api/food/<id> ──────────────────────────────────────
@food_bp.route('/<int:food_id>', methods=['PATCH'])
@optional_auth
def update_food(food_id):
    listing = query_one('SELECT * FROM food_listings WHERE id = ?', (food_id,))
    if not listing:
        return jsonify(error='Listing not found.'), 404

    data   = request.get_json(silent=True) or {}
    status = (data.get('status') or '').strip()

    if status:
        if status not in VALID_STATUS:
            return jsonify(error=f"Status must be one of: {', '.join(VALID_STATUS)}."), 400
        execute('UPDATE food_listings SET status = ? WHERE id = ?', (status, food_id))
        return jsonify(success=True, status=status)

    return jsonify(error='No updatable fields provided.'), 400


# ── DELETE /api/food/<id> ─────────────────────────────────────
@food_bp.route('/<int:food_id>', methods=['DELETE'])
@require_auth
def delete_food(food_id):
    listing = query_one('SELECT * FROM food_listings WHERE id = ?', (food_id,))
    if not listing:
        return jsonify(error='Listing not found.'), 404

    # Only owner or admin can delete
    if listing['user_id'] != g.user['id'] and g.user['role'] != 'admin':
        return jsonify(error='You are not authorised to delete this listing.'), 403

    execute('DELETE FROM food_listings WHERE id = ?', (food_id,))
    return jsonify(success=True, message='Listing deleted.')