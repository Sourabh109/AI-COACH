/* ============================================================
   FitAI — auth.js
   Reads user from localStorage (set by login.html)
   Works in both Demo Mode and Firebase Google Auth mode
   ============================================================ */

let currentUser = null;

// EmailJS (optional — fill keys to enable real email)
const EMAILJS_PUBLIC_KEY = 'YOUR_EMAILJS_PUBLIC_KEY';
const EMAILJS_SERVICE_ID = 'YOUR_EMAILJS_SERVICE_ID';
const EMAILJS_TEMPLATE_WEEKLY  = 'fitai_weekly_report';
const EMAILJS_TEMPLATE_WORKOUT = 'fitai_workout_plan';
const EMAILJS_TEMPLATE_DIET    = 'fitai_diet_plan';
const EMAILJS_TEMPLATE_STREAK  = 'fitai_streak_alert';

const _emailjsConfigured = EMAILJS_PUBLIC_KEY !== 'YOUR_EMAILJS_PUBLIC_KEY';

if (_emailjsConfigured && typeof emailjs !== 'undefined') {
  emailjs.init(EMAILJS_PUBLIC_KEY);
}

// ---- Show toast helper ----
function showToast(msg, duration = 3000) {
  let t = document.getElementById('toast');
  if (!t) {
    t = document.createElement('div');
    t.id = 'toast';
    t.className = 'toast';
    document.body.appendChild(t);
  }
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(t._timer);
  t._timer = setTimeout(() => t.classList.remove('show'), duration);
}

// ---- On DOM ready: load user from localStorage ----
document.addEventListener('DOMContentLoaded', () => {
  loadUser();
  setupLogout();
  setupNotifPanel();
});

function loadUser() {
  const raw = localStorage.getItem('fitai_user');
  if (!raw) {
    // Not logged in → go to login
    window.location.href = 'login.html';
    return;
  }
  try {
    currentUser = JSON.parse(raw);
    if (!currentUser || !currentUser.name) throw new Error('invalid');
  } catch(e) {
    localStorage.removeItem('fitai_user');
    window.location.href = 'login.html';
    return;
  }

  populateUserUI(currentUser);

  // Also listen for Firebase real-auth updates (if not demo mode)
  if (!window.FITAI_DEMO_MODE && typeof firebase !== 'undefined') {
    try {
      firebase.auth().onAuthStateChanged(firebaseUser => {
        if (firebaseUser) {
          // Update with fresh Google data
          const updated = {
            name: firebaseUser.displayName || currentUser.name,
            email: firebaseUser.email || currentUser.email,
            photo: firebaseUser.photoURL || currentUser.photo,
            firstName: (firebaseUser.displayName || currentUser.name).split(' ')[0],
            method: 'google',
            loginTime: currentUser.loginTime
          };
          localStorage.setItem('fitai_user', JSON.stringify(updated));
          currentUser = updated;
          populateUserUI(currentUser);
        }
      });
    } catch(e) { /* silently ignore if Firebase not available */ }
  }
}

function populateUserUI(user) {
  const firstName = user.firstName || user.name.split(' ')[0];
  const initials = getInitials(user.name);

  // Sidebar name
  const nameEl = document.getElementById('sidebarUserName');
  if (nameEl) nameEl.textContent = user.name;

  // Sidebar photo / initials
  const photoEl    = document.getElementById('sidebarUserPhoto');
  const initialsEl = document.getElementById('sidebarUserInitials');
  if (user.photo && photoEl) {
    photoEl.src = user.photo;
    photoEl.style.display = 'block';
    if (initialsEl) initialsEl.style.display = 'none';
  } else if (initialsEl) {
    initialsEl.textContent = initials;
    if (photoEl) photoEl.style.display = 'none';
  }

  // Topbar user avatar
  const topAvatar = document.getElementById('topbarUserAvatar');
  if (topAvatar) {
    if (user.photo) {
      topAvatar.innerHTML = `<img src="${user.photo}" alt="${user.name}" style="width:100%;height:100%;object-fit:cover;border-radius:50%"/>`;
    } else {
      topAvatar.textContent = initials;
    }
  }

  // Notif panel email
  const emailEl = document.getElementById('notifUserEmail');
  if (emailEl) {
    emailEl.textContent = user.email ? '📧 ' + user.email : '👤 ' + user.name + ' (Guest)';
  }

  // Hero greeting
  updateGreeting(firstName);

  // Demo badge in sidebar (if demo mode)
  const demoBadge = document.getElementById('sidebarDemoBadge');
  if (demoBadge) {
    demoBadge.style.display = window.FITAI_DEMO_MODE ? 'block' : 'none';
  }
}

function getInitials(name) {
  return (name || '?').split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
}

function updateGreeting(firstName) {
  const el = document.getElementById('heroGreeting');
  if (!el) return;
  const h = new Date().getHours();
  const time = h < 12 ? 'Morning' : h < 17 ? 'Afternoon' : 'Evening';
  el.textContent = `Good ${time}, ${firstName} 👋`;
}

// ---- Logout ----
function setupLogout() {
  const btn = document.getElementById('logoutBtn');
  if (!btn) return;
  btn.addEventListener('click', () => {
    if (confirm('Sign out of FitAI?')) {
      localStorage.removeItem('fitai_user');
      if (!window.FITAI_DEMO_MODE && typeof firebase !== 'undefined') {
        try { firebase.auth().signOut(); } catch(e) {}
      }
      window.location.href = 'login.html';
    }
  });
}

// ---- Notification Panel ----
function setupNotifPanel() {
  const btn = document.getElementById('notifBtn');
  if (btn) btn.addEventListener('click', () => {
    document.getElementById('notifPanel')?.classList.toggle('open');
  });

  // Close on outside click
  document.addEventListener('click', e => {
    const panel = document.getElementById('notifPanel');
    const btn   = document.getElementById('notifBtn');
    if (panel && !panel.contains(e.target) && btn && !btn.contains(e.target)) {
      panel.classList.remove('open');
    }
  });
}

// ---- Email Notifications ----
function sendNotifEmail(type) {
  if (!currentUser) { showToast('⚠️ Not signed in'); return; }

  const statusEl = document.getElementById('notifStatus');
  if (statusEl) statusEl.innerHTML = '<div class="notif-sending">⏳ Sending...</div>';

  const base = {
    to_name:    currentUser.name,
    to_email:   currentUser.email || '',
    app_name:   'FitAI',
    date:       new Date().toLocaleDateString('en-IN', { weekday:'long', year:'numeric', month:'long', day:'numeric' }),
    login_link: window.location.origin + '/index.html',
  };

  const templates = {
    weekly:  { id: EMAILJS_TEMPLATE_WEEKLY,  label: 'Weekly Report',  params: { ...base, calories_burned:'2,847', workouts_done:'4', streak:'12', performance_score:'82' } },
    workout: { id: EMAILJS_TEMPLATE_WORKOUT, label: 'Workout Plan',   params: { ...base, workout_name:'Power Chest & Triceps', duration:'55 min', calories:'420 kcal', exercises:'Bench Press 4×8, Incline DB 3×10, Cable Flyes 3×12, Tricep Dips 3×F' } },
    diet:    { id: EMAILJS_TEMPLATE_DIET,    label: 'Meal Plan',      params: { ...base, protein:'185g', carbs:'280g', fats:'65g', calories:'2,560 kcal', meals:'Breakfast, Pre-Workout, Lunch, Post-Workout, Dinner' } },
    streak:  { id: EMAILJS_TEMPLATE_STREAK,  label: 'Streak Alert',   params: { ...base, streak_days:'12', message:"You're on a 12-day streak! Only 3 more to beat your PB!" } },
  };

  const tmpl = templates[type];
  if (!tmpl) return;

  if (!currentUser.email) {
    if (statusEl) statusEl.innerHTML = '<div class="notif-error">⚠️ No email on file (Guest mode). Sign in with Google for email notifications.</div>';
    showToast('⚠️ Add your email to receive notifications');
    return;
  }

  if (!_emailjsConfigured || typeof emailjs === 'undefined') {
    // Demo simulation
    setTimeout(() => {
      if (statusEl) statusEl.innerHTML = `<div class="notif-success">✅ Demo: ${tmpl.label} simulated! Configure EmailJS keys in auth.js to send real emails.</div>`;
      showToast(`📧 Demo: ${tmpl.label} simulated!`);
    }, 1000);
    return;
  }

  emailjs.send(EMAILJS_SERVICE_ID, tmpl.id, tmpl.params)
    .then(() => {
      if (statusEl) statusEl.innerHTML = `<div class="notif-success">✅ ${tmpl.label} sent to ${currentUser.email}!</div>`;
      showToast(`📧 ${tmpl.label} sent!`);
    })
    .catch(err => {
      if (statusEl) statusEl.innerHTML = `<div class="notif-error">❌ Failed. Check EmailJS keys in auth.js.</div>`;
      showToast('❌ Email failed');
      console.error(err);
    });
}
