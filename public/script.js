/* ═══════════════════════════════════════════════════════════
   Sweet Food — script.js  (Shared across all pages)
   Architecture: Data Layer → Shared Behaviors → Page Router
   ═══════════════════════════════════════════════════════════ */

'use strict';

/* ══════════════════════════════════════════════════════════
   ① DATA LAYER  — localStorage CRUD
══════════════════════════════════════════════════════════ */
const DB = {
  FOOD_KEY:    'sf_food_listings',
  ENQUIRY_KEY: 'sf_enquiries',
  CONTACT_KEY: 'sf_contacts',

  /* Food Listings */
  getFoodListings() {
    return JSON.parse(localStorage.getItem(this.FOOD_KEY) || '[]');
  },
  saveFoodListings(data) {
    localStorage.setItem(this.FOOD_KEY, JSON.stringify(data));
  },
  addFoodListing(item) {
    const list = this.getFoodListings();
    list.unshift(item);   // newest first
    this.saveFoodListings(list);
    return item;
  },
  updateFoodStatus(id, status) {
    const list = this.getFoodListings();
    const idx  = list.findIndex(i => i.id === id);
    if (idx !== -1) { list[idx].status = status; this.saveFoodListings(list); }
  },

  /* Enquiries */
  getEnquiries() {
    return JSON.parse(localStorage.getItem(this.ENQUIRY_KEY) || '[]');
  },
  addEnquiry(item) {
    const list = this.getEnquiries();
    list.unshift(item);
    localStorage.setItem(this.ENQUIRY_KEY, JSON.stringify(list));
    return item;
  },

  /* Contact Messages */
  addContact(item) {
    const list = JSON.parse(localStorage.getItem(this.CONTACT_KEY) || '[]');
    list.unshift(item);
    localStorage.setItem(this.CONTACT_KEY, JSON.stringify(list));
    return item;
  }
};

/* ══════════════════════════════════════════════════════════
   ② SEED DATA  — pre-populate with realistic Tamil Nadu data
══════════════════════════════════════════════════════════ */
const SEED_LISTINGS = [
  { id:'sf_seed_001', donorName:'Meera Krishnan',       contact:'9876543210', location:'RS Puram, Coimbatore',        foodName:'Chicken Biryani',         foodType:'cooked',  quantity:'15 kg',      serves:80,  pickupTime:'Today 7:00 PM',      notes:'Freshly cooked for wedding. 3 large containers. Plate kept warm.', distance:'1.2 km', postedAt: Date.now()-7200000,  status:'available' },
  { id:'sf_seed_002', donorName:'Rajesh Bakery',         contact:'9876543211', location:'Gandhipuram, Coimbatore',     foodName:'Assorted Bread & Buns',   foodType:'bakery',  quantity:'60 pieces',  serves:30,  pickupTime:'Today 9:00 PM',      notes:'Fresh baked today. Mixed varieties. Best before midnight.',        distance:'2.4 km', postedAt: Date.now()-3600000,  status:'available' },
  { id:'sf_seed_003', donorName:'Saraswathi Iyer',       contact:'9876543212', location:'Peelamedu, Coimbatore',       foodName:'Idli, Sambar & Chutney',  foodType:'cooked',  quantity:'200 pieces', serves:100, pickupTime:'Tomorrow 8:00 AM',   notes:'Pure vegetarian. Made for temple event. Sambar in separate containers.', distance:'3.8 km', postedAt: Date.now()-1800000,  status:'available' },
  { id:'sf_seed_004', donorName:'Fresh Market Stall',    contact:'9876543213', location:'Town Hall Market, Coimbatore',foodName:'Fresh Vegetables Mix',    foodType:'raw',     quantity:'12 kg',      serves:60,  pickupTime:'Today 6:00 PM',      notes:'Tomatoes, beans, carrot, leafy greens. Please bring bags.',       distance:'4.1 km', postedAt: Date.now()-900000,   status:'available' },
  { id:'sf_seed_005', donorName:'Lakshmi Sweets',        contact:'9876543214', location:'Saibaba Colony, Coimbatore', foodName:'Festival Sweets Assortment',foodType:'snacks', quantity:'25 boxes',   serves:100, pickupTime:'Today 8:00 PM',      notes:'Ladoo, halwa, mysore pak. All vegetarian. Gift boxes available.', distance:'2.9 km', postedAt: Date.now()-5400000,  status:'available' },
  { id:'sf_seed_006', donorName:'Kavitha Priya',         contact:'9876543215', location:'Singanallur, Coimbatore',     foodName:'Mixed Fruit Basket',      foodType:'fruits',  quantity:'8 kg',       serves:40,  pickupTime:'Tomorrow 10:00 AM',  notes:'Apples, bananas, oranges, grapes. All fresh. Purchased yesterday.',distance:'5.5 km', postedAt: Date.now()-10800000, status:'available' },
  { id:'sf_seed_007', donorName:'Hotel Ashoka Kitchen',  contact:'9876543216', location:'Race Course, Coimbatore',     foodName:'Rice, Dal & Vegetable Curry',foodType:'cooked',quantity:'20 kg',     serves:120, pickupTime:'Today 5:30 PM',      notes:'Prepared for corporate lunch. Vegetarian. Organized in containers.',distance:'3.2 km', postedAt: Date.now()-14400000, status:'available' },
  { id:'sf_seed_008', donorName:'Anbu Illam Bakery',     contact:'9876543217', location:'Hopes College, Coimbatore',   foodName:'Pastries & Cream Cakes',  foodType:'bakery',  quantity:'32 pieces',  serves:32,  pickupTime:'Today 7:30 PM',      notes:'Cream-filled pastries. Must be consumed within 3 hrs of pickup.', distance:'6.1 km', postedAt: Date.now()-21600000, status:'available' }
];

function seedIfEmpty() {
  if (DB.getFoodListings().length === 0) {
    DB.saveFoodListings(SEED_LISTINGS);
  }
}

/* ══════════════════════════════════════════════════════════
   ③ UTILITY FUNCTIONS
══════════════════════════════════════════════════════════ */

/** Human-readable "X mins/hrs/days ago" */
function timeAgo(ts) {
  const diff = Date.now() - ts;
  const m = Math.floor(diff / 60000);
  if (m < 1)  return 'Just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

/** Generate a short reference ID  */
function genRef(prefix = 'SF') {
  return `${prefix}-${Date.now().toString(36).toUpperCase().slice(-5)}-${Math.random().toString(36).substr(2,3).toUpperCase()}`;
}

/** Get first letter(s) for avatar */
function initials(name) {
  return name.split(' ').slice(0,2).map(w => w[0]).join('').toUpperCase();
}

/** Food type → display label */
const TYPE_LABELS = { cooked:'Cooked Meal', raw:'Raw / Produce', bakery:'Bakery', fruits:'Fruits', snacks:'Snacks / Sweets', other:'Other' };

/** Food type → serves bar width (visual scale: 200 = full bar) */
function servesBarWidth(n) { return Math.min((n / 200) * 100, 100); }

/** Validate form field, show error, return bool */
function validateField(id, checks) {
  const el  = document.getElementById(id);
  const err = document.getElementById(id + '-err');
  if (!el) return true;
  const val = el.value.trim();
  for (const [test, msg] of checks) {
    if (!test(val, el)) {
      if (err) err.textContent = msg;
      el.closest('.input-wrap, .form-check')?.classList.add('input-error');
      return false;
    }
  }
  if (err) err.textContent = '';
  el.closest('.input-wrap, .form-check')?.classList.remove('input-error');
  return true;
}

/** Show a toast notification */
function showToast(msg, type = 'success', duration = 3500) {
  const t = document.createElement('div');
  t.className = `toast ${type}`;
  t.innerHTML = `<i class="fa-solid ${type === 'success' ? 'fa-circle-check' : 'fa-circle-exclamation'}"></i> ${msg}`;
  document.body.appendChild(t);
  setTimeout(() => { t.style.animation = 'toastOut .4s ease forwards'; setTimeout(() => t.remove(), 400); }, duration);
}

/* ══════════════════════════════════════════════════════════
   ④ SHARED BEHAVIORS  (all pages)
══════════════════════════════════════════════════════════ */

function initShared() {
  const page    = document.body.dataset.page || 'home';
  const navbar  = document.getElementById('navbar');
  const isHome  = page === 'home';

  /* ── Navbar scroll class ───────────────────────────────── */
  function updateNavScroll() {
    if (!navbar) return;
    navbar.classList.toggle('scrolled', window.scrollY > 40 || !isHome);
  }
  window.addEventListener('scroll', updateNavScroll, { passive: true });
  updateNavScroll();

  /* ── Active nav link from data-nav ─────────────────────── */
  document.querySelectorAll('[data-nav]').forEach(el => {
    if (el.dataset.nav === page) el.classList.add('active');
  });

  /* ── Bottom nav active link ─────────────────────────────── */
  document.querySelectorAll('.bn-item[data-nav]').forEach(el => {
    if (el.dataset.nav === page) el.classList.add('active');
  });

  /* ── Hamburger / mobile drawer ──────────────────────────── */
  const hamburger     = document.getElementById('hamburger');
  const mobileDrawer  = document.getElementById('mobileDrawer');
  const drawerClose   = document.getElementById('drawerClose');
  const drawerOverlay = document.getElementById('drawerOverlay');

  function openDrawer() {
    mobileDrawer?.classList.add('open');
    drawerOverlay?.classList.add('active');
    document.body.style.overflow = 'hidden';
  }
  function closeDrawer() {
    mobileDrawer?.classList.remove('open');
    drawerOverlay?.classList.remove('active');
    document.body.style.overflow = '';
  }

  hamburger?.addEventListener('click', openDrawer);
  drawerClose?.addEventListener('click', closeDrawer);
  drawerOverlay?.addEventListener('click', closeDrawer);
  document.querySelectorAll('.drawer-link').forEach(l => l.addEventListener('click', closeDrawer));

  /* ── Smooth scroll (same-page # links) ─────────────────── */
  document.querySelectorAll('a[href^="#"]').forEach(a => {
    a.addEventListener('click', e => {
      const target = document.querySelector(a.getAttribute('href'));
      if (!target) return;
      e.preventDefault();
      const top = target.getBoundingClientRect().top + window.scrollY - 72;
      window.scrollTo({ top, behavior: 'smooth' });
    });
  });

  /* ── Scroll reveal (IntersectionObserver) ───────────────── */
  const reveals = document.querySelectorAll('[data-scroll-reveal]');
  if (reveals.length) {
    const obs = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const siblings = [...(entry.target.parentElement?.querySelectorAll('[data-scroll-reveal]') || [])];
          const i = siblings.indexOf(entry.target);
          entry.target.style.transitionDelay = `${i * 0.1}s`;
          entry.target.classList.add('revealed');
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.05, rootMargin: '0px 0px -30px 0px' });

    reveals.forEach(el => {
      // Elements already visible on load (page-hero, top sections) reveal immediately
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight && rect.bottom > 0) {
        setTimeout(() => { el.style.transitionDelay = '0.05s'; el.classList.add('revealed'); }, 60);
      } else {
        obs.observe(el);
      }
    });
  }

  /* ── Animated counters ─────────────────────────────────── */
  function animateCounter(el, target, suffix = '') {
    const step = Math.max(1, Math.ceil(target / 60));
    let count = 0;
    const tick = () => {
      count = Math.min(count + step, target);
      el.textContent = count.toLocaleString() + suffix;
      if (count < target) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
  const counterObs = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const el     = entry.target;
        const target = parseInt(el.dataset.target || '0');
        const suffix = el.dataset.suffix || '';
        animateCounter(el, target, suffix);
        counterObs.unobserve(el);
      }
    });
  }, { threshold: 0.4 });
  document.querySelectorAll('.counter[data-target]').forEach(el => counterObs.observe(el));

  /* ── Label focus color (form pages) ─────────────────────── */
  document.querySelectorAll('.input-wrap input, .input-wrap select, .input-wrap textarea').forEach(el => {
    el.addEventListener('focus', () => el.closest('.form-group')?.querySelector('label')?.style.setProperty('color','var(--amber)'));
    el.addEventListener('blur',  () => el.closest('.form-group')?.querySelector('label')?.style.removeProperty('color'));
  });
}

/* ══════════════════════════════════════════════════════════
   ⑤ PAGE: HOME
══════════════════════════════════════════════════════════ */
function initHome() {
  /* Hero mouse parallax */
  const heroScene = document.querySelector('.hero-scene');
  const hero      = document.getElementById('hero');
  if (hero && heroScene) {
    hero.addEventListener('mousemove', e => {
      if (window.innerWidth < 768) return;
      const dx = (e.clientX / window.innerWidth  - 0.5) * 16;
      const dy = (e.clientY / window.innerHeight - 0.5) * 10;
      heroScene.style.transform = `translateY(0) rotateX(${-dy + 4}deg) rotateY(${dx - 4}deg)`;
    });
    hero.addEventListener('mouseleave', () => { heroScene.style.transform = ''; });
  }

  /* Gallery tilt */
  document.querySelectorAll('.gallery-card').forEach(card => {
    card.addEventListener('mousemove', e => {
      const r  = card.getBoundingClientRect();
      const dx = (e.clientX - r.left - r.width  / 2) / (r.width  / 2);
      const dy = (e.clientY - r.top  - r.height / 2) / (r.height / 2);
      card.style.transform = `perspective(700px) rotateY(${dx * 5}deg) rotateX(${-dy * 5}deg) scale(1.02) translateY(-8px)`;
    });
    card.addEventListener('mouseleave', () => { card.style.transform = ''; });
  });

  /* Parallax on gallery images */
  const gcImages = document.querySelectorAll('.gallery-card .gc-image');
  function galParallax() {
    gcImages.forEach(img => {
      const r = img.closest('.gallery-card').getBoundingClientRect();
      if (r.bottom < 0 || r.top > window.innerHeight) return;
      img.style.transform = `scale(1.06) translateY(${(r.top / window.innerHeight) * 15}px)`;
    });
  }
  window.addEventListener('scroll', galParallax, { passive: true });

  /* Donate Now button → scroll to #quick-action */
  document.querySelector('.nav-cta')?.addEventListener('click', e => {
    e.preventDefault();
    const t = document.getElementById('quick-action') || document.getElementById('availability');
    if (t) window.scrollTo({ top: t.getBoundingClientRect().top + window.scrollY - 72, behavior: 'smooth' });
  });

  /* Home stat card tilt */
  document.querySelectorAll('.stat-card, .am-stat-block').forEach(card => {
    card.addEventListener('mousemove', e => {
      const r  = card.getBoundingClientRect();
      const dx = (e.clientX - r.left - r.width  / 2) / (r.width  / 2);
      const dy = (e.clientY - r.top  - r.height / 2) / (r.height / 2);
      card.style.transform = `perspective(400px) rotateY(${dx * 8}deg) rotateX(${-dy * 8}deg) translateY(-6px)`;
    });
    card.addEventListener('mouseleave', () => { card.style.transform = ''; });
  });
}

/* ══════════════════════════════════════════════════════════
   ⑥ PAGE: ABOUT
══════════════════════════════════════════════════════════ */
function initAbout() {
  /* Animate timeline items on scroll */
  const tlItems = document.querySelectorAll('.tl-item, .ah-step');
  const tlObs = new IntersectionObserver(entries => {
    entries.forEach((e, i) => {
      if (e.isIntersecting) {
        setTimeout(() => e.target.classList.add('tl-visible'), i * 120);
        tlObs.unobserve(e.target);
      }
    });
  }, { threshold: 0.2 });
  tlItems.forEach(el => tlObs.observe(el));

  /* Value card tilt */
  document.querySelectorAll('.av-card, .serve-card').forEach(card => {
    card.addEventListener('mousemove', e => {
      const r  = card.getBoundingClientRect();
      const dx = (e.clientX - r.left - r.width  / 2) / (r.width  / 2);
      const dy = (e.clientY - r.top  - r.height / 2) / (r.height / 2);
      card.style.transform = `perspective(600px) rotateY(${dx * 5}deg) rotateX(${-dy * 5}deg) translateY(-8px)`;
    });
    card.addEventListener('mouseleave', () => { card.style.transform = ''; });
  });
}

/* ══════════════════════════════════════════════════════════
   ⑦ PAGE: AVAILABILITY
   Reads from real API. All fields use snake_case from server.
══════════════════════════════════════════════════════════ */

/** Build a single food card HTML string — uses API snake_case fields */
function buildFoodCard(item) {
  const label = TYPE_LABELS[item.food_type] || item.food_type;
  const ago   = timeAgo(item.created_at);
  const barW  = servesBarWidth(item.serves);
  const init  = initials(item.donor_name);

  return `
  <div class="food-card" data-type="${item.food_type}" data-id="${item.id}" data-serves="${item.serves}">
    <div class="fc-header">
      <span class="fc-badge ${item.food_type}">${label}</span>
      <span class="fc-time"><i class="fa-regular fa-clock"></i> ${ago}</span>
    </div>
    <h3 class="fc-name">${item.food_name}</h3>
    <div class="fc-meta">
      <div class="fc-meta-item">
        <i class="fa-solid fa-box-open"></i>
        <span>${item.quantity}</span>
      </div>
      <div class="fc-meta-item">
        <i class="fa-solid fa-location-dot"></i>
        <span>${item.location} <span class="fc-dist">&bull; ${item.distance || 'Near You'}</span></span>
      </div>
      <div class="fc-meta-item">
        <i class="fa-regular fa-calendar-clock"></i>
        <span>Pickup: ${item.pickup_time}</span>
      </div>
      ${item.notes ? `<div class="fc-meta-item fc-notes-row"><i class="fa-solid fa-circle-info"></i><span class="fc-notes-text">${item.notes}</span></div>` : ''}
    </div>
    <div class="fc-serves-bar">
      <div class="fc-serves-label">
        <span>Serves approx.</span>
        <strong>${item.serves} people</strong>
      </div>
      <div class="fc-serves-track">
        <div class="fc-serves-fill" style="width:0%" data-width="${barW}%"></div>
      </div>
    </div>
    <div class="fc-footer">
      <div class="fc-donor">
        <div class="fc-avatar">${init}</div>
        <span>${item.donor_name}</span>
      </div>
      <button class="fc-btn" onclick="requestFood(${item.id},'${escapeAttr(item.food_name)}')">
        Request <i class="fa-solid fa-arrow-right"></i>
      </button>
    </div>
  </div>`;
}

/** Escape string for use in HTML attributes */
function escapeAttr(str) {
  return String(str).replace(/'/g, '&#39;').replace(/"/g, '&quot;');
}

/** Animate the serves progress bars into view */
function animateBars() {
  document.querySelectorAll('.fc-serves-fill').forEach(bar => {
    setTimeout(() => { bar.style.width = bar.dataset.width; }, 100);
  });
}

/** Render food cards — items already filtered/sorted by API */
function renderFoodGrid(listings) {
  const grid  = document.getElementById('foodGrid');
  const empty = document.getElementById('emptyState');
  const count = document.getElementById('resultCount');
  if (!grid) return;

  if (!listings || listings.length === 0) {
    grid.innerHTML = '';
    empty?.classList.remove('hidden');
    if (count) count.textContent = '0 listings found';
  } else {
    empty?.classList.add('hidden');
    grid.innerHTML = listings.map((item, i) => {
      const card = buildFoodCard(item);
      return card.replace('food-card"', `food-card" style="animation-delay:${i * 0.07}s"`);
    }).join('');
    if (count) count.textContent = `${listings.length} listing${listings.length !== 1 ? 's' : ''} available`;
  }
  requestAnimationFrame(animateBars);
}

/** Debounce helper for search input */
function debounce(fn, delay) {
  let timer;
  return (...args) => { clearTimeout(timer); timer = setTimeout(() => fn(...args), delay); };
}

async function initAvailability() {
  const grid        = document.getElementById('foodGrid');
  const liveCount   = document.getElementById('liveCount');
  const resultCount = document.getElementById('resultCount');
  const searchInput = document.getElementById('searchInput');
  const searchClear = document.getElementById('searchClear');
  const sortSel     = document.getElementById('sortSelect');

  let activeFilter = 'all';
  let activeSort   = 'newest';
  let activeSearch = '';

  /* Show loading spinner */
  if (grid) grid.innerHTML = `
    <div class="loading-state" style="grid-column:1/-1">
      <div class="loading-spinner"></div>
      <span>Loading listings…</span>
    </div>`;

  /** Fetch from real API and re-render */
  async function loadListings() {
    try {
      const data = await API.food.list({
        type:   activeFilter,
        sort:   activeSort,
        search: activeSearch,
        status: 'available',
      });

      /* Update live badge */
      if (liveCount) liveCount.textContent = data.total_available ?? data.count;

      renderFoodGrid(data.listings || []);
    } catch (err) {
      if (grid) grid.innerHTML = `
        <div class="empty-state" style="grid-column:1/-1">
          <div class="empty-icon"><i class="fa-solid fa-triangle-exclamation"></i></div>
          <h3>Could not load listings</h3>
          <p>${err.message || 'Make sure the server is running.'}</p>
        </div>`;
    }
  }

  /* Initial load */
  await loadListings();

  /* Search */
  const debouncedLoad = debounce(loadListings, 350);
  searchInput?.addEventListener('input', () => {
    activeSearch = searchInput.value.trim();
    searchClear?.classList.toggle('visible', activeSearch.length > 0);
    debouncedLoad();
  });
  searchClear?.addEventListener('click', () => {
    searchInput.value = '';
    activeSearch = '';
    searchClear.classList.remove('visible');
    loadListings();
  });

  /* Filter tabs */
  document.querySelectorAll('.filter-btn, .ft-tab').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.filter-btn, .ft-tab').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      activeFilter = btn.dataset.type || btn.dataset.filter || 'all';
      loadListings();
    });
  });

  /* Sort */
  sortSel?.addEventListener('change', () => {
    activeSort = sortSel.value;
    loadListings();
  });

  /* 3D tilt on food cards (event delegation) */
  grid?.addEventListener('mousemove', e => {
    const card = e.target.closest('.food-card');
    if (!card) return;
    const r  = card.getBoundingClientRect();
    const dx = (e.clientX - r.left - r.width  / 2) / (r.width  / 2);
    const dy = (e.clientY - r.top  - r.height / 2) / (r.height / 2);
    card.style.transform = `perspective(700px) rotateY(${dx * 4}deg) rotateX(${-dy * 4}deg) translateY(-8px)`;
  });
  grid?.addEventListener('mouseleave', () => {
    document.querySelectorAll('.food-card').forEach(c => { c.style.transform = ''; });
  });
}

/** Called by "Request" button on food cards */
window.requestFood = function(id, name) {
  /* Update status to claimed via API, then navigate to enquiry page */
  API.food.updateStatus(id, 'claimed').catch(() => {});
  window.location.href = `enquiry.html?food_id=${id}&food_name=${encodeURIComponent(name)}`;
};

/* ══════════════════════════════════════════════════════════
   ⑧ PAGE: ADD FOOD
   IDs match add-food.html exactly. Uses real API (api.js).
══════════════════════════════════════════════════════════ */
function initAddFood() {
  const form       = document.getElementById('addFoodForm');
  const success    = document.getElementById('addFoodSuccess');
  const refEl      = document.getElementById('addFoodRef');
  const addAnother = document.getElementById('addAnother');

  if (!form) return;

  /* Field rules — IDs must match add-food.html exactly */
  const RULES = {
    'af-name':     [[v => v.length >= 2,     'Enter your full name (min 2 chars).']],
    'af-contact':  [[v => /^[+\d\s\-()]{7,15}$/.test(v), 'Enter a valid contact number.']],
    'af-location': [[v => v.length >= 3,     'Please enter your area / city.']],
    'af-foodname': [[v => v.length >= 2,     'Enter the food name.']],   /* ← af-foodname not af-food */
    'af-type':     [[v => v !== '',          'Please select a food type.']],
    'af-quantity': [[v => v.length >= 1,     'Enter the quantity (e.g. 5 kg, 20 pieces).']],
    'af-serves':   [[v => parseInt(v) >= 1,  'Enter the number of people this can serve.']],
    'af-pickup':   [[v => v.length >= 2,     'Enter the pickup time.']],
  };

  /* Live validation on blur */
  Object.keys(RULES).forEach(id => {
    document.getElementById(id)?.addEventListener('blur', () => validateField(id, RULES[id]));
  });

  const agreeBox = document.getElementById('af-agree');

  /* Submit */
  form.addEventListener('submit', async e => {
    e.preventDefault();

    let valid = Object.keys(RULES).map(id => validateField(id, RULES[id])).every(Boolean);

    if (!agreeBox?.checked) {
      const errEl = document.getElementById('af-agree-err');
      if (errEl) errEl.textContent = 'Please confirm that the food is safe for consumption.';
      valid = false;
    } else {
      const errEl = document.getElementById('af-agree-err');
      if (errEl) errEl.textContent = '';
    }

    if (!valid) {
      form.querySelector('.field-error:not(:empty)')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    /* Lock button */
    const btn = document.getElementById('addFoodSubmit');
    if (btn) { btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Submitting…'; btn.disabled = true; }

    /* Build payload matching API field names */
    const payload = {
      donor_name:  document.getElementById('af-name').value.trim(),
      contact:     document.getElementById('af-contact').value.trim(),
      location:    document.getElementById('af-location').value.trim(),
      food_name:   document.getElementById('af-foodname').value.trim(),
      food_type:   document.getElementById('af-type').value,
      quantity:    document.getElementById('af-quantity').value.trim(),
      serves:      parseInt(document.getElementById('af-serves').value),
      pickup_time: document.getElementById('af-pickup').value.trim(),
      notes:       document.getElementById('af-notes')?.value.trim() || '',
    };

    try {
      /* POST to real Flask API */
      const data = await API.food.add(payload);
      if (refEl) refEl.textContent = data.ref || 'FOOD-XXXXX';
      form.style.display = 'none';
      success?.classList.remove('hidden');
      success?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } catch (err) {
      showToast(err.message || 'Submission failed. Please try again.', 'error');
      if (btn) { btn.innerHTML = '<span>Submit Food Listing</span><i class="fa-solid fa-paper-plane"></i>'; btn.disabled = false; }
    }
  });

  /* Add another listing */
  addAnother?.addEventListener('click', () => {
    form.reset();
    form.style.display = '';
    success?.classList.add('hidden');
    const btn = document.getElementById('addFoodSubmit');
    if (btn) { btn.innerHTML = '<span>Submit Food Listing</span><i class="fa-solid fa-paper-plane"></i>'; btn.disabled = false; }
    form.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
}

/* ══════════════════════════════════════════════════════════
   ⑨ PAGE: ENQUIRY
   IDs match enquiry.html exactly. Uses real API (api.js).
══════════════════════════════════════════════════════════ */
function initEnquiry() {
  const form        = document.getElementById('enquiryForm');
  const success     = document.getElementById('enquirySuccess');
  const refEl       = document.getElementById('enquiryRef');
  const sendAnother = document.getElementById('sendAnother');
  const notice      = document.getElementById('prefillNotice');
  const noticeName  = document.getElementById('prefillFoodName');
  const noticeClear = document.getElementById('prefillClear');

  /* Pre-fill from URL params (coming from "Request Food" button) */
  const params  = new URLSearchParams(window.location.search);
  const preId   = params.get('food_id');
  const preName = params.get('food_name');

  if (preName) {
    notice?.classList.remove('hidden');
    if (noticeName) noticeName.textContent = decodeURIComponent(preName);
    const msgEl = document.getElementById('eq-message');
    if (msgEl) msgEl.value = `I am requesting the food listed: "${decodeURIComponent(preName)}". Please contact me to confirm the details.`;
    const foodRefEl = document.getElementById('eq-foodref');
    if (foodRefEl) foodRefEl.value = decodeURIComponent(preName);
  }

  noticeClear?.addEventListener('click', () => {
    notice?.classList.add('hidden');
    const msgEl = document.getElementById('eq-message');
    if (msgEl) msgEl.value = '';
    history.replaceState(null, '', 'enquiry.html');
  });

  if (!form) return;

  /* Field rules — IDs must match enquiry.html exactly */
  const RULES = {
    'eq-name':     [[v => v.length >= 2,     'Enter your organisation / person name.']],
    'eq-contact':  [[v => /^[+\d\s\-()]{7,15}$/.test(v), 'Enter a valid contact number.']],
    'eq-location': [[v => v.length >= 2,     'Enter your location / city.']],
    'eq-people':   [[v => parseInt(v) >= 1,  'Enter the number of people you need to feed.']],
    'eq-message':  [[v => v.length >= 15,    'Please write at least 15 characters describing your need.']],
  };

  Object.keys(RULES).forEach(id => {
    document.getElementById(id)?.addEventListener('blur', () => validateField(id, RULES[id]));
  });

  form.addEventListener('submit', async e => {
    e.preventDefault();
    const valid = Object.keys(RULES).map(id => validateField(id, RULES[id])).every(Boolean);
    if (!valid) {
      form.querySelector('.field-error:not(:empty)')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    const btn = document.getElementById('enquirySubmit');
    if (btn) { btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Sending…'; btn.disabled = true; }

    /* Build payload matching API field names */
    const payload = {
      name:            document.getElementById('eq-name').value.trim(),
      contact:         document.getElementById('eq-contact').value.trim(),
      organisation:    document.getElementById('eq-name').value.trim(),
      org_type:        document.getElementById('eq-type')?.value || '',
      location:        document.getElementById('eq-location').value.trim(),
      people:          parseInt(document.getElementById('eq-people').value),
      food_ref:        document.getElementById('eq-foodref')?.value.trim() || '',
      urgency:         document.getElementById('eq-urgency')?.value || 'today',  /* ← eq-urgency not eq-when */
      diet:            document.getElementById('eq-diet')?.value || 'any',
      message:         document.getElementById('eq-message').value.trim(),
      food_listing_id: preId ? parseInt(preId) : null,
    };

    try {
      /* POST to real Flask API */
      const data = await API.enquiry.submit(payload);
      if (refEl) refEl.textContent = data.ref || 'ENQ-XXXXX';
      form.style.display = 'none';
      success?.classList.remove('hidden');
      success?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } catch (err) {
      showToast(err.message || 'Submission failed. Please try again.', 'error');
      if (btn) { btn.innerHTML = '<span>Submit Request</span><i class="fa-solid fa-paper-plane"></i>'; btn.disabled = false; }
    }
  });

  sendAnother?.addEventListener('click', () => {
    form.reset();
    form.style.display = '';
    success?.classList.add('hidden');
    const btn = document.getElementById('enquirySubmit');
    if (btn) { btn.innerHTML = '<span>Submit Request</span><i class="fa-solid fa-paper-plane"></i>'; btn.disabled = false; }
    form.scrollIntoView({ behavior: 'smooth' });
  });
}

/* ══════════════════════════════════════════════════════════
   ⑩ PAGE: CONTACT
══════════════════════════════════════════════════════════ */
function initContact() {
  const form    = document.getElementById('contactForm');
  const success = document.getElementById('contactSuccess');

  /* FAQ accordion */
  document.querySelectorAll('.faq-q').forEach(btn => {
    btn.addEventListener('click', () => {
      const answer = btn.nextElementSibling;
      const isOpen = btn.classList.contains('open');

      // Close all
      document.querySelectorAll('.faq-q.open').forEach(b => {
        b.classList.remove('open');
        b.nextElementSibling?.classList.remove('open');
      });

      // Open this one (unless it was already open)
      if (!isOpen) {
        btn.classList.add('open');
        answer?.classList.add('open');
      }
    });
  });

  if (!form) return;

  const RULES = {
    'ct-name':    [[v => v.length >= 2,  'Enter your name.']],
    'ct-email':   [[v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), 'Enter a valid email address.']],
    'ct-subject': [[v => v.length >= 3,  'Enter a subject.']],
    'ct-message': [[v => v.length >= 10, 'Please write at least 10 characters.']],
  };

  Object.keys(RULES).forEach(id => {
    document.getElementById(id)?.addEventListener('blur', () => validateField(id, RULES[id]));
  });

  form.addEventListener('submit', async e => {
    e.preventDefault();
    const valid = Object.keys(RULES).map(id => validateField(id, RULES[id])).every(Boolean);
    if (!valid) return;

    const btn = form.querySelector('.btn-submit');
    if (btn) { btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Sending…'; btn.disabled = true; }

    try {
      await API.contact.send({
        name:    document.getElementById('ct-name').value.trim(),
        email:   document.getElementById('ct-email').value.trim(),
        subject: document.getElementById('ct-subject')?.value.trim() || '',
        message: document.getElementById('ct-message').value.trim(),
      });
      form.reset();
      success?.classList.remove('hidden');
      setTimeout(() => success?.classList.add('hidden'), 5000);
    } catch (err) {
      showToast(err.message || 'Failed to send. Please try again.', 'error');
    } finally {
      if (btn) { btn.innerHTML = '<span>Send Message</span><i class="fa-solid fa-paper-plane"></i>'; btn.disabled = false; }
    }
  });
}

/* ══════════════════════════════════════════════════════════
   ⑪ PAGE ROUTER — init on DOMContentLoaded
══════════════════════════════════════════════════════════ */
document.addEventListener('DOMContentLoaded', () => {
  initShared();          // shared behaviours (all pages)
  updateNavAuth();       // show login/account button in navbar

  const page = document.body.dataset.page || 'home';
  switch (page) {
    case 'home':               initHome();              break;
    case 'about':              initAbout();             break;
    case 'availability':       initAvailability();      break;
    case 'add-food':           initAddFood();           break;
    case 'enquiry':            initEnquiry();           break;
    case 'contact':            initContact();           break;
    case 'login':              initLogin();             break;
    case 'dashboard-donor':    initDashboardDonor();    break;
    case 'dashboard-receiver': initDashboardReceiver(); break;
  }

  /* Page-load nav scroll (non-home pages are always scrolled) */
  if (page !== 'home') document.getElementById('navbar')?.classList.add('scrolled');

  /* Dev console branding */
  console.log('%c🌾 Sweet Food%c — Real food. Real people. Real impact.',
    'font-size:1.2rem;font-weight:700;color:#e8903a;',
    'font-size:.9rem;color:#6b6b6b;');
});


/* ══════════════════════════════════════════════════════════
   ⑫ NAV AUTH — show Login or Account button in navbar
══════════════════════════════════════════════════════════ */
function updateNavAuth() {
  const navAuth = document.getElementById('navAuth');
  if (!navAuth) return;

  const user = API.Auth.getUser();

  if (user) {
    // Logged in — show avatar + name + logout
    const dashLink = user.role === 'donor' ? 'dashboard-donor.html' : 'dashboard-receiver.html';
    navAuth.innerHTML = `
      <a href="${dashLink}" class="nav-user-btn">
        <div class="nav-avatar">${user.name.charAt(0).toUpperCase()}</div>
        <span>${user.name.split(' ')[0]}</span>
      </a>
      <button class="nav-logout-btn" id="navLogout" title="Sign Out">
        <i class="fa-solid fa-right-from-bracket"></i>
      </button>`;
    document.getElementById('navLogout')?.addEventListener('click', () => {
      API.auth.logout();
      showToast('Signed out successfully.', 'success');
      setTimeout(() => window.location.href = 'index.html', 800);
    });
  } else {
    // Logged out — show Login button
    navAuth.innerHTML = `
      <a href="login.html" class="nav-cta">
        <i class="fa-solid fa-user"></i> Sign In
      </a>`;
  }
}


/* ══════════════════════════════════════════════════════════
   ⑬ PAGE: LOGIN / REGISTER
   login.html has two tabs: Sign In + Create Account
══════════════════════════════════════════════════════════ */
function initLogin() {
  /* If already logged in — redirect to dashboard */
  if (API.Auth.isLoggedIn()) {
    const user = API.Auth.getUser();
    window.location.href = user?.role === 'donor'
      ? 'dashboard-donor.html'
      : 'dashboard-receiver.html';
    return;
  }

  /* ── Tab switching ─────────────────────────────────── */
  const tabLogin    = document.getElementById('tabLogin');
  const tabRegister = document.getElementById('tabRegister');
  const loginForm   = document.getElementById('loginForm');
  const registerForm= document.getElementById('registerForm');

  function switchTab(tab) {
    if (tab === 'login') {
      tabLogin?.classList.add('active');
      tabRegister?.classList.remove('active');
      loginForm?.classList.remove('hidden');
      registerForm?.classList.add('hidden');
    } else {
      tabRegister?.classList.add('active');
      tabLogin?.classList.remove('active');
      registerForm?.classList.remove('hidden');
      loginForm?.classList.add('hidden');
    }
  }
  tabLogin?.addEventListener('click', () => switchTab('login'));
  tabRegister?.addEventListener('click', () => switchTab('register'));
  window.switchTab = switchTab; // allow inline onclick

  /* Check URL param ?tab=register */
  if (new URLSearchParams(window.location.search).get('tab') === 'register') {
    switchTab('register');
  }

  /* ── Password toggle ───────────────────────────────── */
  function addPwToggle(toggleId, inputId) {
    document.getElementById(toggleId)?.addEventListener('click', () => {
      const inp = document.getElementById(inputId);
      if (!inp) return;
      inp.type = inp.type === 'password' ? 'text' : 'password';
      const icon = document.querySelector(`#${toggleId} i`);
      if (icon) icon.className = inp.type === 'password' ? 'fa-solid fa-eye' : 'fa-solid fa-eye-slash';
    });
  }
  addPwToggle('loginPwToggle', 'login-password');
  addPwToggle('regPwToggle', 'reg-password');

  /* ── LOGIN form ────────────────────────────────────── */
  loginForm?.addEventListener('submit', async e => {
    e.preventDefault();
    const email    = document.getElementById('login-email')?.value.trim();
    const password = document.getElementById('login-password')?.value;
    const errorEl  = document.getElementById('loginError');
    const errorMsg = document.getElementById('loginErrorMsg');
    const btn      = document.getElementById('loginSubmit');

    // Basic validation
    let valid = true;
    if (!email) { showFieldError('login-email', 'Email is required.'); valid = false; }
    else clearFieldError('login-email');
    if (!password) { showFieldError('login-password', 'Password is required.'); valid = false; }
    else clearFieldError('login-password');
    if (!valid) return;

    // Submit
    if (btn) { btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Signing In…'; btn.disabled = true; }
    errorEl?.classList.add('hidden');

    try {
      const data = await API.auth.login({ email, password });
      showToast(`Welcome back, ${data.user.name}! 🌾`, 'success');
      setTimeout(() => {
        window.location.href = data.user.role === 'donor'
          ? 'dashboard-donor.html'
          : 'dashboard-receiver.html';
      }, 800);
    } catch (err) {
      errorEl?.classList.remove('hidden');
      if (errorMsg) errorMsg.textContent = err.message || 'Invalid email or password.';
      if (btn) { btn.innerHTML = '<span>Sign In</span><i class="fa-solid fa-arrow-right"></i>'; btn.disabled = false; }
    }
  });

  /* ── REGISTER form ─────────────────────────────────── */
  registerForm?.addEventListener('submit', async e => {
    e.preventDefault();
    const name     = document.getElementById('reg-name')?.value.trim();
    const email    = document.getElementById('reg-email')?.value.trim();
    const phone    = document.getElementById('reg-phone')?.value.trim();
    const role     = document.getElementById('reg-role')?.value;
    const location = document.getElementById('reg-location')?.value.trim();
    const password = document.getElementById('reg-password')?.value;
    const errorEl  = document.getElementById('registerError');
    const errorMsg = document.getElementById('registerErrorMsg');
    const btn      = document.getElementById('registerBtn');

    // Validate
    let valid = true;
    if (!name || name.length < 2)   { showFieldError('reg-name',     'Enter your full name.'); valid = false; } else clearFieldError('reg-name');
    if (!email || !email.includes('@')) { showFieldError('reg-email', 'Enter a valid email.'); valid = false; } else clearFieldError('reg-email');
    if (!role)                       { showFieldError('reg-role',     'Please select your role.'); valid = false; } else clearFieldError('reg-role');
    if (!password || password.length < 6) { showFieldError('reg-password', 'Password must be at least 6 characters.'); valid = false; } else clearFieldError('reg-password');
    if (!valid) return;

    if (btn) { btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Creating Account…'; btn.disabled = true; }
    errorEl?.classList.add('hidden');

    try {
      const data = await API.auth.register({ name, email, phone, role, location, password });
      showToast(`Account created! Welcome, ${data.user.name}! 🎉`, 'success');
      setTimeout(() => {
        window.location.href = data.user.role === 'donor'
          ? 'dashboard-donor.html'
          : 'dashboard-receiver.html';
      }, 800);
    } catch (err) {
      errorEl?.classList.remove('hidden');
      if (errorMsg) errorMsg.textContent = err.message || 'Registration failed. Please try again.';
      if (btn) { btn.innerHTML = '<span>Create Account</span><i class="fa-solid fa-arrow-right"></i>'; btn.disabled = false; }
    }
  });
}

/* Helper: show/clear field errors for auth forms */
function showFieldError(id, msg) {
  const errEl = document.getElementById(id + '-err');
  if (errEl) errEl.textContent = msg;
  document.getElementById(id)?.classList.add('input-error');
}
function clearFieldError(id) {
  const errEl = document.getElementById(id + '-err');
  if (errEl) errEl.textContent = '';
  document.getElementById(id)?.classList.remove('input-error');
}


/* ══════════════════════════════════════════════════════════
   ⑭ PAGE: DONOR DASHBOARD
══════════════════════════════════════════════════════════ */
async function initDashboardDonor() {
  /* Guard — must be logged in as donor */
  const user = API.Auth.getUser();
  if (!user) { window.location.href = 'login.html'; return; }
  if (user.role !== 'donor' && user.role !== 'admin') {
    window.location.href = 'dashboard-receiver.html'; return;
  }

  /* Populate sidebar */
  const dsName   = document.getElementById('dsName');
  const dsRole   = document.getElementById('dsRole');
  const dsAvatar = document.getElementById('dsAvatar');
  const greetEl  = document.getElementById('dashGreetName');

  if (dsName)   dsName.textContent   = user.name;
  if (dsRole)   dsRole.textContent   = 'Food Donor';
  if (dsAvatar) dsAvatar.textContent = user.name.charAt(0).toUpperCase();
  if (greetEl)  greetEl.textContent  = user.name.split(' ')[0];

  /* Logout */
  document.getElementById('dashLogout')?.addEventListener('click', e => {
    e.preventDefault();
    API.auth.logout();
    window.location.href = 'login.html';
  });

  /* Tab switching */
  document.querySelectorAll('.dsn-item[data-tab]').forEach(item => {
    item.addEventListener('click', e => {
      e.preventDefault();
      const tab = item.dataset.tab;
      document.querySelectorAll('.dash-tab').forEach(t => t.classList.remove('active'));
      document.getElementById(`tab-${tab}`)?.classList.add('active');
      document.querySelectorAll('.dsn-item').forEach(i => i.classList.remove('active'));
      item.classList.add('active');
    });
  });

  /* Load donor's listings */
  await loadDonorListings(user);
}

async function loadDonorListings(user) {
  try {
    /* Fetch ALL listings then filter by donor name (no user_id filter in API yet) */
    const data = await API.food.list({ status: 'all', sort: 'newest' });
    const mine = (data.listings || []).filter(l =>
      l.donor_name?.toLowerCase() === user.name?.toLowerCase() ||
      l.user_id === user.id
    );

    /* Stats */
    const total     = mine.length;
    const available = mine.filter(l => l.status === 'available').length;
    const claimed   = mine.filter(l => l.status === 'claimed').length;
    const serves    = mine.reduce((s, l) => s + (l.serves || 0), 0);

    document.getElementById('statTotal')?.setAttribute('data-target', total);
    document.getElementById('statAvailable')?.setAttribute('data-target', available);
    document.getElementById('statClaimed')?.setAttribute('data-target', claimed);
    document.getElementById('statServes')?.setAttribute('data-target', serves);

    /* Animate stat counters */
    document.querySelectorAll('[data-target]').forEach(el => {
      animateCount(el, parseInt(el.dataset.target) || 0);
    });

    /* Recent listings (overview tab) */
    const recentEl = document.getElementById('recentListings');
    if (recentEl) {
      if (mine.length === 0) {
        recentEl.innerHTML = `
          <div class="dash-empty">
            <i class="fa-solid fa-bowl-food"></i>
            <p>You haven't added any listings yet.</p>
            <a href="add-food.html" class="btn-primary" style="margin-top:1rem">
              <i class="fa-solid fa-plus"></i> Add Your First Listing
            </a>
          </div>`;
      } else {
        recentEl.innerHTML = mine.slice(0, 3).map(l => dashListingRow(l)).join('');
        attachDeleteHandlers();
      }
    }

    /* All listings tab */
    const allEl = document.getElementById('allListings');
    if (allEl) {
      if (mine.length === 0) {
        allEl.innerHTML = `<div class="dash-empty"><i class="fa-solid fa-bowl-food"></i><p>No listings yet.</p></div>`;
      } else {
        allEl.innerHTML = mine.map(l => dashListingCard(l)).join('');
        attachDeleteHandlers();
      }
    }

  } catch (err) {
    showToast('Could not load listings: ' + err.message, 'error');
  }
}

function dashListingRow(l) {
  const statusColor = { available: '#3d6b59', claimed: '#e8903a', expired: '#999' };
  return `
    <div class="dash-list-item">
      <div class="dli-info">
        <strong>${l.food_name}</strong>
        <span>${l.location} · ${l.quantity} · Serves ${l.serves}</span>
      </div>
      <div class="dli-meta">
        <span class="dli-status" style="color:${statusColor[l.status] || '#999'}">${l.status}</span>
        <span class="dli-time">${timeAgo(l.created_at)}</span>
      </div>
    </div>`;
}

function dashListingCard(l) {
  const statusColor = { available: 'var(--forest-lt)', claimed: 'var(--amber)', expired: 'var(--mid-gray)' };
  return `
    <div class="dash-card" data-id="${l.id}">
      <div class="dc-top">
        <span class="dc-badge ${l.food_type}">${l.food_type}</span>
        <span class="dc-status" style="color:${statusColor[l.status] || 'var(--mid-gray)'}">
          <i class="fa-solid fa-circle" style="font-size:.5rem"></i> ${l.status}
        </span>
      </div>
      <h3>${l.food_name}</h3>
      <div class="dc-meta">
        <span><i class="fa-solid fa-box-open"></i> ${l.quantity}</span>
        <span><i class="fa-solid fa-people-group"></i> Serves ${l.serves}</span>
        <span><i class="fa-solid fa-location-dot"></i> ${l.location}</span>
        <span><i class="fa-solid fa-clock"></i> ${l.pickup_time}</span>
      </div>
      <div class="dc-actions">
        ${l.status === 'available' ? `
          <button class="dc-btn dc-claim" data-id="${l.id}">
            <i class="fa-solid fa-check"></i> Mark Claimed
          </button>` : ''}
        <button class="dc-btn dc-delete" data-id="${l.id}" data-name="${l.food_name}">
          <i class="fa-solid fa-trash"></i> Delete
        </button>
      </div>
    </div>`;
}

function attachDeleteHandlers() {
  /* Delete buttons */
  document.querySelectorAll('.dc-delete').forEach(btn => {
    btn.addEventListener('click', () => {
      const id   = btn.dataset.id;
      const name = btn.dataset.name;
      const modal     = document.getElementById('deleteModal');
      const modalName = document.getElementById('deleteListingName');
      if (modalName) modalName.textContent = name;
      modal?.classList.remove('hidden');

      document.getElementById('cancelDelete')?.addEventListener('click', () => {
        modal?.classList.add('hidden');
      }, { once: true });

      document.getElementById('confirmDelete')?.addEventListener('click', async () => {
        modal?.classList.add('hidden');
        try {
          await API.food.delete(id);
          showToast('Listing deleted successfully.', 'success');
          setTimeout(() => window.location.reload(), 900);
        } catch (err) {
          showToast(err.message || 'Delete failed.', 'error');
        }
      }, { once: true });
    });
  });

  /* Mark claimed buttons */
  document.querySelectorAll('.dc-claim').forEach(btn => {
    btn.addEventListener('click', async () => {
      const id = btn.dataset.id;
      try {
        await API.food.updateStatus(id, 'claimed');
        showToast('Listing marked as claimed!', 'success');
        setTimeout(() => window.location.reload(), 800);
      } catch (err) {
        showToast(err.message || 'Update failed.', 'error');
      }
    });
  });
}

/* Animate a number counter */
function animateCount(el, target) {
  let current = 0;
  const step  = Math.max(1, Math.ceil(target / 50));
  const tick  = () => {
    current = Math.min(current + step, target);
    el.textContent = current.toLocaleString();
    if (current < target) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}


/* ══════════════════════════════════════════════════════════
   ⑮ PAGE: RECEIVER DASHBOARD
══════════════════════════════════════════════════════════ */
async function initDashboardReceiver() {
  const user = API.Auth.getUser();
  if (!user) { window.location.href = 'login.html'; return; }
  if (user.role !== 'receiver' && user.role !== 'admin') {
    window.location.href = 'dashboard-donor.html'; return;
  }

  /* Populate sidebar */
  const dsName   = document.getElementById('dsName');
  const dsRole   = document.getElementById('dsRole');
  const dsAvatar = document.getElementById('dsAvatar');
  const greetEl  = document.getElementById('dashGreetName');

  if (dsName)   dsName.textContent   = user.name;
  if (dsRole)   dsRole.textContent   = 'Food Receiver';
  if (dsAvatar) dsAvatar.textContent = user.name.charAt(0).toUpperCase();
  if (greetEl)  greetEl.textContent  = user.name.split(' ')[0];

  /* Logout */
  document.getElementById('dashLogout')?.addEventListener('click', e => {
    e.preventDefault();
    API.auth.logout();
    window.location.href = 'login.html';
  });

  /* Tab switching */
  document.querySelectorAll('.dsn-item[data-tab]').forEach(item => {
    item.addEventListener('click', e => {
      e.preventDefault();
      const tab = item.dataset.tab;
      document.querySelectorAll('.dash-tab').forEach(t => t.classList.remove('active'));
      document.getElementById(`tab-${tab}`)?.classList.add('active');
      document.querySelectorAll('.dsn-item').forEach(i => i.classList.remove('active'));
      item.classList.add('active');
    });
  });

  /* Load enquiries */
  await loadReceiverEnquiries(user);

  /* Load available food */
  try {
    const data = await API.food.list({ status: 'available', sort: 'newest' });
    const foodEl = document.getElementById('availableFoodList');
    if (foodEl) {
      if (!data.listings?.length) {
        foodEl.innerHTML = `<div class="dash-empty"><i class="fa-solid fa-bowl-food"></i><p>No food available right now.</p></div>`;
      } else {
        foodEl.innerHTML = data.listings.slice(0, 6).map(l => `
          <div class="dash-food-item">
            <div class="dfi-info">
              <strong>${l.food_name}</strong>
              <span>${l.location} · ${l.quantity} · Serves ${l.serves}</span>
              <span style="color:var(--mid-gray);font-size:.78rem">${timeAgo(l.created_at)}</span>
            </div>
            <a href="enquiry.html?food_id=${l.id}&food_name=${encodeURIComponent(l.food_name)}"
               class="dc-btn dc-claim" style="text-decoration:none">
              Request <i class="fa-solid fa-arrow-right"></i>
            </a>
          </div>`).join('');
      }
    }
  } catch {}
}

async function loadReceiverEnquiries(user) {
  try {
    const data = await API.enquiry.list();
    const mine = (data.enquiries || []).filter(e =>
      e.name?.toLowerCase() === user.name?.toLowerCase()
    );

    /* Stats */
    const total    = mine.length;
    const pending  = mine.filter(e => e.status === 'pending').length;
    const approved = mine.filter(e => e.status === 'approved').length;

    document.getElementById('statTotalEnq')?.setAttribute('data-target', total);
    document.getElementById('statPending')?.setAttribute('data-target', pending);
    document.getElementById('statApproved')?.setAttribute('data-target', approved);

    document.querySelectorAll('[data-target]').forEach(el => {
      animateCount(el, parseInt(el.dataset.target) || 0);
    });

    /* Recent enquiries */
    const recentEl = document.getElementById('recentEnquiries');
    if (recentEl) {
      if (mine.length === 0) {
        recentEl.innerHTML = `
          <div class="dash-empty">
            <i class="fa-solid fa-hand-holding-heart"></i>
            <p>You haven't made any food requests yet.</p>
            <a href="availability.html" class="btn-primary" style="margin-top:1rem">
              Browse Available Food
            </a>
          </div>`;
      } else {
        recentEl.innerHTML = mine.slice(0, 5).map(e => `
          <div class="dash-list-item">
            <div class="dli-info">
              <strong>${e.food_ref || 'General Request'}</strong>
              <span>${e.location} · ${e.people} people · ${e.urgency}</span>
            </div>
            <div class="dli-meta">
              <span class="dli-status" style="color:${
                e.status === 'approved' ? 'var(--forest-lt)' :
                e.status === 'rejected' ? 'var(--coral)' : 'var(--amber)'
              }">${e.status}</span>
              <span class="dli-time">${timeAgo(e.created_at)}</span>
            </div>
          </div>`).join('');
      }
    }

    /* All enquiries tab */
    const allEl = document.getElementById('allEnquiries');
    if (allEl) {
      if (mine.length === 0) {
        allEl.innerHTML = `<div class="dash-empty"><i class="fa-solid fa-inbox"></i><p>No requests yet.</p></div>`;
      } else {
        allEl.innerHTML = mine.map(e => `
          <div class="dash-card">
            <div class="dc-top">
              <span class="dc-badge">REF: ENQ-${String(e.id).padStart(5,'0')}</span>
              <span class="dc-status" style="color:${
                e.status === 'approved' ? 'var(--forest-lt)' :
                e.status === 'rejected' ? 'var(--coral)' : 'var(--amber)'
              }">
                <i class="fa-solid fa-circle" style="font-size:.5rem"></i> ${e.status}
              </span>
            </div>
            <h3>${e.food_ref || 'General Food Request'}</h3>
            <div class="dc-meta">
              <span><i class="fa-solid fa-people-group"></i> ${e.people} people</span>
              <span><i class="fa-solid fa-location-dot"></i> ${e.location}</span>
              <span><i class="fa-solid fa-bolt"></i> ${e.urgency}</span>
              <span><i class="fa-solid fa-clock"></i> ${timeAgo(e.created_at)}</span>
            </div>
            <p style="font-size:.82rem;color:var(--mid-gray);margin-top:.8rem;line-height:1.5">${e.message}</p>
          </div>`).join('');
      }
    }
  } catch (err) {
    showToast('Could not load enquiries: ' + err.message, 'error');
  }
}