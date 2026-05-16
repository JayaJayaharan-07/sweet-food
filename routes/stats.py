"""
Sweet Food — routes/stats.py
GET /api/stats — public platform-wide statistics for the frontend
"""

from flask import Blueprint, jsonify
from db.database import query_one, query_all

stats_bp = Blueprint('stats', __name__)


@stats_bp.route('/', methods=['GET'])
def get_stats():
    # Total meals shared (sum of serves on claimed/available listings)
    meals = query_one("""
        SELECT COALESCE(SUM(serves), 0) as total
        FROM food_listings
        WHERE status IN ('available', 'claimed')
    """)

    # Available right now
    available = query_one(
        "SELECT COUNT(*) as n FROM food_listings WHERE status = 'available'"
    )

    # Total listings ever
    total_listings = query_one('SELECT COUNT(*) as n FROM food_listings')

    # Enquiries received
    enquiries = query_one('SELECT COUNT(*) as n FROM enquiries')

    # Unique locations (cities, rough count)
    locations = query_all(
        "SELECT DISTINCT location FROM food_listings"
    )
    # Unique cities: take the part after the last comma
    cities = set()
    for row in locations:
        parts = row['location'].split(',')
        cities.add(parts[-1].strip())

    return jsonify(
        meals_shared      = meals['total']        if meals      else 0,
        available_now     = available['n']        if available  else 0,
        total_listings    = total_listings['n']   if total_listings else 0,
        enquiries_received= enquiries['n']        if enquiries  else 0,
        cities_active     = max(len(cities), 1),
    )