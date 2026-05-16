# 🌾 Sweet Food — Full-Stack Platform

A food redistribution platform connecting surplus food donors with organisations in need — orphanages, old-age homes, shelters, and NGOs.

---

## 🏗️ Architecture

```
sweetfood-py/
├── server.py              ← Flask app entry point
├── requirements.txt       ← Python dependencies
├── .env.example           ← Environment variable template
├── sweetfood.db           ← SQLite database (auto-created on first run)
│
├── db/
│   └── database.py        ← SQLite connection, schema, seed data
│
├── middleware/
│   └── auth.py            ← JWT decorators (require_auth, optional_auth)
│
├── routes/
│   ├── auth.py            ← /api/auth  — register, login, profile
│   ├── food.py            ← /api/food  — CRUD for food listings
│   ├── enquiry.py         ← /api/enquiry — food requests
│   ├── contact.py         ← /api/contact — contact messages
│   └── stats.py           ← /api/stats  — platform metrics
│
└── public/                ← Frontend static files served by Flask
    ├── index.html
    ├── about.html
    ├── availability.html
    ├── add-food.html
    ├── enquiry.html
    ├── contact.html
    ├── style.css
    ├── script.js           ← UI behaviour (navbar, animations, validation)
    └── api.js              ← HTTP client (replaces localStorage)
```

---

## 🚀 Quick Start

### 1. Prerequisites
- Python 3.9 or higher
- pip

### 2. Install dependencies

```bash
cd sweetfood-py
pip install -r requirements.txt
```

### 3. Configure environment

```bash
cp .env.example .env
# Edit .env — change JWT_SECRET to a random string in production
```

### 4. Copy frontend files into public/

Copy all your HTML, CSS, and JS files from the frontend folder into `public/`:

```
public/index.html
public/about.html
public/availability.html
public/add-food.html
public/enquiry.html
public/contact.html
public/style.css
public/script.js
public/api.js          ← already here
```

**Important:** add `<script src="api.js"></script>` to every HTML page,
**before** `<script src="script.js"></script>`.

### 5. Run the server

```bash
python server.py
```

Server starts at **http://localhost:3000**

- Frontend → http://localhost:3000
- API docs  → see below

---

## 🗄️ Database

SQLite file: `sweetfood.db` (created automatically on first run)

**Tables:**
| Table | Description |
|---|---|
| `users` | Registered donors and receivers |
| `food_listings` | All food donation listings |
| `enquiries` | Food requests from receivers |
| `contact_messages` | Contact form submissions |

**Demo data:** 8 Coimbatore-based food listings are seeded automatically when the database is empty.

---

## 🔌 API Reference

All endpoints return JSON. Errors follow `{ "error": "message" }`.

### Authentication

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/auth/register` | ✗ | Create account |
| POST | `/api/auth/login` | ✗ | Sign in → JWT |
| GET | `/api/auth/me` | ✅ | Get own profile |

**Register body:**
```json
{
  "name": "Meera Krishnan",
  "email": "meera@example.com",
  "password": "secret123",
  "phone": "9876543210",
  "role": "donor",
  "location": "Coimbatore"
}
```

**Login body:**
```json
{ "email": "meera@example.com", "password": "secret123" }
```

**Login response:**
```json
{
  "token": "eyJ...",
  "user": { "id": 1, "name": "Meera", "email": "...", "role": "donor" },
  "message": "Welcome back, Meera!"
}
```

---

### Food Listings

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/food` | ✗ | List/search/filter listings |
| POST | `/api/food` | Optional | Add new listing |
| GET | `/api/food/:id` | ✗ | Single listing |
| PATCH | `/api/food/:id` | Optional | Update status |
| DELETE | `/api/food/:id` | ✅ | Delete (owner/admin) |

**GET /api/food query params:**
| Param | Values | Default |
|---|---|---|
| `search` | any text | — |
| `type` | `cooked` `raw` `bakery` `fruits` `snacks` `other` `all` | `all` |
| `sort` | `newest` `oldest` `serves-high` `serves-low` | `newest` |
| `status` | `available` `claimed` `expired` `all` | `available` |

**POST /api/food body:**
```json
{
  "donor_name": "Meera Krishnan",
  "contact": "9876543210",
  "location": "RS Puram, Coimbatore",
  "food_name": "Chicken Biryani",
  "food_type": "cooked",
  "quantity": "15 kg",
  "serves": 80,
  "pickup_time": "Today 7:00 PM",
  "notes": "Still warm. 3 containers."
}
```

**Response:**
```json
{
  "listing": { "id": 9, "food_name": "Chicken Biryani", ... },
  "ref": "FOOD-00009",
  "message": "Food listing added successfully!"
}
```

---

### Enquiries

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/enquiry` | Optional | Submit food request |
| GET | `/api/enquiry` | ✗ | List all enquiries |
| GET | `/api/enquiry/:id` | ✗ | Single enquiry |

**POST /api/enquiry body:**
```json
{
  "name": "Hope Orphanage",
  "contact": "9876500000",
  "organisation": "Hope Orphanage",
  "org_type": "orphanage",
  "location": "Gandhipuram, Coimbatore",
  "people": 45,
  "urgency": "today",
  "diet": "veg",
  "message": "We need lunch for 45 children today.",
  "food_listing_id": 1
}
```

---

### Contact

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/contact` | ✗ | Send message |
| GET | `/api/contact` | ✗ | List messages |

---

### Stats

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/stats` | Platform-wide metrics |

**Response:**
```json
{
  "meals_shared": 8750,
  "available_now": 6,
  "total_listings": 14,
  "enquiries_received": 3,
  "cities_active": 1
}
```

---

### Health

```
GET /api/health
→ { "status": "ok", "timestamp": "...", "version": "2.0.0" }
```

---

## 🔒 Security

- Passwords hashed with **PBKDF2-SHA256** via Werkzeug (industry-standard)
- JWTs signed with **HS256**, expire in 7 days
- HTTP security headers: `X-Content-Type-Options`, `X-Frame-Options`
- SQL injection: **prevented** — all queries use parameterised `?` placeholders
- XSS: **prevented** on frontend via `escHtml()` before inserting any API data

---

## 🌐 Deployment (Production)

### Recommended: Gunicorn + Nginx

```bash
# Install gunicorn
pip install gunicorn

# Run (4 workers)
gunicorn -w 4 -b 0.0.0.0:3000 server:app

# Point Nginx to localhost:3000
# Set JWT_SECRET env var to a secure random string
# Use HTTPS (Let's Encrypt / Certbot)
```

### Free hosting options
| Service | Notes |
|---|---|
| **Render.com** | Free tier, Python support, auto-deploy from GitHub |
| **Railway.app** | Simple, fast deploys, $5/mo after free tier |
| **PythonAnywhere** | Good for Flask, free tier available |

---

## 📱 Frontend Integration

Each HTML page needs **both** script tags in the `<body>`, in this order:

```html
<script src="api.js"></script>    <!-- HTTP client -->
<script src="script.js"></script> <!-- UI + calls initXxxPage() -->
```

`api.js` exposes the global `API` object:
```js
// Examples
await API.food.list({ type: 'cooked', sort: 'newest' });
await API.food.add({ donor_name: 'Meera', ... });
await API.enquiry.submit({ name: 'Orphanage', ... });
await API.auth.login({ email: '...', password: '...' });
```

---

## 🧪 Test the API manually

```bash
# Health check
curl http://localhost:3000/api/health

# List food listings
curl http://localhost:3000/api/food

# Add a listing
curl -X POST http://localhost:3000/api/food \
  -H "Content-Type: application/json" \
  -d '{"donor_name":"Test","contact":"9999999999","location":"Test City","food_name":"Rice","food_type":"cooked","quantity":"5kg","serves":30,"pickup_time":"5pm"}'

# Register
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Test User","email":"test@test.com","password":"test123","role":"donor"}'
```

---

*Built with Flask · PyJWT · SQLite · Werkzeug*
