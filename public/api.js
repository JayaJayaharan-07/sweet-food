/* ═══════════════════════════════════════════════════════════════
   Sweet Food — api.js
   Frontend HTTP client — all API calls go through this module.
   No more localStorage. Every form/page hits a real endpoint.

   API base:  /api   (same origin as Flask server)
   Auth:      JWT stored in sessionStorage under 'sf_token'
   ═══════════════════════════════════════════════════════════════ */

const API = (() => {

  const BASE = '/api';

  /* ── Token helpers ──────────────────────────────────────── */
  const Auth = {
    getToken  : ()      => sessionStorage.getItem('sf_token'),
    setToken  : (t)     => sessionStorage.setItem('sf_token', t),
    removeToken: ()     => sessionStorage.removeItem('sf_token'),
    getUser   : ()      => {
      try { return JSON.parse(sessionStorage.getItem('sf_user') || 'null'); }
      catch { return null; }
    },
    setUser   : (u)     => sessionStorage.setItem('sf_user', JSON.stringify(u)),
    removeUser: ()      => sessionStorage.removeItem('sf_user'),
    isLoggedIn: ()      => !!sessionStorage.getItem('sf_token'),
    logout    : ()      => { Auth.removeToken(); Auth.removeUser(); },
  };

  /* ── Core fetch wrapper ─────────────────────────────────── */
  async function request(method, path, body = null, auth = false) {
    const headers = { 'Content-Type': 'application/json' };

    if (auth || Auth.isLoggedIn()) {
      const token = Auth.getToken();
      if (token) headers['Authorization'] = `Bearer ${token}`;
    }

    const opts = { method, headers };
    if (body && method !== 'GET') opts.body = JSON.stringify(body);

    try {
      const res  = await fetch(`${BASE}${path}`, opts);
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        // Surface the server's error message to callers
        throw new APIError(data.error || `HTTP ${res.status}`, res.status);
      }
      return data;
    } catch (err) {
      if (err instanceof APIError) throw err;
      throw new APIError('Network error — is the server running?', 0);
    }
  }

  /* Custom error class so callers can check err.status */
  class APIError extends Error {
    constructor(message, status) {
      super(message);
      this.name   = 'APIError';
      this.status = status;
    }
  }

  /* Shorthand wrappers */
  const get    = (path)        => request('GET',    path);
  const post   = (path, body)  => request('POST',   path, body);
  const patch  = (path, body)  => request('PATCH',  path, body);
  const del    = (path)        => request('DELETE', path, null, true);

  /* ── Auth endpoints ─────────────────────────────────────── */
  const auth = {
    register: async (payload) => {
      const data = await post('/auth/register', payload);
      if (data.token) { Auth.setToken(data.token); Auth.setUser(data.user); }
      return data;
    },
    login: async (payload) => {
      const data = await post('/auth/login', payload);
      if (data.token) { Auth.setToken(data.token); Auth.setUser(data.user); }
      return data;
    },
    me    : () => request('GET', '/auth/me', null, true),
    logout: () => Auth.logout(),
  };

  /* ── Food listing endpoints ─────────────────────────────── */
  const food = {
    /**
     * GET /api/food
     * @param {Object} filters - { search, type, sort, status }
     */
    list: (filters = {}) => {
      const qs = new URLSearchParams(
        Object.fromEntries(Object.entries(filters).filter(([, v]) => v))
      ).toString();
      return get(`/food${qs ? '?' + qs : ''}`);
    },

    /** GET /api/food/:id */
    get: (id) => get(`/food/${id}`),

    /** POST /api/food — add new listing */
    add: (payload) => post('/food', payload),

    /** PATCH /api/food/:id — update status */
    updateStatus: (id, status) => patch(`/food/${id}`, { status }),

    /** DELETE /api/food/:id — delete listing */
    delete: (id) => del(`/food/${id}`),
  };

  /* ── Enquiry endpoints ──────────────────────────────────── */
  const enquiry = {
    /** POST /api/enquiry */
    submit: (payload) => post('/enquiry', payload),

    /** GET /api/enquiry */
    list: () => get('/enquiry'),

    /** GET /api/enquiry/:id */
    get: (id) => get(`/enquiry/${id}`),
  };

  /* ── Contact endpoints ──────────────────────────────────── */
  const contact = {
    /** POST /api/contact */
    send: (payload) => post('/contact', payload),
  };

  /* ── Stats endpoint ─────────────────────────────────────── */
  const stats = {
    /** GET /api/stats */
    get: () => get('/stats'),
  };

  /* ── Health check ───────────────────────────────────────── */
  const health = () => get('/health');

  /* ── Public interface ───────────────────────────────────── */
  return { Auth, APIError, auth, food, enquiry, contact, stats, health };

})();


/* ═══════════════════════════════════════════════════════════════
   Page-level wiring — called by script.js per page
   Each function replaces the localStorage version
═══════════════════════════════════════════════════════════════ */

/* ── Availability page: load listings from API ──────────────── */
async function initAvailabilityPage() {
  const grid       = document.getElementById('foodGrid');
  const countBadge = document.getElementById('liveCount');
  const resultInfo = document.getElementById('resultCount');
  const searchIn   = document.getElementById('searchInput');
  const sortSel    = document.getElementById('sortSelect');
  const clearBtn   = document.getElementById('searchClear');
  const tabs       = document.querySelectorAll('.ft-tab');

  let currentType   = 'all';
  let currentSearch = '';
  let currentSort   = 'newest';

  /* ── Render a single food card ── */
  function renderCard(item) {
    const typeIcon  = { cooked:'utensils', raw:'carrot', bakery:'bread-slice', fruits:'apple-whole', snacks:'cookie-bite', other:'box-open' };
    const typeLabel = { cooked:'Cooked Meal', raw:'Raw / Veg', bakery:'Bakery', fruits:'Fruits', snacks:'Snacks', other:'Other' };
    const icon      = typeIcon[item.food_type] || 'bowl-food';
    const label     = typeLabel[item.food_type] || item.food_type;
    const ago       = timeAgo(item.created_at);

    return `
      <div class="food-card" data-id="${item.id}" data-scroll-reveal>
        <div class="fc-header">
          <div class="fc-type-badge">
            <i class="fa-solid fa-${icon}"></i>${label}
          </div>
          <span class="fc-status fc-status-${item.status}">${item.status}</span>
        </div>
        <h3 class="fc-name">${escHtml(item.food_name)}</h3>
        <div class="fc-meta">
          <span><i class="fa-solid fa-weight-scale"></i>${escHtml(item.quantity)}</span>
          <span><i class="fa-solid fa-people-group"></i>Serves ~${item.serves}</span>
        </div>
        <div class="fc-meta">
          <span><i class="fa-solid fa-location-dot"></i>${escHtml(item.location)}</span>
          <span><i class="fa-solid fa-route"></i>${escHtml(item.distance || 'Near You')}</span>
        </div>
        <div class="fc-meta">
          <span><i class="fa-solid fa-clock"></i>${escHtml(item.pickup_time)}</span>
          <span><i class="fa-solid fa-calendar-days"></i>${ago}</span>
        </div>
        ${item.notes ? `<p class="fc-notes">${escHtml(item.notes)}</p>` : ''}
        <div class="fc-actions">
          <button class="btn-request ${item.status !== 'available' ? 'btn-disabled' : ''}"
                  data-id="${item.id}" data-name="${escHtml(item.food_name)}"
                  ${item.status !== 'available' ? 'disabled' : ''}>
            ${item.status === 'available' ? '<i class="fa-solid fa-hand-holding-heart"></i> Request Food' : '<i class="fa-solid fa-check"></i> Claimed'}
          </button>
        </div>
      </div>`;
  }

  /* ── Load & render ── */
  async function load() {
    grid.innerHTML = `<div class="loading-state"><div class="loading-spinner"></div><span>Loading listings…</span></div>`;

    try {
      const { listings, count, total_available } = await API.food.list({
        search: currentSearch,
        type:   currentType,
        sort:   currentSort,
        status: 'all',
      });

      // Live count badge
      if (countBadge) countBadge.textContent = `${total_available} listings live`;
      if (resultInfo) resultInfo.textContent  = `${count} listing${count !== 1 ? 's' : ''} found`;

      if (!listings.length) {
        grid.innerHTML = `
          <div class="empty-state">
            <div class="empty-icon"><i class="fa-solid fa-bowl-food"></i></div>
            <h3>No listings found</h3>
            <p>Try a different search or filter, or <a href="add-food.html">add a new listing</a>.</p>
          </div>`;
        return;
      }

      grid.innerHTML = listings.map(renderCard).join('');

      // Scroll reveal re-init for new cards
      grid.querySelectorAll('[data-scroll-reveal]').forEach(el => {
        const rect = el.getBoundingClientRect();
        if (rect.top < window.innerHeight) {
          el.classList.add('revealed');
        } else {
          scrollRevealObserver && scrollRevealObserver.observe(el);
        }
      });

      // Request buttons
      grid.querySelectorAll('.btn-request:not([disabled])').forEach(btn => {
        btn.addEventListener('click', () => {
          const id   = btn.dataset.id;
          const name = btn.dataset.name;
          window.location.href = `enquiry.html?food_id=${id}&food_name=${encodeURIComponent(name)}`;
        });
      });

    } catch (err) {
      grid.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon"><i class="fa-solid fa-triangle-exclamation"></i></div>
          <h3>Could not load listings</h3>
          <p>${escHtml(err.message)}</p>
        </div>`;
    }
  }

  /* ── Search & filter wiring ── */
  searchIn?.addEventListener('input', () => {
    currentSearch = searchIn.value.trim();
    clearBtn?.classList.toggle('visible', !!currentSearch);
    debounce(load, 350)();
  });

  clearBtn?.addEventListener('click', () => {
    searchIn.value = '';
    currentSearch  = '';
    clearBtn.classList.remove('visible');
    load();
  });

  sortSel?.addEventListener('change', () => {
    currentSort = sortSel.value;
    load();
  });

  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      tabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      currentType = tab.dataset.type || 'all';
      load();
    });
  });

  load();
}


/* ── Add Food page: POST to API ──────────────────────────────── */
function initAddFoodPage() {
  const form    = document.getElementById('addFoodForm');
  const success = document.getElementById('addFoodSuccess');
  const refEl   = document.getElementById('addFoodRef');
  const another = document.getElementById('addAnother');

  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!validateAddFoodForm()) return;

    const btn = form.querySelector('#addFoodSubmit');
    setLoading(btn, true, 'Submitting…');

    try {
      const payload = {
        donor_name : document.getElementById('af-name')?.value.trim(),
        contact    : document.getElementById('af-contact')?.value.trim(),
        location   : document.getElementById('af-location')?.value.trim(),
        food_name  : document.getElementById('af-foodname')?.value.trim(),
        food_type  : document.getElementById('af-type')?.value,
        quantity   : document.getElementById('af-quantity')?.value.trim(),
        serves     : document.getElementById('af-serves')?.value,
        pickup_time: document.getElementById('af-pickup')?.value.trim(),
        notes      : document.getElementById('af-notes')?.value.trim(),
      };

      const data = await API.food.add(payload);

      // Show success
      form.style.display = 'none';
      if (refEl)   refEl.textContent = data.ref || '';
      if (success) success.classList.remove('hidden');

      showToast('Food listing submitted successfully! 🎉', 'success');

    } catch (err) {
      showToast(err.message || 'Submission failed. Please try again.', 'error');
    } finally {
      setLoading(btn, false, 'Submit Food Listing');
    }
  });

  another?.addEventListener('click', () => {
    form.reset();
    form.style.display = '';
    success?.classList.add('hidden');
  });
}


/* ── Enquiry page: POST to API ───────────────────────────────── */
function initEnquiryPage() {
  const form    = document.getElementById('enquiryForm');
  const success = document.getElementById('enquirySuccess');
  const refEl   = document.getElementById('enquiryRef');
  const another = document.getElementById('sendAnother');

  // URL prefill
  const params       = new URLSearchParams(window.location.search);
  const prefoodId    = params.get('food_id');
  const prefoodName  = params.get('food_name');
  const notice       = document.getElementById('prefillNotice');
  const noticeName   = document.getElementById('prefillFoodName');

  if (prefoodId && prefoodName && notice && noticeName) {
    noticeName.textContent = decodeURIComponent(prefoodName);
    notice.classList.remove('hidden');
    const msgEl = document.getElementById('eq-message');
    if (msgEl && !msgEl.value) {
      msgEl.value = `I would like to request: ${decodeURIComponent(prefoodName)}`;
    }
    const refEl2 = document.getElementById('eq-foodref');
    if (refEl2) refEl2.value = decodeURIComponent(prefoodName);
  }

  document.getElementById('prefillClear')?.addEventListener('click', () => {
    notice?.classList.add('hidden');
    window.history.replaceState({}, '', 'enquiry.html');
  });

  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!validateEnquiryForm()) return;

    const btn = form.querySelector('#enquirySubmit');
    setLoading(btn, true, 'Submitting…');

    try {
      const payload = {
        name         : document.getElementById('eq-name')?.value.trim(),
        contact      : document.getElementById('eq-contact')?.value.trim(),
        organisation : document.getElementById('eq-name')?.value.trim(), // org = same as name field here
        org_type     : document.getElementById('eq-type')?.value || '',
        location     : document.getElementById('eq-location')?.value.trim(),
        people       : document.getElementById('eq-people')?.value,
        food_ref     : document.getElementById('eq-foodref')?.value.trim() || '',
        urgency      : document.getElementById('eq-urgency')?.value || 'today',
        diet         : document.getElementById('eq-diet')?.value || 'any',
        message      : document.getElementById('eq-message')?.value.trim(),
        food_listing_id: prefoodId ? parseInt(prefoodId) : null,
      };

      const data = await API.enquiry.submit(payload);

      form.style.display = 'none';
      if (refEl)   refEl.textContent = data.ref || '';
      if (success) success.classList.remove('hidden');

      showToast('Request submitted! We\'ll contact you soon. 🌾', 'success');

    } catch (err) {
      showToast(err.message || 'Submission failed. Please try again.', 'error');
    } finally {
      setLoading(btn, false, 'Submit Request');
    }
  });

  another?.addEventListener('click', () => {
    form.reset();
    form.style.display = '';
    success?.classList.add('hidden');
    window.history.replaceState({}, '', 'enquiry.html');
  });
}


/* ── Contact page: POST to API ───────────────────────────────── */
function initContactPage() {
  const form = document.getElementById('contactForm');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!validateContactForm()) return;

    const btn = form.querySelector('.btn-submit');
    setLoading(btn, true, 'Sending…');

    try {
      const data = await API.contact.send({
        name   : document.getElementById('cname')?.value.trim(),
        email  : document.getElementById('cemail')?.value.trim(),
        subject: document.getElementById('csubject')?.value.trim() || '',
        message: document.getElementById('cmessage')?.value.trim(),
      });

      showToast(data.message || 'Message sent!', 'success');
      form.reset();

      const successEl = document.getElementById('contactSuccess');
      if (successEl) { successEl.classList.remove('hidden'); }

    } catch (err) {
      showToast(err.message || 'Failed to send message.', 'error');
    } finally {
      setLoading(btn, false, 'Send Message');
    }
  });
}


/* ── Load live stats on home / about pages ───────────────────── */
async function loadStats() {
  try {
    const s = await API.stats.get();
    // Update any counter elements that use data-target
    const map = {
      'meals-served'   : s.meals_shared,
      'partners-count' : 340,   // static for now
      'cities-count'   : s.cities_active,
      'enquiries-count': s.enquiries_received,
    };
    Object.entries(map).forEach(([id, val]) => {
      const el = document.getElementById(id);
      if (el) el.dataset.target = val;
    });
  } catch {
    /* Stats are non-critical; silently ignore */
  }
}


/* ── Utility: button loading state ──────────────────────────── */
function setLoading(btn, loading, label) {
  if (!btn) return;
  btn.disabled = loading;
  btn.innerHTML = loading
    ? '<i class="fa-solid fa-spinner fa-spin"></i> ' + label
    : '<span>' + label + '</span><i class="fa-solid fa-paper-plane"></i>';
}

/* ── Utility: debounce ────────────────────────────────────────── */
const _debTimers = {};
function debounce(fn, ms) {
  return function(...args) {
    clearTimeout(_debTimers[fn]);
    _debTimers[fn] = setTimeout(() => fn.apply(this, args), ms);
  };
}

/* ── Utility: escape HTML ────────────────────────────────────── */
function escHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/* ── Utility: relative time ─────────────────────────────────── */
function timeAgo(dateStr) {
  const diff = (Date.now() - new Date(dateStr + 'Z').getTime()) / 1000;
  if (diff < 60)   return 'Just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400)return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

/* Global scroll reveal observer reference (set by script.js) */
let scrollRevealObserver = null;