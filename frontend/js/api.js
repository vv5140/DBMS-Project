const API_BASE = 'http://localhost:3000/api';

// ── Token helpers ─────────────────────────────────
const getToken  = () => localStorage.getItem('lms_token');
const getUser   = () => JSON.parse(localStorage.getItem('lms_user') || 'null');
const setAuth   = (token, user) => { localStorage.setItem('lms_token', token); localStorage.setItem('lms_user', JSON.stringify(user)); };
const clearAuth = () => { localStorage.removeItem('lms_token'); localStorage.removeItem('lms_user'); };

// ── Base fetch wrapper ────────────────────────────
async function apiFetch(path, options = {}) {
    const token = getToken();
    const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
    const data = await res.json().catch(() => ({}));

    if (res.status === 401) {
        clearAuth();
        if (!window.location.pathname.includes('index') && !window.location.pathname.includes('register')) {
            window.location.href = '/index.html';
        }
    }
    return { ok: res.ok, status: res.status, data };
}

// ── Toast Notifications ───────────────────────────
function showToast(message, type = 'info') {
    let container = document.getElementById('toast-container');
    if (!container) {
        container = document.createElement('div');
        container.id = 'toast-container';
        document.body.appendChild(container);
    }
    const icons = { success: '✅', error: '❌', info: 'ℹ️', warning: '⚠️' };
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `<span>${icons[type]}</span><span>${message}</span>`;
    container.appendChild(toast);
    setTimeout(() => { toast.style.opacity = '0'; toast.style.transition = 'opacity 0.4s'; setTimeout(() => toast.remove(), 400); }, 4000);
}

// ── Auth guard ────────────────────────────────────
function requireAuth() {
    if (!getToken()) { window.location.href = '/index.html'; return false; }
    return true;
}
function requireAdmin() {
    const user = getUser();
    if (!user || !['admin','librarian'].includes(user.role)) {
        showToast('Access denied', 'error');
        window.location.href = '/dashboard.html';
        return false;
    }
    return true;
}

// ── Relative time ─────────────────────────────────
function timeAgo(dateStr) {
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins  = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days  = Math.floor(diff / 86400000);
    if (mins  < 1)  return 'just now';
    if (mins  < 60) return `${mins}m ago`;
    if (hours < 24) return `${hours}h ago`;
    return `${days}d ago`;
}

// ── Date formatting ───────────────────────────────
function formatDate(dateStr) {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

// ── Stars rendering ───────────────────────────────
function renderStars(rating, max = 5) {
    return Array.from({ length: max }, (_, i) => `<span class="star${i < rating ? ' active' : ''}">★</span>`).join('');
}

// ── Status badge ──────────────────────────────────
function statusBadge(status) {
    const map = {
        active:    'badge-info',   returned: 'badge-success', overdue: 'badge-danger',
        pending:   'badge-warning', available: 'badge-success', borrowed: 'badge-info',
        notified:  'badge-info',   fulfilled: 'badge-success', cancelled: 'badge-neutral',
        expired:   'badge-neutral', renewed: 'badge-info', lost: 'badge-danger'
    };
    return `<span class="badge ${map[status] || 'badge-neutral'}">${status}</span>`;
}

// ── Tab switcher ──────────────────────────────────
function initTabs(containerSelector) {
    const container = document.querySelector(containerSelector);
    if (!container) return;
    container.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            container.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
            container.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('active'));
            btn.classList.add('active');
            const target = document.getElementById(btn.dataset.tab);
            if (target) target.classList.add('active');
        });
    });
}

// ── Navbar user menu ──────────────────────────────
function initNavbar() {
    const user = getUser();
    const navUser = document.getElementById('nav-user');
    const navLogin = document.getElementById('nav-login');
    const navAdmin = document.getElementById('nav-admin');
    const logoutBtn = document.getElementById('nav-logout');

    if (user) {
        if (navUser)   { navUser.textContent = user.name.split(' ')[0]; navUser.style.display = 'inline'; }
        if (navLogin)  navLogin.style.display = 'none';
        if (logoutBtn) logoutBtn.style.display = 'inline-flex';   // ← was missing!
        if (navAdmin && ['admin','librarian'].includes(user.role)) navAdmin.style.display = 'inline-flex';
    } else {
        if (navUser)   navUser.style.display = 'none';
        if (navAdmin)  navAdmin.style.display = 'none';
        if (logoutBtn) logoutBtn.style.display = 'none';
    }

    if (logoutBtn) {
        logoutBtn.addEventListener('click', () => {
            clearAuth();
            window.location.href = '/index.html';
        });
    }

    // Load unread count
    if (user) loadNotifBadge();
}

async function loadNotifBadge() {
    try {
        const { ok, data } = await apiFetch('/notifications/me');
        if (ok && data.unread_count > 0) {
            const badge = document.getElementById('notif-badge');
            if (badge) badge.textContent = data.unread_count;
        }
    } catch {}
}

// ── Modal helpers ─────────────────────────────────
function openModal(id) { const m = document.getElementById(id); if (m) m.classList.add('open'); }
function closeModal(id) { const m = document.getElementById(id); if (m) m.classList.remove('open'); }

document.addEventListener('click', e => {
    if (e.target.classList.contains('modal-overlay')) e.target.classList.remove('open');
});

window.api      = { fetch: apiFetch };
window.auth     = { get: getUser, set: setAuth, clear: clearAuth, requireAuth, requireAdmin };
window.ui       = { toast: showToast, timeAgo, formatDate, renderStars, statusBadge, openModal, closeModal, initTabs, initNavbar };
