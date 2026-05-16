"""
╔══════════════════════════════════════════════════════════════╗
║  Sweet Food — db/database.py                                 ║
║  SQLite database layer using Python stdlib sqlite3           ║
║  - Schema creation (idempotent, IF NOT EXISTS)               ║
║  - Thread-safe connection factory                            ║
║  - Seed data for demo listings                               ║
╚══════════════════════════════════════════════════════════════╝
"""

import sqlite3
import os
from contextlib import contextmanager

# ─── DB file path ─────────────────────────────────────────────
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DB_PATH  = os.path.join(BASE_DIR, 'sweetfood.db')


# ─── Connection factory ───────────────────────────────────────
def get_conn():
    """
    Returns a sqlite3 connection with:
    - Row factory → dict-like rows (row['column'])
    - Foreign keys enforced
    - WAL journal mode for concurrency
    """
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row   # rows behave like dicts
    conn.execute('PRAGMA foreign_keys = ON')
    conn.execute('PRAGMA journal_mode = WAL')
    return conn


@contextmanager
def db_cursor():
    """Context manager: auto-commits on success, rolls back on error."""
    conn = get_conn()
    try:
        cur = conn.cursor()
        yield cur
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def query_all(sql, params=()):
    """Execute SELECT, return list of dicts."""
    conn = get_conn()
    try:
        rows = conn.execute(sql, params).fetchall()
        return [dict(r) for r in rows]
    finally:
        conn.close()


def query_one(sql, params=()):
    """Execute SELECT, return single dict or None."""
    conn = get_conn()
    try:
        row = conn.execute(sql, params).fetchone()
        return dict(row) if row else None
    finally:
        conn.close()


def execute(sql, params=()):
    """Execute INSERT/UPDATE/DELETE. Returns (lastrowid, rowcount)."""
    conn = get_conn()
    try:
        cur = conn.execute(sql, params)
        conn.commit()
        return cur.lastrowid, cur.rowcount
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


# ─── Schema ───────────────────────────────────────────────────
SCHEMA = """
-- Users
CREATE TABLE IF NOT EXISTS users (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  name       TEXT    NOT NULL,
  email      TEXT    UNIQUE NOT NULL,
  password   TEXT    NOT NULL,
  phone      TEXT,
  role       TEXT    NOT NULL DEFAULT 'donor',  -- donor | receiver | admin
  location   TEXT,
  created_at TEXT    NOT NULL DEFAULT (datetime('now'))
);

-- Food listings
CREATE TABLE IF NOT EXISTS food_listings (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id     INTEGER REFERENCES users(id) ON DELETE SET NULL,
  donor_name  TEXT    NOT NULL,
  contact     TEXT    NOT NULL,
  location    TEXT    NOT NULL,
  food_name   TEXT    NOT NULL,
  food_type   TEXT    NOT NULL,  -- cooked | raw | bakery | fruits | snacks | other
  quantity    TEXT    NOT NULL,
  serves      INTEGER NOT NULL,
  pickup_time TEXT    NOT NULL,
  notes       TEXT    NOT NULL DEFAULT '',
  distance    TEXT    NOT NULL DEFAULT 'Near You',
  status      TEXT    NOT NULL DEFAULT 'available',  -- available | claimed | expired
  created_at  TEXT    NOT NULL DEFAULT (datetime('now'))
);

-- Enquiries / food requests
CREATE TABLE IF NOT EXISTS enquiries (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id         INTEGER REFERENCES users(id) ON DELETE SET NULL,
  food_listing_id INTEGER REFERENCES food_listings(id) ON DELETE SET NULL,
  name            TEXT    NOT NULL,
  contact         TEXT    NOT NULL,
  organisation    TEXT    NOT NULL DEFAULT '',
  org_type        TEXT    NOT NULL DEFAULT '',
  location        TEXT    NOT NULL,
  people          INTEGER NOT NULL,
  food_ref        TEXT    NOT NULL DEFAULT '',
  urgency         TEXT    NOT NULL DEFAULT 'today',
  diet            TEXT    NOT NULL DEFAULT 'any',
  message         TEXT    NOT NULL,
  status          TEXT    NOT NULL DEFAULT 'pending',  -- pending | approved | rejected
  created_at      TEXT    NOT NULL DEFAULT (datetime('now'))
);

-- Contact messages
CREATE TABLE IF NOT EXISTS contact_messages (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  name       TEXT    NOT NULL,
  email      TEXT    NOT NULL,
  subject    TEXT    NOT NULL DEFAULT '',
  message    TEXT    NOT NULL,
  created_at TEXT    NOT NULL DEFAULT (datetime('now'))
);
"""

# ─── Seed data ────────────────────────────────────────────────
SEED_LISTINGS = [
    {
        'donor_name': 'Meera Krishnan',
        'contact':    '9876543210',
        'location':   'RS Puram, Coimbatore',
        'food_name':  'Chicken Biryani',
        'food_type':  'cooked',
        'quantity':   '15 kg',
        'serves':     80,
        'pickup_time':'Today 7:00 PM',
        'notes':      'Freshly cooked for wedding reception. 3 large containers. Still warm.',
        'distance':   '1.2 km',
    },
    {
        'donor_name': 'Rajesh Bakery',
        'contact':    '9876543211',
        'location':   'Gandhipuram, Coimbatore',
        'food_name':  'Assorted Bread & Buns',
        'food_type':  'bakery',
        'quantity':   '60 pieces',
        'serves':     30,
        'pickup_time':'Today 9:00 PM',
        'notes':      'Fresh baked today. Mixed varieties. Best before midnight.',
        'distance':   '2.4 km',
    },
    {
        'donor_name': 'Saraswathi Iyer',
        'contact':    '9876543212',
        'location':   'Peelamedu, Coimbatore',
        'food_name':  'Idli, Sambar & Chutney',
        'food_type':  'cooked',
        'quantity':   '200 pieces',
        'serves':     100,
        'pickup_time':'Tomorrow 8:00 AM',
        'notes':      'Pure vegetarian. Made for temple event. Sambar in separate containers.',
        'distance':   '3.8 km',
    },
    {
        'donor_name': 'Fresh Market Stall',
        'contact':    '9876543213',
        'location':   'Town Hall Market, Coimbatore',
        'food_name':  'Fresh Vegetables Mix',
        'food_type':  'raw',
        'quantity':   '12 kg',
        'serves':     60,
        'pickup_time':'Today 6:00 PM',
        'notes':      'Tomatoes, beans, carrots, leafy greens. Please bring bags.',
        'distance':   '4.1 km',
    },
    {
        'donor_name': 'Lakshmi Sweets',
        'contact':    '9876543214',
        'location':   'Saibaba Colony, Coimbatore',
        'food_name':  'Festival Sweets Assortment',
        'food_type':  'snacks',
        'quantity':   '25 boxes',
        'serves':     100,
        'pickup_time':'Today 8:00 PM',
        'notes':      'Ladoo, halwa, mysore pak. All vegetarian.',
        'distance':   '2.9 km',
    },
    {
        'donor_name': 'Kavitha Priya',
        'contact':    '9876543215',
        'location':   'Singanallur, Coimbatore',
        'food_name':  'Mixed Fruit Basket',
        'food_type':  'fruits',
        'quantity':   '8 kg',
        'serves':     40,
        'pickup_time':'Tomorrow 10:00 AM',
        'notes':      'Apples, bananas, oranges, grapes. All fresh.',
        'distance':   '5.5 km',
    },
    {
        'donor_name': 'Hotel Ashoka Kitchen',
        'contact':    '9876543216',
        'location':   'Race Course, Coimbatore',
        'food_name':  'Rice, Dal & Vegetable Curry',
        'food_type':  'cooked',
        'quantity':   '20 kg',
        'serves':     120,
        'pickup_time':'Today 5:30 PM',
        'notes':      'Corporate lunch surplus. Vegetarian. Steel containers.',
        'distance':   '3.2 km',
    },
    {
        'donor_name': 'Anbu Illam Bakery',
        'contact':    '9876543217',
        'location':   'Hopes College, Coimbatore',
        'food_name':  'Pastries & Cream Cakes',
        'food_type':  'bakery',
        'quantity':   '32 pieces',
        'serves':     32,
        'pickup_time':'Today 7:30 PM',
        'notes':      'Cream-filled pastries. Consume within 3 hours of pickup.',
        'distance':   '6.1 km',
    },
]


# ─── Public init function ─────────────────────────────────────
def init_db():
    """Create tables and seed demo data. Called once at server start."""
    # Create all tables
    conn = get_conn()
    try:
        conn.executescript(SCHEMA)
        conn.commit()
    finally:
        conn.close()

    # Seed only if empty
    row = query_one('SELECT COUNT(*) as n FROM food_listings')
    if row and row['n'] == 0:
        print('   📦 Empty database — seeding demo data…')
        conn = get_conn()
        try:
            for s in SEED_LISTINGS:
                conn.execute("""
                    INSERT INTO food_listings
                      (donor_name, contact, location, food_name, food_type,
                       quantity, serves, pickup_time, notes, distance)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """, (s['donor_name'], s['contact'], s['location'],
                      s['food_name'],  s['food_type'], s['quantity'],
                      s['serves'],     s['pickup_time'], s['notes'], s['distance']))
            conn.commit()
            print(f'   ✅ Seeded {len(SEED_LISTINGS)} demo food listings')
        except Exception as e:
            conn.rollback()
            print(f'   ⚠️  Seed failed: {e}')
        finally:
            conn.close()

    print(f'   ✅ Database ready: {DB_PATH}')