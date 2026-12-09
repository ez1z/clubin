'use strict';

(() => {
  const Data = window.ClubHubData;
  let store = Data.load();
  let user = Data.loadSession();
  let lastDrawerTrigger = null;
  let openDrawerClubId = null;

  function createInitialUiState() {
    return {
      loginAttempts: Data.loadAttempts(),
      authMode: 'login',
      selectedDemoUser: '',
      clubQuery: '',
      clubCategory: 'All',
      memberQuery: '',
      aiDraft: '',
      aiSubmittedPrompt: '',
      aiResults: null,
      activeReport: 'members',
      editingMemberId: null,
      editingClubId: null,
      editingEventId: null
    };
  }

  let uiState = createInitialUiState();

  function resetUiState() {
    uiState = createInitialUiState();
  }

  const els = {
    masthead: document.getElementById('masthead'),
    brandLink: document.getElementById('brandLink'),
    subnav: document.getElementById('subnav'),
    userChip: document.getElementById('userChip'),
    app: document.getElementById('app'),
    toast: document.getElementById('toast'),
    drawer: document.getElementById('drawer'),
    drawerBackdrop: document.getElementById('drawerBackdrop'),
    drawerKicker: document.getElementById('drawerKicker'),
    drawerBody: document.getElementById('drawerBody'),
    drawerCloseBtn: document.getElementById('drawerCloseBtn'),
    confirmBackdrop: document.getElementById('confirmBackdrop'),
    confirmModal: document.getElementById('confirmModal'),
    confirmKicker: document.getElementById('confirmKicker'),
    confirmTitle: document.getElementById('confirmTitle'),
    confirmMessage: document.getElementById('confirmMessage'),
    confirmCancelBtn: document.getElementById('confirmCancelBtn'),
    confirmOkBtn: document.getElementById('confirmOkBtn')
  };

  const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

  const ICONS = {
    user: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M5 20a7 7 0 0 1 14 0"/></svg>',
    lock: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="9" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>',
    eye: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z"/><circle cx="12" cy="12" r="2.8"/></svg>',
    eyeOff: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.94 17.94A10.94 10.94 0 0 1 12 18c-6.5 0-10-6-10-6a18.8 18.8 0 0 1 5.06-5.94"/><path d="M9.9 4.24A10.9 10.9 0 0 1 12 4c6.5 0 10 6 10 6a18.8 18.8 0 0 1-2.16 3.19"/><path d="M14.12 14.12a3 3 0 1 1-4.24-4.24"/><line x1="2" y1="2" x2="22" y2="22"/></svg>',
    search: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><line x1="20" y1="20" x2="16.65" y2="16.65"/></svg>',
    mail: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><polyline points="3 7 12 13 21 7"/></svg>',
    mapPin: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-6-5.3-6-10a6 6 0 1 1 12 0c0 4.7-6 10-6 10Z"/><circle cx="12" cy="11" r="2.2"/></svg>',
    tag: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.59 13.41 13.42 20.58a2 2 0 0 1-2.83 0L3 13V4h9l8.59 8.59a2 2 0 0 1 0 2.82Z"/><circle cx="7.5" cy="8.5" r="1.2"/></svg>',
    chevronDown: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>'
  };

  function esc(val) {
    return String(val ?? '').replace(/[&<>"']/g, (ch) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    }[ch]));
  }

  let toastTimer = null;
  function notify(message) {
    els.toast.textContent = message;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      els.toast.textContent = '';
    }, 3600);
  }

  // ---------- Custom Editorial Confirmation Modal ----------

  let pendingConfirm = null;

  function closeConfirmModal(result) {
    if (!pendingConfirm) return;
    const { resolve, triggerEl } = pendingConfirm;
    pendingConfirm = null;
    els.confirmBackdrop.hidden = true;
    els.confirmModal.hidden = true;
    document.body.classList.remove('modal-open');
    if (triggerEl && document.contains(triggerEl)) {
      triggerEl.focus();
    }
    resolve(result);
  }

  function confirmDialog({ kicker = 'Confirm Action', title = 'Are you sure?', message = '', confirmLabel = 'Confirm', danger = false, triggerEl = null }) {
    if (pendingConfirm) {
      closeConfirmModal(false);
    }
    els.confirmKicker.textContent = kicker;
    els.confirmTitle.textContent = title;
    els.confirmMessage.textContent = message;
    els.confirmOkBtn.textContent = confirmLabel;
    els.confirmOkBtn.className = danger ? 'btn-danger-solid btn-sm' : 'btn-sm';
    els.confirmBackdrop.hidden = false;
    els.confirmModal.hidden = false;
    document.body.classList.add('modal-open');
    els.confirmCancelBtn.focus();

    return new Promise((resolve) => {
      pendingConfirm = { resolve, triggerEl };
    });
  }

  els.confirmCancelBtn.addEventListener('click', () => closeConfirmModal(false));
  els.confirmOkBtn.addEventListener('click', () => closeConfirmModal(true));
  els.confirmBackdrop.addEventListener('click', () => closeConfirmModal(false));

  // ---------- Custom Input Helpers ----------

  function renderSearchControl({ id, value, placeholder, ariaLabel }) {
    const hasVal = String(value || '').length > 0;
    return `
      <div class="search-wrap">
        <span class="input-icon">${ICONS.search}</span>
        <input id="${esc(id)}" type="search" value="${esc(value)}" placeholder="${esc(placeholder)}" aria-label="${esc(ariaLabel)}" autocomplete="off">
        <button type="button" class="search-clear-btn" data-action="clear-search" data-target="${esc(id)}" aria-label="Clear search" ${hasVal ? '' : 'hidden'}>&times;</button>
      </div>
    `;
  }

  function renderPinControl({ id, name, placeholder, disabled = false, autocomplete = 'off', maxlength = 4, required = false }) {
    return `
      <div class="input-wrap">
        <span class="input-icon">${ICONS.lock}</span>
        <input id="${esc(id)}" name="${esc(name)}" type="password" class="input-with-icon input-pin" inputmode="numeric" maxlength="${maxlength}" autocomplete="${esc(autocomplete)}" placeholder="${esc(placeholder)}" ${disabled ? 'disabled' : ''} ${required ? 'required' : ''}>
        <button type="button" class="input-toggle-btn" data-action="toggle-password" data-target="${esc(id)}" aria-label="Show PIN" aria-pressed="false" ${disabled ? 'disabled' : ''}>${ICONS.eye}</button>
      </div>
    `;
  }

  function renderNumberControl({ id, name, value, min = 0, step = 1, buttonStep = step, unit = '', required = true }) {
    return `
      <div class="number-control">
        <button type="button" class="stepper-btn" data-action="step-number" data-target="${esc(id)}" data-delta="-${buttonStep}" aria-label="Decrease ${esc(name)}">&minus;</button>
        <input id="${esc(id)}" name="${esc(name)}" type="number" min="${min}" step="${step}" value="${esc(value)}" ${required ? 'required' : ''}>
        ${unit ? `<span class="input-unit">${esc(unit)}</span>` : ''}
        <button type="button" class="stepper-btn" data-action="step-number" data-target="${esc(id)}" data-delta="${buttonStep}" aria-label="Increase ${esc(name)}">+</button>
      </div>
    `;
  }

  function renderSelectControl({ id, name, disabled = false, required = true, optionsHtml }) {
    return `
      <div class="select-wrap">
        <select id="${esc(id)}" name="${esc(name)}" ${disabled ? 'disabled' : ''} ${required ? 'required' : ''}>
          ${optionsHtml}
        </select>
        <span class="select-chevron">${ICONS.chevronDown}</span>
      </div>
    `;
  }

  function setFormError(form, message, invalidFieldName = '') {
    form.querySelectorAll('.field.is-invalid').forEach((f) => f.classList.remove('is-invalid'));
    const errEl = form.querySelector('.form-error');
    if (errEl) {
      errEl.textContent = message || '';
    }
    if (invalidFieldName) {
      const input = form.querySelector(`[name="${invalidFieldName}"]`);
      if (input) {
        const field = input.closest('.field');
        if (field) field.classList.add('is-invalid');
        input.focus();
      }
    }
    if (message) {
      notify(message);
    }
  }

  function clearFormError(form) {
    const errEl = form.querySelector('.form-error');
    if (errEl) errEl.textContent = '';
    form.querySelectorAll('.field.is-invalid').forEach((f) => f.classList.remove('is-invalid'));
  }

  function parseWholeNumber(rawValue) {
    const str = String(rawValue ?? '').trim();
    if (!str) return null;
    const n = Number(str);
    return Number.isInteger(n) ? n : null;
  }

  /** Ensures the session user still exists in store (and student's member record still exists). */
  function syncSessionUser() {
    if (!user) return;
    const found = store.users.find(
      (u) => u.username.toLowerCase() === String(user.username).toLowerCase() && u.role === user.role
    );
    if (!found) {
      user = null;
      Data.saveSession(null);
      return;
    }
    if (found.role === 'student' && !store.members.some((m) => m.id === found.memberId)) {
      user = null;
      Data.saveSession(null);
      return;
    }
    user = { username: found.username, role: found.role, memberId: found.memberId };
  }

  function isAdmin() {
    return Boolean(user && user.role === 'admin');
  }

  function currentMember() {
    if (!user || !user.memberId || user.memberId === '-') return null;
    return store.members.find((m) => m.id === user.memberId) || null;
  }

  function isMemberOf(memberId, clubId) {
    return store.memberships.some((m) => m.memberId === memberId && m.clubId === clubId);
  }

  function isRegistered(memberId, eventId) {
    return store.registrations.some((r) => r.memberId === memberId && r.eventId === eventId);
  }

  function hasAttended(memberId, eventId) {
    return store.attendance.some((a) => a.memberId === memberId && a.eventId === eventId);
  }

  function formatDateStamp(iso) {
    const parts = String(iso).split('-');
    if (parts.length !== 3) return { month: 'DATE', day: iso };
    const monthIdx = Math.max(0, Math.min(11, parseInt(parts[1], 10) - 1));
    return { month: MONTHS[monthIdx], day: parts[2] };
  }

  function statusBadge(status) {
    if (status === 'EXPIRED') {
      return '<span class="badge badge-closed"><span class="status-dot"></span>Expired</span>';
    }
    if (status === 'EXPIRING SOON' || status === 'EXPIRING') {
      return '<span class="badge badge-warn"><span class="status-dot"></span>Expiring Soon</span>';
    }
    return '<span class="badge badge-open"><span class="status-dot"></span>Active</span>';
  }

  function isValidEmail(email) {
    const at = email.indexOf('@');
    const dot = email.lastIndexOf('.');
    return at > 0 && dot > at + 1 && dot < email.length - 1 && !/\s/.test(email);
  }

  function isValidIsoDate(iso) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
    const [y, m, d] = iso.split('-').map((n) => parseInt(n, 10));
    const dt = new Date(Date.UTC(y, m - 1, d));
    return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
  }

  function persist() {
    Data.save(store);
  }

  // ---------- Navigation ----------

  function navItemsForRole() {
    if (isAdmin()) {
      return [
        { id: 'desk', label: 'Operations Desk' },
        { id: 'members', label: 'Members', count: store.members.length },
        { id: 'clubs-admin', label: 'Clubs', count: store.clubs.length },
        { id: 'events-admin', label: 'Events & Check-in', count: store.events.length },
        { id: 'reports', label: 'Reports' }
      ];
    }
    const m = currentMember();
    const myClubs = m ? store.memberships.filter((x) => x.memberId === m.id).length : 0;
    const upcoming = store.events.filter((e) => e.date >= Data.todayIso()).length;
    return [
      { id: 'overview', label: 'Overview' },
      { id: 'clubs', label: 'Club Index', count: store.clubs.length },
      { id: 'events', label: 'Event Agenda', count: upcoming },
      { id: 'advisor', label: 'AI Advisor' },
      { id: 'pass', label: 'Member Pass', count: myClubs }
    ];
  }

  function defaultRoute() {
    return isAdmin() ? 'desk' : 'overview';
  }

  function activeRoute() {
    const hash = location.hash.replace(/^#/, '');
    const allowed = navItemsForRole().map((x) => x.id);
    return allowed.includes(hash) ? hash : defaultRoute();
  }

  // ---------- Slide-Over Drawer ----------

  function openClubDrawer(clubId, triggerEl = null) {
    const club = store.clubs.find((c) => c.id === clubId);
    if (!club) return;
    if (triggerEl) {
      lastDrawerTrigger = triggerEl;
    }
    openDrawerClubId = club.id;

    const member = currentMember();
    const today = Data.todayIso();
    const memberExpired = member ? member.expiry < today : false;
    const joined = member ? isMemberOf(member.id, club.id) : false;
    const full = club.memberCount >= club.capacity;
    const hostedEvents = [...store.events]
      .filter((e) => e.clubId === club.id)
      .sort((a, b) => a.date.localeCompare(b.date));
    const enrolledMembers = isAdmin()
      ? store.memberships
          .filter((ms) => ms.clubId === club.id)
          .map((ms) => store.members.find((m) => m.id === ms.memberId))
          .filter(Boolean)
      : [];
    const pct = club.capacity ? Math.min(100, Math.round((club.memberCount / club.capacity) * 100)) : 0;

    els.drawerKicker.textContent = `Society #${club.id} · ${club.category}`;
    els.drawerBody.innerHTML = `
      <h2 id="drawerTitle">${esc(club.name)}</h2>
      <p style="color:var(--ink-secondary);margin-top:0">${esc(club.description)}</p>
      <div class="surface-card" style="margin:20px 0">
        <div class="capacity-meter">
          <div style="display:flex;justify-content:space-between;align-items:baseline">
            <span class="mono" style="font-size:0.74rem;text-transform:uppercase;color:var(--ink-muted)">Enrolment</span>
            <span class="mono">${club.memberCount} / ${club.capacity} seats (${pct}%)</span>
          </div>
          <div class="meter-track"><div class="meter-fill" style="width:${pct}%"></div></div>
        </div>
        ${member ? `
          <div style="margin-top:16px;display:flex;gap:10px;align-items:center;flex-wrap:wrap">
            ${joined
              ? `<span class="badge badge-open"><span class="status-dot"></span>Member</span>
                 <button type="button" class="btn-danger btn-sm" data-action="leave-club" data-id="${esc(club.id)}">Leave Club</button>`
              : memberExpired
                ? '<button type="button" disabled title="Renew your membership to join societies">Membership Expired</button>'
                : full
                  ? '<button type="button" disabled>Club Full</button>'
                  : `<button type="button" data-action="join-club" data-id="${esc(club.id)}">Join Society</button>`}
          </div>
        ` : ''}
      </div>

      ${isAdmin() ? `
        <div class="section-heading">
          <h2>Enrolled Members</h2>
          <span class="mono muted" style="font-size:0.78rem">${enrolledMembers.length} enrolled</span>
        </div>
        ${enrolledMembers.length ? `
          <div class="surface-card" style="padding:12px 16px;margin-bottom:20px">
            ${enrolledMembers.map((em) => `
              <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid var(--rule)">
                <div>
                  <strong style="color:var(--navy)">${esc(em.name)}</strong>
                  <span class="mono muted" style="font-size:0.75rem;margin-left:6px">${esc(em.id)}</span>
                </div>
                <button type="button" class="btn-danger btn-sm" data-action="remove-club-member" data-club="${esc(club.id)}" data-member="${esc(em.id)}">Remove</button>
              </div>
            `).join('')}
          </div>
        ` : '<p class="muted" style="margin-bottom:20px">No members currently enrolled in this society.</p>'}
      ` : ''}

      <div class="section-heading">
        <h2>Hosted Events</h2>
        <span class="mono muted" style="font-size:0.78rem">${hostedEvents.length} total</span>
      </div>
      ${hostedEvents.length ? hostedEvents.map((ev) => `
        <div class="surface-card" style="padding:16px;margin-bottom:12px">
          <div class="mono" style="font-size:0.74rem;color:var(--gold)">${esc(ev.date)} · +${ev.points} PTS ${ev.date < today ? '· COMPLETED' : ''}</div>
          <strong style="display:block;margin:4px 0;color:var(--navy)">${esc(ev.name)}</strong>
          <div class="muted" style="font-size:0.83rem">${esc(ev.location)} · ${ev.regCount}/${ev.capacity} registered</div>
        </div>
      `).join('') : '<p class="muted">No events scheduled by this society yet.</p>'}
    `;

    const wasHidden = els.drawer.hidden;
    els.drawerBackdrop.hidden = false;
    els.drawer.hidden = false;
    document.body.classList.add('drawer-open');
    if (wasHidden && els.drawerCloseBtn) {
      els.drawerCloseBtn.focus();
    }
  }

  function closeDrawer() {
    const wasOpen = !els.drawer.hidden;
    els.drawerBackdrop.hidden = true;
    els.drawer.hidden = true;
    openDrawerClubId = null;
    document.body.classList.remove('drawer-open');
    if (wasOpen && lastDrawerTrigger && document.contains(lastDrawerTrigger)) {
      lastDrawerTrigger.focus();
    }
    lastDrawerTrigger = null;
  }

  // ---------- Views: Login ----------

  function renderLogin() {
    const totalUpcoming = store.events.filter((e) => e.date >= Data.todayIso()).length;
    const locked = uiState.loginAttempts >= 3;
    const isSignup = uiState.authMode === 'signup';
    const demoAccounts = [
      { user: 'student', pin: '1234', tag: 'Gold' },
      { user: 'aisyah', pin: '2345', tag: 'Expiring' },
      { user: 'weijian', pin: '3456', tag: 'Bronze' },
      { user: 'arjun', pin: '5678', tag: 'Expired' },
      { user: 'admin', pin: '4321', tag: 'Officer' }
    ];

    return `
      <section class="login-spread">
        <div class="login-editorial">
          <div class="login-brand-lockup">
            <span class="login-logo">
              <img src="assets/clubhub-logo.png" alt="ClubHub collegiate crest" width="54" height="54">
            </span>
            <div class="login-brand-meta">
              <span class="login-brand-name">ClubHub</span>
              <span class="kicker">Universiti Malaya · Edition 2026</span>
            </div>
          </div>
          <h1>The Campus Society <em>Almanac</em> &amp; Ledger</h1>
          <p class="login-lead">
            Discover student organisations, RSVP for faculty events, collect loyalty tier points,
            and manage campus club operations — paired with the WIX1002 Java console core.
          </p>
          <div class="almanac-ledger">
            <div class="ledger-item">
              <span class="ledger-value">${String(store.clubs.length).padStart(2, '0')}</span>
              <span class="ledger-label">Active Societies</span>
            </div>
            <div class="ledger-item">
              <span class="ledger-value">${String(totalUpcoming).padStart(2, '0')}</span>
              <span class="ledger-label">Upcoming Events</span>
            </div>
            <div class="ledger-item">
              <span class="ledger-value">${String(store.members.length).padStart(2, '0')}</span>
              <span class="ledger-label">Enrolled Members</span>
            </div>
          </div>
          <div class="sdg-strip">
            <span class="sdg-tag">SDG 4 · Quality Education</span>
            <span class="sdg-tag">SDG 11 · Sustainable Communities</span>
          </div>
        </div>

        <div class="login-card">
          <div class="auth-tabs" role="tablist" aria-label="Authentication mode">
            <button type="button" role="tab" aria-selected="${!isSignup}" class="${!isSignup ? 'btn-sm' : 'btn-outline btn-sm'}" data-action="auth-mode" data-id="login">Sign In</button>
            <button type="button" role="tab" aria-selected="${isSignup}" class="${isSignup ? 'btn-sm' : 'btn-outline btn-sm'}" data-action="auth-mode" data-id="signup">Create Account</button>
          </div>
          ${isSignup ? `
            <span class="kicker">New Student Registration</span>
            <h2>Join ClubHub</h2>
            <p class="subtitle">Register with your UM SiswaMail to get an instant digital member pass.</p>
            <form id="signupForm" novalidate>
              <div class="field">
                <label class="field-label" for="signupFullName">
                  <span>Full Name</span>
                  <span class="field-hint">As on student card</span>
                </label>
                <div class="input-wrap">
                  <span class="input-icon">${ICONS.user}</span>
                  <input id="signupFullName" name="fullName" type="text" class="input-with-icon" autocomplete="name" placeholder="e.g. Siti Nurhaliza" maxlength="60" required>
                </div>
              </div>
              <div class="field">
                <label class="field-label" for="signupEmail">
                  <span>UM Student Email</span>
                  <span class="field-hint">@siswa.um.edu.my</span>
                </label>
                <div class="input-wrap">
                  <span class="input-icon">${ICONS.mail}</span>
                  <input id="signupEmail" name="email" type="email" class="input-with-icon" autocomplete="email" placeholder="yourname@siswa.um.edu.my" required>
                </div>
              </div>
              <div class="field">
                <label class="field-label" for="signupUsername">
                  <span>Username</span>
                  <span class="field-hint">3-20 letters, digits, or _</span>
                </label>
                <div class="input-wrap">
                  <span class="input-icon">${ICONS.user}</span>
                  <input id="signupUsername" name="signupUser" type="text" class="input-with-icon" autocomplete="username" placeholder="e.g. sitinur" maxlength="20" required>
                </div>
              </div>
              <div class="field">
                <label class="field-label" for="signupPin">
                  <span>4-Digit PIN</span>
                  <span class="field-hint">Avoid 1111 / 0000</span>
                </label>
                ${renderPinControl({
                  id: 'signupPin',
                  name: 'signupPin',
                  placeholder: 'Choose 4-digit PIN',
                  autocomplete: 'new-password',
                  maxlength: 4,
                  required: true
                })}
              </div>
              <div class="field">
                <label class="field-label" for="signupPinConfirm">
                  <span>Confirm PIN</span>
                  <span class="field-hint">Re-enter 4 digits</span>
                </label>
                ${renderPinControl({
                  id: 'signupPinConfirm',
                  name: 'signupPinConfirm',
                  placeholder: 'Confirm 4-digit PIN',
                  autocomplete: 'new-password',
                  maxlength: 4,
                  required: true
                })}
              </div>
              <p class="auth-hint">New members start at Bronze tier with a 12-month membership. On this web demo, accounts are stored in this browser.</p>
              <button type="submit" style="width:100%;margin-top:6px">Create Account</button>
              <p id="signupError" class="form-error" role="alert"></p>
            </form>
          ` : `
            <span class="kicker">Member &amp; Officer Access</span>
            <h2>Sign in to ClubHub</h2>
            <p class="subtitle">Sign in with your ClubHub username and PIN (3-attempt guard).</p>
            <form id="loginForm" novalidate>
              <div class="field">
                <label class="field-label" for="loginUsername">
                  <span>Username</span>
                  <span class="field-hint">Student or Officer</span>
                </label>
                <div class="input-wrap">
                  <span class="input-icon">${ICONS.user}</span>
                  <input id="loginUsername" name="username" type="text" class="input-with-icon" autocomplete="username" placeholder="e.g. student or admin" ${locked ? 'disabled' : ''} required>
                </div>
              </div>
              <div class="field">
                <label class="field-label" for="loginPin">
                  <span>PIN</span>
                  <span class="field-hint">4-digit code</span>
                </label>
                ${renderPinControl({
                  id: 'loginPin',
                  name: 'pin',
                  placeholder: 'Enter 4-digit PIN',
                  disabled: locked,
                  autocomplete: 'current-password',
                  maxlength: 4,
                  required: true
                })}
              </div>
              <button type="submit" style="width:100%;margin-top:6px" ${locked ? 'disabled' : ''}>Enter Portal</button>
              <p id="loginError" class="form-error" role="alert">${locked ? 'Maximum 3 login attempts reached. Use Reset Demo below to unlock.' : ''}</p>
            </form>
            <div class="auth-switch">
              <button type="button" class="btn-ghost btn-sm" data-action="auth-mode" data-id="signup">New to ClubHub? Create an account</button>
            </div>

            <div class="demo-pills">
              <div class="demo-pills-header">
                <span class="demo-pills-title">Quick-fill demo accounts</span>
                <button type="button" class="btn-ghost btn-sm" data-action="reset-demo" style="padding:4px 9px;font-size:0.72rem">Reset Demo</button>
              </div>
              <div class="demo-pill-row">
                ${demoAccounts.map((acc) => `
                  <button
                    type="button"
                    class="demo-pill ${uiState.selectedDemoUser === acc.user ? 'is-selected' : ''}"
                    data-action="fill-login"
                    data-user="${esc(acc.user)}"
                    data-pin="${esc(acc.pin)}"
                    ${locked ? 'disabled title="Reset Demo to unlock login"' : ''}
                  >
                    <span>${esc(acc.user)} / ${esc(acc.pin)}</span>
                    <span class="demo-pill-tag">${esc(acc.tag)}</span>
                  </button>
                `).join('')}
              </div>
            </div>
          `}
        </div>
      </section>
    `;
  }

  // ---------- Views: Student ----------

  function renderMemberPassCard(member) {
    const tier = Data.getTier(member.points);
    const prog = Data.getTierProgress(member.points);
    const st = Data.memberStatus(member);
    return `
      <article class="member-pass">
        <div class="pass-top">
          <div class="pass-brand">
            <span class="pass-crest">
              <img src="assets/clubhub-logo.png" alt="" width="28" height="28" aria-hidden="true">
            </span>
            <span class="pass-org">Universiti Malaya · ClubHub</span>
          </div>
          <span class="pass-tier">${esc(tier)} Tier</span>
        </div>
        <h2 class="pass-name">${esc(member.name)}</h2>
        <p class="pass-email">${esc(member.email)}</p>
        <div class="pass-meta-grid">
          <div>
            <span class="pass-label">Member ID</span>
            <span class="pass-value">${esc(member.id)}</span>
          </div>
          <div>
            <span class="pass-label">Loyalty Pts</span>
            <span class="pass-value">${member.points} pts</span>
          </div>
          <div>
            <span class="pass-label">Valid Thru</span>
            <span class="pass-value">${esc(member.expiry)}</span>
          </div>
        </div>
        <div class="pass-progress">
          <div class="pass-progress-label">
            <span>Status: ${esc(st)}</span>
            <span>${esc(prog.note)}</span>
          </div>
          <div class="pass-track"><div style="width:${prog.percent}%"></div></div>
        </div>
      </article>
    `;
  }

  function renderStudentOverview() {
    const m = currentMember();
    if (!m) return '<p class="muted">No member profile is linked to this account.</p>';
    const today = Data.todayIso();
    const status = Data.memberStatus(m);
    const allMyEvents = store.registrations
      .filter((r) => r.memberId === m.id)
      .map((r) => store.events.find((e) => e.id === r.eventId))
      .filter(Boolean)
      .sort((a, b) => a.date.localeCompare(b.date));
    const upcomingEvents = allMyEvents.filter((e) => e.date >= today);
    const myClubs = store.memberships
      .filter((x) => x.memberId === m.id)
      .map((x) => store.clubs.find((c) => c.id === x.clubId))
      .filter(Boolean);

    return `
      <div class="page-header">
        <div>
          <span class="kicker">Student Portal · ${esc(today)}</span>
          <h1 class="page-title">Welcome back, ${esc(m.name)}</h1>
          <p class="page-subtitle">You hold ${myClubs.length} active club membership(s) and ${upcomingEvents.length} upcoming event RSVP(s).</p>
        </div>
        <a class="btn" href="#clubs">Explore Club Index &rarr;</a>
      </div>

      ${status === 'EXPIRED' ? `
        <div class="editorial-banner is-danger">
          <div>
            <strong>Membership Expired (${esc(m.expiry)}):</strong> Ask a ClubHub officer at the Operations Desk to renew your membership (+1 year) before joining new clubs or RSVPing for events.
          </div>
        </div>
      ` : status === 'EXPIRING SOON' ? `
        <div class="editorial-banner">
          <div>
            <strong>Renewal Reminder:</strong> Your membership expires soon on <code>${esc(m.expiry)}</code>. Contact an officer to extend it by +1 year.
          </div>
        </div>
      ` : ''}

      <div class="overview-grid">
        <div>
          <div class="section-heading">
            <h2>Your Upcoming Schedule</h2>
            <a href="#events" class="mono" style="font-size:0.78rem">Full agenda &rarr;</a>
          </div>
          ${upcomingEvents.length ? `
            <div class="agenda-list">
              ${upcomingEvents.map((ev) => {
                const stamp = formatDateStamp(ev.date);
                const checked = hasAttended(m.id, ev.id);
                return `
                  <article class="agenda-card">
                    <div class="date-stamp">
                      <span class="date-month">${stamp.month}</span>
                      <span class="date-day">${stamp.day}</span>
                    </div>
                    <div>
                      <h3 class="agenda-title">${esc(ev.name)}</h3>
                      <div class="agenda-meta">
                        <span>${esc(ev.location)}</span>
                        <span class="badge badge-gold">+${ev.points} pts</span>
                      </div>
                    </div>
                    <div class="agenda-actions">
                      ${checked
                        ? '<span class="badge badge-open"><span class="status-dot"></span>Checked In</span>'
                        : `<span class="badge badge-neutral">RSVP Confirmed</span>
                           <button type="button" class="btn-ghost btn-sm" data-action="cancel-rsvp" data-id="${esc(ev.id)}">Cancel RSVP</button>`}
                    </div>
                  </article>
                `;
              }).join('')}
            </div>
          ` : '<div class="surface-card"><p class="muted" style="margin:0">No upcoming event RSVPs yet. Browse the Event Agenda to reserve a seat.</p></div>'}

          <div class="quick-actions">
            <a class="quick-link" href="#clubs">
              <strong>Club Index</strong>
              <span>Browse ${store.clubs.length} campus societies</span>
            </a>
            <a class="quick-link" href="#advisor">
              <strong>AI Advisor</strong>
              <span>Match clubs to your interests</span>
            </a>
            <a class="quick-link" href="#pass">
              <strong>Member Pass</strong>
              <span>ID ${esc(m.id)} &amp; check-in history</span>
            </a>
          </div>
        </div>

        <div>
          <div class="section-heading">
            <h2>Digital Pass</h2>
            <a href="#pass" class="mono" style="font-size:0.78rem">Details &rarr;</a>
          </div>
          ${renderMemberPassCard(m)}
        </div>
      </div>
    `;
  }

  function getFilteredClubs() {
    const q = uiState.clubQuery.trim().toLowerCase();
    return store.clubs.filter((c) => {
      const catOk = uiState.clubCategory === 'All' || c.category === uiState.clubCategory;
      const textOk = !q || `${c.name} ${c.category} ${c.description}`.toLowerCase().includes(q);
      return catOk && textOk;
    });
  }

  function renderClubIndexRows(filtered) {
    const m = currentMember();
    const expired = m ? m.expiry < Data.todayIso() : false;
    if (!filtered.length) {
      return '<div class="surface-card" style="margin-top:16px"><p class="muted" style="margin:0">No societies match that filter.</p></div>';
    }
    return `
      <ul class="editorial-index">
        ${filtered.map((club) => {
          const joined = m ? isMemberOf(m.id, club.id) : false;
          const full = club.memberCount >= club.capacity;
          const pct = club.capacity ? Math.min(100, Math.round((club.memberCount / club.capacity) * 100)) : 0;
          return `
            <li class="index-row">
              <span class="index-num">${esc(club.id)}</span>
              <div>
                <button type="button" class="index-title-btn" data-action="open-club" data-id="${esc(club.id)}">${esc(club.name)}</button>
                <p class="index-blurb">${esc(club.description)}</p>
              </div>
              <div><span class="badge badge-neutral">${esc(club.category)}</span></div>
              <div class="capacity-meter">
                <span class="mono">${club.memberCount} / ${club.capacity}</span>
                <div class="meter-track"><div class="meter-fill" style="width:${pct}%"></div></div>
              </div>
              <div class="index-action">
                ${joined
                  ? '<span class="badge badge-open"><span class="status-dot"></span>Joined</span>'
                  : expired
                    ? '<button type="button" class="btn-sm" disabled title="Renew membership to join">Expired</button>'
                    : full
                      ? '<button type="button" class="btn-sm" disabled>Full</button>'
                      : `<button type="button" class="btn-sm" data-action="join-club" data-id="${esc(club.id)}">Join Club</button>`}
              </div>
            </li>
          `;
        }).join('')}
      </ul>
    `;
  }

  function renderClubIndex() {
    const categories = ['All', ...new Set(store.clubs.map((c) => c.category))];
    if (!categories.includes(uiState.clubCategory)) {
      uiState.clubCategory = 'All';
    }
    const filtered = getFilteredClubs();

    return `
      <div class="page-header">
        <div>
          <span class="kicker">Directory of Student Organisations</span>
          <h1 class="page-title">Campus Club Index</h1>
          <p class="page-subtitle">Click any society title to inspect hosted events and enrolment details.</p>
        </div>
        <span id="clubResultCount" class="mono muted" style="font-size:0.82rem">${filtered.length} of ${store.clubs.length} societies shown</span>
      </div>

      <div class="filter-bar">
        <div class="command-search">
          ${renderSearchControl({
            id: 'clubSearchInput',
            value: uiState.clubQuery,
            placeholder: 'Filter by club, category, or interest...',
            ariaLabel: 'Filter societies'
          })}
        </div>
        <div class="category-links" role="tablist" aria-label="Filter by category">
          ${categories.map((cat) => `
            <button type="button" role="tab" aria-selected="${uiState.clubCategory === cat ? 'true' : 'false'}" class="cat-link ${uiState.clubCategory === cat ? 'active' : ''}" data-action="set-category" data-id="${esc(cat)}">${esc(cat)}</button>
          `).join('')}
        </div>
      </div>

      <div id="clubIndexResults">
        ${renderClubIndexRows(filtered)}
      </div>
    `;
  }

  function renderEventCard(ev, m, today) {
    const club = store.clubs.find((c) => c.id === ev.clubId);
    const stamp = formatDateStamp(ev.date);
    const rsvped = m ? isRegistered(m.id, ev.id) : false;
    const checked = m ? hasAttended(m.id, ev.id) : false;
    const expired = m ? m.expiry < today : false;
    const isPast = ev.date < today;
    const full = ev.regCount >= ev.capacity;
    const pct = ev.capacity ? Math.min(100, Math.round((ev.regCount / ev.capacity) * 100)) : 0;

    let actionHtml = '';
    if (checked) {
      actionHtml = '<span class="badge badge-open"><span class="status-dot"></span>Checked In</span>';
    } else if (rsvped) {
      actionHtml = isPast
        ? '<span class="badge badge-neutral">Registered</span>'
        : `<span class="badge badge-open"><span class="status-dot"></span>Going &check;</span>
           <button type="button" class="btn-ghost btn-sm" data-action="cancel-rsvp" data-id="${esc(ev.id)}">Cancel RSVP</button>`;
    } else if (isPast) {
      actionHtml = '<button type="button" class="btn-sm" disabled>Event Ended</button>';
    } else if (expired) {
      actionHtml = '<button type="button" class="btn-sm" disabled title="Renew membership to RSVP">Expired</button>';
    } else if (full) {
      actionHtml = '<button type="button" class="btn-sm" disabled>Event Full</button>';
    } else {
      actionHtml = `<button type="button" class="btn-sm" data-action="rsvp-event" data-id="${esc(ev.id)}">RSVP Seat</button>`;
    }

    return `
      <article class="agenda-card">
        <div class="date-stamp">
          <span class="date-month">${stamp.month}</span>
          <span class="date-day">${stamp.day}</span>
        </div>
        <div>
          <h3 class="agenda-title">${esc(ev.name)}</h3>
          <div class="agenda-meta">
            <span><strong>${esc(club ? club.name : 'Campus Club')}</strong></span>
            <span>${esc(ev.location)}</span>
            <span class="badge badge-gold">+${ev.points} pts</span>
          </div>
          <div class="capacity-meter" style="max-width:220px;margin-top:10px">
            <span class="mono">${ev.regCount} / ${ev.capacity} registered</span>
            <div class="meter-track"><div class="meter-fill gold" style="width:${pct}%"></div></div>
          </div>
        </div>
        <div class="agenda-actions">
          ${actionHtml}
        </div>
      </article>
    `;
  }

  function renderEventAgenda() {
    const m = currentMember();
    const today = Data.todayIso();
    const sorted = [...store.events].sort((a, b) => a.date.localeCompare(b.date));
    const upcoming = sorted.filter((e) => e.date >= today);
    const past = sorted.filter((e) => e.date < today).reverse();

    return `
      <div class="page-header">
        <div>
          <span class="kicker">Campus Calendar · Semester 1</span>
          <h1 class="page-title">Event Agenda</h1>
          <p class="page-subtitle">Reserve seats for upcoming club events and earn loyalty points upon verified check-in.</p>
        </div>
        <span class="mono muted" style="font-size:0.82rem">${upcoming.length} upcoming · ${past.length} past</span>
      </div>

      <div class="section-heading">
        <h2>Upcoming Campus Events</h2>
        <span class="mono muted" style="font-size:0.78rem">${upcoming.length} open for RSVP</span>
      </div>
      ${upcoming.length ? `
        <div class="agenda-list">
          ${upcoming.map((ev) => renderEventCard(ev, m, today)).join('')}
        </div>
      ` : '<div class="surface-card"><p class="muted" style="margin:0">No upcoming events scheduled right now.</p></div>'}

      ${past.length ? `
        <div class="section-heading" style="margin-top:32px">
          <h2>Recent Completed Events</h2>
          <span class="mono muted" style="font-size:0.78rem">${past.length} archived</span>
        </div>
        <div class="agenda-list">
          ${past.map((ev) => renderEventCard(ev, m, today)).join('')}
        </div>
      ` : ''}
    `;
  }

  function formatAiCounter(text) {
    const len = String(text || '').trim().length;
    const words = String(text || '').trim().split(/\s+/).filter(Boolean).length;
    if (!len) return 'Enter keywords or pick a preset below';
    return `${len} chars · ${words} word${words === 1 ? '' : 's'}`;
  }

  function renderAiAdvisor() {
    const m = currentMember();
    const expired = m ? m.expiry < Data.todayIso() : false;
    const hasCustomQuery = Boolean(uiState.aiResults && uiState.aiSubmittedPrompt);
    const results = hasCustomQuery
      ? uiState.aiResults
      : Data.recommendClubs(store, m ? m.id : '', '');

    return `
      <div class="page-header">
        <div>
          <span class="kicker">AI Club Advisor · AIHelper Contract</span>
          <h1 class="page-title">Find Your Campus Community</h1>
          <p class="page-subtitle">Describe your interests to discover societies that fit your academic and co-curricular goals.</p>
        </div>
      </div>

      <div class="editorial-banner">
        <div>
          <strong>Offline Web Fallback Active:</strong> Live ILMUCode API requests execute in the Java console application through
          <code>AIHelper.ask(String)</code> using <code>config.txt</code>. When offline or in this static web companion,
          ClubHub runs its deterministic keyword-matched fallback and appends every reply to the log mirror below.
        </div>
      </div>

      <section class="surface-card">
        <form id="aiAdvisorForm" novalidate>
          <div class="field">
            <label class="field-label" for="aiInterestInput">
              <span>What skills, hobbies, or impact areas interest you?</span>
              <span class="field-hint">Keyword-scored matching</span>
            </label>
            <textarea id="aiInterestInput" name="interest" placeholder="e.g. I enjoy coding, AI, hackathons, and climate sustainability initiatives..." required>${esc(uiState.aiDraft)}</textarea>
            <div class="textarea-footer">
              <span id="aiCharCount">${esc(formatAiCounter(uiState.aiDraft))}</span>
              <span>No '|' character</span>
            </div>
          </div>
          <div class="prompt-chips">
            <button type="button" class="chip-btn" data-action="ai-chip" data-text="hackathons, coding, AI, and software systems">Coding &amp; Hackathons</button>
            <button type="button" class="chip-btn" data-action="ai-chip" data-text="sustainability, zero-waste, and SDG community impact">Sustainability &amp; SDG</button>
            <button type="button" class="chip-btn" data-action="ai-chip" data-text="chess strategy and competitive tournaments">Strategy &amp; Chess</button>
            <button type="button" class="chip-btn" data-action="ai-chip" data-text="photography, zines, printmaking, and live music">Arts &amp; Music</button>
          </div>
          <div class="form-actions" style="margin-top:4px">
            <button type="submit">Generate Recommendations</button>
            ${hasCustomQuery ? '<button type="button" class="btn-ghost btn-sm" data-action="clear-ai">Reset Query</button>' : ''}
          </div>
          <p class="form-error" role="alert"></p>
        </form>

        <div class="section-heading" style="margin-top:22px;margin-bottom:4px">
          <h2 style="font-size:1.3rem">${hasCustomQuery ? 'Recommended Matches' : 'Suggested Open Societies'}</h2>
          <span class="mono muted" style="font-size:0.75rem">${hasCustomQuery ? `Query: "${esc(uiState.aiSubmittedPrompt)}"` : 'Enter your interests above for tailored scoring'}</span>
        </div>

        <div class="rec-grid">
          ${results.map((item, idx) => {
            const joinedNow = m ? isMemberOf(m.id, item.club.id) : item.alreadyJoined;
            const full = item.club.memberCount >= item.club.capacity;
            return `
              <article class="rec-card">
                <div>
                  <span class="mono" style="font-size:0.72rem;color:var(--gold)">${hasCustomQuery ? `MATCH 0${idx + 1}` : `SUGGESTED 0${idx + 1}`} · ${esc(item.club.category)}</span>
                  <h3>${esc(item.club.name)}</h3>
                  <p style="margin:0;font-size:0.86rem;color:var(--ink-secondary)">${esc(item.reason)}</p>
                </div>
                <div style="display:flex;justify-content:space-between;align-items:center;padding-top:10px;border-top:1px solid var(--rule)">
                  <span class="mono muted" style="font-size:0.76rem">${item.club.memberCount}/${item.club.capacity} seats</span>
                  ${joinedNow
                    ? '<span class="badge badge-open">Joined</span>'
                    : expired
                      ? '<button type="button" class="btn-sm" disabled>Expired</button>'
                      : full
                        ? '<button type="button" class="btn-sm" disabled>Full</button>'
                        : `<button type="button" class="btn-sm" data-action="join-club" data-id="${esc(item.club.id)}">Join</button>`}
                </div>
              </article>
            `;
          }).join('')}
        </div>
      </section>

      <section class="surface-card">
        <div class="section-heading">
          <h2>AI Interaction Log Mirror (<span class="mono" style="font-size:0.95rem">data/ai_log.txt</span>)</h2>
          <span class="mono muted" style="font-size:0.78rem">${store.aiLogs.length} entries</span>
        </div>
        <pre class="log-box">${esc(store.aiLogs.join('\n'))}</pre>
      </section>
    `;
  }

  function renderMemberPassPage() {
    const m = currentMember();
    if (!m) return '<p class="muted">No member profile is linked to this account.</p>';
    const myClubs = store.memberships
      .filter((x) => x.memberId === m.id)
      .map((x) => store.clubs.find((c) => c.id === x.clubId))
      .filter(Boolean);
    const myAttendance = store.attendance.filter((a) => a.memberId === m.id);

    return `
      <div class="page-header">
        <div>
          <span class="kicker">Digital Credential &amp; Ledger</span>
          <h1 class="page-title">Member Pass</h1>
          <p class="page-subtitle">Present your Member ID (<span class="mono">${esc(m.id)}</span>) at club events for officer check-in and loyalty points.</p>
        </div>
      </div>

      <div class="pass-grid">
        <div>
          ${renderMemberPassCard(m)}
        </div>

        <div>
          <section class="surface-card">
            <div class="section-heading">
              <h2>Active Club Memberships</h2>
              <span class="mono muted" style="font-size:0.78rem">${myClubs.length} clubs</span>
            </div>
            ${myClubs.length ? `
              <div class="table-scroll">
                <table>
                  <thead><tr><th>ID</th><th>Society</th><th>Category</th><th>Action</th></tr></thead>
                  <tbody>
                    ${myClubs.map((c) => `
                      <tr>
                        <td class="mono">${esc(c.id)}</td>
                        <td><strong>${esc(c.name)}</strong></td>
                        <td><span class="badge badge-neutral">${esc(c.category)}</span></td>
                        <td><button type="button" class="btn-danger btn-sm" data-action="leave-club" data-id="${esc(c.id)}">Leave</button></td>
                      </tr>
                    `).join('')}
                  </tbody>
                </table>
              </div>
            ` : '<p class="muted" style="margin:0">You have not joined any societies yet.</p>'}
          </section>

          <section class="surface-card">
            <div class="section-heading">
              <h2>Verified Attendance History</h2>
              <span class="mono muted" style="font-size:0.78rem">${myAttendance.length} check-ins</span>
            </div>
            ${myAttendance.length ? `
              <div class="table-scroll">
                <table>
                  <thead><tr><th>Date</th><th>Event</th><th>Points Earned</th></tr></thead>
                  <tbody>
                    ${myAttendance.map((a) => {
                      const ev = store.events.find((e) => e.id === a.eventId);
                      return `
                        <tr>
                          <td class="mono">${esc(a.date)}</td>
                          <td>${esc(ev ? ev.name : a.eventId)}</td>
                          <td><span class="badge badge-gold">+${ev ? ev.points : 0} pts</span></td>
                        </tr>
                      `;
                    }).join('')}
                  </tbody>
                </table>
              </div>
            ` : '<p class="muted" style="margin:0">No verified event check-ins recorded yet.</p>'}
          </section>
        </div>
      </div>
    `;
  }

  // ---------- Views: Admin Operations Desk ----------

  function renderAdminDesk() {
    const today = Data.todayIso();
    const cutoff = Data.plusDaysIso(30);
    const expired = store.members.filter((m) => m.expiry < today);
    const expiringSoon = store.members.filter((m) => m.expiry >= today && m.expiry <= cutoff);
    const upcomingCount = store.events.filter((e) => e.date >= today).length;
    const totalPoints = store.members.reduce((sum, m) => sum + m.points, 0);
    const insights = Data.buildAdminInsights(store);
    const flagged = [...expired, ...expiringSoon];

    return `
      <div class="page-header">
        <div>
          <span class="kicker">Officer Workspace · ${esc(today)}</span>
          <h1 class="page-title">Operations Desk</h1>
          <p class="page-subtitle">Monitor membership health, society enrolment, event check-ins, and archival text reports.</p>
        </div>
        <div class="row-actions">
          <a class="btn" href="#events-admin">Run Event Check-in</a>
          <a class="btn btn-outline" href="#reports">Export Reports</a>
        </div>
      </div>

      <section class="kpi-strip">
        <div class="kpi-cell">
          <span class="kpi-label">Members</span>
          <span class="kpi-val">${store.members.length}</span>
          <span class="kpi-note">${expired.length} expired · ${expiringSoon.length} due soon</span>
        </div>
        <div class="kpi-cell">
          <span class="kpi-label">Clubs</span>
          <span class="kpi-val">${store.clubs.length}</span>
          <span class="kpi-note">${store.memberships.length} total memberships</span>
        </div>
        <div class="kpi-cell">
          <span class="kpi-label">Events</span>
          <span class="kpi-val">${store.events.length}</span>
          <span class="kpi-note">${upcomingCount} upcoming · ${store.registrations.length} RSVPs</span>
        </div>
        <div class="kpi-cell">
          <span class="kpi-label">Check-ins</span>
          <span class="kpi-val">${store.attendance.length}</span>
          <span class="kpi-note">Verified attendance</span>
        </div>
        <div class="kpi-cell">
          <span class="kpi-label">Loyalty Pool</span>
          <span class="kpi-val">${totalPoints}</span>
          <span class="kpi-note">Combined member pts</span>
        </div>
      </section>

      <div class="split-two">
        <section class="surface-card">
          <div class="section-heading">
            <h2>Renewals Attention Queue</h2>
            <span class="mono muted" style="font-size:0.78rem">${flagged.length} flagged</span>
          </div>
          ${flagged.length ? `
            <div class="table-scroll">
              <table>
                <thead><tr><th>Member</th><th>Expiry</th><th>Status</th><th>Action</th></tr></thead>
                <tbody>
                  ${flagged.map((m) => `
                    <tr>
                      <td><strong>${esc(m.name)}</strong><div class="mono muted" style="font-size:0.74rem">${esc(m.id)}</div></td>
                      <td class="mono">${esc(m.expiry)}</td>
                      <td>${statusBadge(Data.memberStatus(m))}</td>
                      <td><button type="button" class="btn-outline btn-sm" data-action="renew-member" data-id="${esc(m.id)}">Renew +1y</button></td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          ` : '<p class="muted" style="margin:0">All memberships are valid beyond the next 30 days.</p>'}
        </section>

        <section class="surface-card">
          <div class="section-heading">
            <h2>AI Operations Insights</h2>
            <span class="badge badge-gold">Local Fallback</span>
          </div>
          <p class="muted" style="margin-top:0;font-size:0.85rem">
            Mirrors the Admin AI Engagement Advisor in Java (<code>AIHelper.ask(prompt)</code> with automatic fallback).
          </p>
          <ul style="padding-left:18px;margin:14px 0 0;display:flex;flex-direction:column;gap:10px;color:var(--ink-secondary)">
            ${insights.map((line) => `<li>${esc(line)}</li>`).join('')}
          </ul>
        </section>
      </div>
    `;
  }

  function getFilteredMembers() {
    const q = uiState.memberQuery.trim().toLowerCase();
    return store.members.filter((m) =>
      !q || `${m.id} ${m.name} ${m.email}`.toLowerCase().includes(q)
    );
  }

  function renderAdminMemberRows(list) {
    if (!list.length) {
      return '<tr><td colspan="8" class="empty-cell">No member records match your search.</td></tr>';
    }
    return list.map((m) => {
      const linkedUser = store.users.find((u) => u.memberId === m.id);
      return `
        <tr>
          <td class="mono">${esc(m.id)}</td>
          <td><strong>${esc(m.name)}</strong></td>
          <td class="muted">${esc(m.email)}</td>
          <td class="mono muted">${esc(linkedUser ? linkedUser.username : '—')}</td>
          <td class="mono">${m.points} · ${esc(Data.getTier(m.points))}</td>
          <td class="mono">${esc(m.expiry)}</td>
          <td>${statusBadge(Data.memberStatus(m))}</td>
          <td>
            <div class="row-actions">
              <button type="button" class="btn-outline btn-sm" data-action="edit-member" data-id="${esc(m.id)}">Edit</button>
              <button type="button" class="btn-outline btn-sm" data-action="renew-member" data-id="${esc(m.id)}">Renew</button>
              <button type="button" class="btn-danger btn-sm" data-action="delete-member" data-id="${esc(m.id)}">Delete</button>
            </div>
          </td>
        </tr>
      `;
    }).join('');
  }

  function renderAdminMembers() {
    const editing = uiState.editingMemberId
      ? store.members.find((m) => m.id === uiState.editingMemberId)
      : null;
    if (uiState.editingMemberId && !editing) {
      uiState.editingMemberId = null;
    }
    const list = getFilteredMembers();
    const defaultExpiry = Data.addOneYearIso(Data.todayIso());

    return `
      <div class="page-header">
        <div>
          <span class="kicker">Admin · Member Ledger</span>
          <h1 class="page-title">Manage Members</h1>
          <p class="page-subtitle">Add, update, renew (+1 year), or cascade-delete student member records.</p>
        </div>
      </div>

      <section class="surface-card">
        <div class="section-heading">
          <h2>${editing ? `Edit Member ${esc(editing.id)}` : 'Add New Member'}</h2>
          ${editing ? '<button type="button" class="btn-ghost btn-sm" data-action="cancel-edit-member">Cancel Edit</button>' : ''}
        </div>
        <form id="memberForm" novalidate>
          <input type="hidden" name="memberId" value="${esc(editing ? editing.id : '')}">
          <div class="form-grid">
            <div class="field">
              <label class="field-label" for="memberName"><span>Full Name</span></label>
              <div class="input-wrap">
                <span class="input-icon">${ICONS.user}</span>
                <input id="memberName" name="name" type="text" class="input-with-icon" placeholder="e.g. Siti Hajar" value="${esc(editing ? editing.name : '')}" required>
              </div>
            </div>
            <div class="field">
              <label class="field-label" for="memberEmail"><span>Email</span></label>
              <div class="input-wrap">
                <span class="input-icon">${ICONS.mail}</span>
                <input id="memberEmail" name="email" type="email" class="input-with-icon" placeholder="name@siswa.um.edu.my" value="${esc(editing ? editing.email : '')}" required>
              </div>
            </div>
            <div class="field">
              <label class="field-label" for="memberPoints">
                <span>Loyalty Points</span>
                <span class="field-hint">Whole number</span>
              </label>
              ${renderNumberControl({
                id: 'memberPoints',
                name: 'points',
                value: editing ? editing.points : 0,
                min: 0,
                step: 1,
                buttonStep: 5,
                unit: 'pts'
              })}
            </div>
            <div class="field">
              <label class="field-label" for="memberExpiry">
                <span>Expiry Date</span>
                <span class="field-hint">YYYY-MM-DD</span>
              </label>
              <input id="memberExpiry" name="expiry" type="date" value="${esc(editing ? editing.expiry : defaultExpiry)}" required>
            </div>
            ${!editing ? `
              <div class="field">
                <label class="field-label" for="memberLoginUser">
                  <span>Login Username</span>
                  <span class="field-hint">Optional</span>
                </label>
                <div class="input-wrap">
                  <span class="input-icon">${ICONS.user}</span>
                  <input id="memberLoginUser" name="loginUser" type="text" class="input-with-icon" placeholder="e.g. hajar" autocomplete="off">
                </div>
              </div>
              <div class="field">
                <label class="field-label" for="memberLoginPin">
                  <span>Login PIN</span>
                  <span class="field-hint">4 digits</span>
                </label>
                ${renderPinControl({
                  id: 'memberLoginPin',
                  name: 'loginPin',
                  placeholder: 'e.g. 1234',
                  autocomplete: 'new-password',
                  maxlength: 4,
                  required: false
                })}
              </div>
            ` : ''}
          </div>
          <div class="form-actions">
            <button type="submit">${editing ? 'Update Member' : 'Create Member'}</button>
            ${editing ? '<button type="button" class="btn-outline" data-action="cancel-edit-member">Cancel</button>' : ''}
          </div>
          <p class="form-error" role="alert"></p>
        </form>
      </section>

      <section class="surface-card">
        <div class="filter-bar" style="border-bottom:0;padding-bottom:10px">
          <div class="command-search">
            ${renderSearchControl({
              id: 'memberSearchInput',
              value: uiState.memberQuery,
              placeholder: 'Search by ID, name, or email...',
              ariaLabel: 'Search members'
            })}
          </div>
          <span id="memberResultCount" class="mono muted" style="font-size:0.78rem">${list.length} of ${store.members.length} members</span>
        </div>
        <div class="table-scroll">
          <table>
            <thead><tr><th>ID</th><th>Name</th><th>Email</th><th>Login</th><th>Pts / Tier</th><th>Expiry</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody id="memberTableBody">
              ${renderAdminMemberRows(list)}
            </tbody>
          </table>
        </div>
      </section>
    `;
  }

  function renderAdminClubs() {
    const editing = uiState.editingClubId
      ? store.clubs.find((c) => c.id === uiState.editingClubId)
      : null;
    if (uiState.editingClubId && !editing) {
      uiState.editingClubId = null;
    }
    const categorySuggestions = [...new Set([
      ...store.clubs.map((c) => c.category),
      'Technology', 'Strategy', 'Athletics', 'Arts', 'Music', 'Sustainability', 'Academic', 'Community'
    ])];

    return `
      <div class="page-header">
        <div>
          <span class="kicker">Admin · Society Registry</span>
          <h1 class="page-title">Manage Clubs</h1>
          <p class="page-subtitle">Capacity cannot drop below current enrolled members. Click Roster to inspect or remove enrolled members.</p>
        </div>
      </div>

      <section class="surface-card">
        <div class="section-heading">
          <h2>${editing ? `Edit Society #${esc(editing.id)}` : 'Register New Club'}</h2>
          ${editing ? '<button type="button" class="btn-ghost btn-sm" data-action="cancel-edit-club">Cancel Edit</button>' : ''}
        </div>
        <form id="clubForm" novalidate>
          <input type="hidden" name="clubId" value="${esc(editing ? editing.id : '')}">
          <div class="form-grid">
            <div class="field">
              <label class="field-label" for="clubName"><span>Club Name</span></label>
              <input id="clubName" name="name" type="text" placeholder="e.g. UM Robotics Guild" value="${esc(editing ? editing.name : '')}" required>
            </div>
            <div class="field">
              <label class="field-label" for="clubCategory">
                <span>Category</span>
                <span class="field-hint">Pick or type</span>
              </label>
              <div class="input-wrap">
                <span class="input-icon">${ICONS.tag}</span>
                <input id="clubCategory" name="category" type="text" class="input-with-icon" list="clubCategoryList" placeholder="e.g. Technology, Arts" value="${esc(editing ? editing.category : '')}" required>
              </div>
              <datalist id="clubCategoryList">
                ${categorySuggestions.map((cat) => `<option value="${esc(cat)}"></option>`).join('')}
              </datalist>
            </div>
            <div class="field">
              <label class="field-label" for="clubCapacity">
                <span>Capacity</span>
                <span class="field-hint">${editing ? `Min ${Math.max(1, editing.memberCount)}` : 'Min 1'}</span>
              </label>
              ${renderNumberControl({
                id: 'clubCapacity',
                name: 'capacity',
                value: editing ? editing.capacity : 60,
                min: editing ? Math.max(1, editing.memberCount) : 1,
                step: 1,
                buttonStep: 5,
                unit: 'seats'
              })}
            </div>
          </div>
          <div class="field" style="margin-top:16px">
            <label class="field-label" for="clubDescription">
              <span>Short Description</span>
              <span class="field-hint">Shown in Club Index &amp; AI matching</span>
            </label>
            <textarea id="clubDescription" name="description" class="textarea-compact" rows="2" placeholder="Describe activities, workshops, and focus areas..." required>${esc(editing ? editing.description : '')}</textarea>
          </div>
          <div class="form-actions">
            <button type="submit">${editing ? 'Save Changes' : 'Add Club'}</button>
            ${editing ? '<button type="button" class="btn-outline" data-action="cancel-edit-club">Cancel</button>' : ''}
          </div>
          <p class="form-error" role="alert"></p>
        </form>
      </section>

      <section class="surface-card">
        <div class="table-scroll">
          <table>
            <thead><tr><th>ID</th><th>Club</th><th>Category</th><th>Enrolled</th><th>Actions</th></tr></thead>
            <tbody>
              ${store.clubs.length ? store.clubs.map((c) => `
                <tr>
                  <td class="mono">${esc(c.id)}</td>
                  <td><strong>${esc(c.name)}</strong><div class="muted" style="font-size:0.8rem">${esc(c.description)}</div></td>
                  <td><span class="badge badge-neutral">${esc(c.category)}</span></td>
                  <td class="mono">${c.memberCount} / ${c.capacity}</td>
                  <td>
                    <div class="row-actions">
                      <button type="button" class="btn-outline btn-sm" data-action="open-club" data-id="${esc(c.id)}">Roster</button>
                      <button type="button" class="btn-outline btn-sm" data-action="edit-club" data-id="${esc(c.id)}">Edit</button>
                      <button type="button" class="btn-danger btn-sm" data-action="delete-club" data-id="${esc(c.id)}">Delete</button>
                    </div>
                  </td>
                </tr>
              `).join('') : '<tr><td colspan="5" class="empty-cell">No clubs registered yet.</td></tr>'}
            </tbody>
          </table>
        </div>
      </section>
    `;
  }

  function renderAdminEvents() {
    const today = Data.todayIso();
    const editing = uiState.editingEventId
      ? store.events.find((e) => e.id === uiState.editingEventId)
      : null;
    if (uiState.editingEventId && !editing) {
      uiState.editingEventId = null;
    }
    const eligibleEvents = store.events.filter((e) => e.date <= today);
    const futureEvents = store.events.filter((e) => e.date > today);
    const activeMembers = store.members.filter((m) => m.expiry >= today);
    const expiredMembers = store.members.filter((m) => m.expiry < today);
    const canCheckIn = store.events.length > 0 && store.members.length > 0;
    const canSchedule = store.clubs.length > 0;

    const eventSelectOptions = `
      ${eligibleEvents.length ? `
        <optgroup label="Eligible for Check-in (Today / Past)">
          ${eligibleEvents.map((e) => `<option value="${esc(e.id)}">${esc(e.id)} — ${esc(e.name)} (${esc(e.date)} · +${e.points} pts)</option>`).join('')}
        </optgroup>
      ` : ''}
      ${futureEvents.length ? `
        <optgroup label="Upcoming (Not Yet Open)">
          ${futureEvents.map((e) => `<option value="${esc(e.id)}">${esc(e.id)} — ${esc(e.name)} (Opens ${esc(e.date)} · +${e.points} pts)</option>`).join('')}
        </optgroup>
      ` : ''}
    `;

    const memberSelectOptions = `
      ${activeMembers.length ? `
        <optgroup label="Active Members">
          ${activeMembers.map((m) => `<option value="${esc(m.id)}">${esc(m.id)} — ${esc(m.name)} (${Data.memberStatus(m)})</option>`).join('')}
        </optgroup>
      ` : ''}
      ${expiredMembers.length ? `
        <optgroup label="Expired Members">
          ${expiredMembers.map((m) => `<option value="${esc(m.id)}">${esc(m.id)} — ${esc(m.name)} (EXPIRED)</option>`).join('')}
        </optgroup>
      ` : ''}
    `;

    return `
      <div class="page-header">
        <div>
          <span class="kicker">Admin · Events &amp; Verification</span>
          <h1 class="page-title">Events &amp; Attendance Check-in</h1>
          <p class="page-subtitle">Check-in verifies event date arrival, active membership, prior RSVP, and duplicate guard before awarding points.</p>
        </div>
      </div>

      <div class="split-two">
        <section class="surface-card">
          <div class="section-heading">
            <h2>Verified Event Check-in</h2>
          </div>
          ${canCheckIn ? `
            <form id="checkinForm" novalidate>
              <div class="field">
                <label class="field-label" for="checkinEvent">
                  <span>Event</span>
                  <span class="field-hint">${eligibleEvents.length} open now</span>
                </label>
                ${renderSelectControl({
                  id: 'checkinEvent',
                  name: 'eventId',
                  optionsHtml: eventSelectOptions
                })}
              </div>
              <div class="field">
                <label class="field-label" for="checkinMember">
                  <span>Member</span>
                  <span class="field-hint">Must hold RSVP</span>
                </label>
                ${renderSelectControl({
                  id: 'checkinMember',
                  name: 'memberId',
                  optionsHtml: memberSelectOptions
                })}
              </div>
              <button type="submit">Verify &amp; Award Points</button>
              <p class="form-error" role="alert"></p>
            </form>
          ` : '<p class="muted" style="margin:0">At least one event and one member record are required to run check-in.</p>'}
        </section>

        <section class="surface-card">
          <div class="section-heading">
            <h2>${editing ? `Edit Event ${esc(editing.id)}` : 'Schedule New Event'}</h2>
            ${editing ? '<button type="button" class="btn-ghost btn-sm" data-action="cancel-edit-event">Cancel Edit</button>' : ''}
          </div>
          ${canSchedule || editing ? `
            <form id="eventForm" novalidate>
              <input type="hidden" name="eventId" value="${esc(editing ? editing.id : '')}">
              <div class="form-grid">
                <div class="field">
                  <label class="field-label" for="eventClub">
                    <span>Hosting Club</span>
                    ${editing ? '<span class="field-hint">Locked</span>' : ''}
                  </label>
                  ${renderSelectControl({
                    id: 'eventClub',
                    name: 'clubId',
                    disabled: Boolean(editing),
                    optionsHtml: store.clubs.map((c) => `<option value="${esc(c.id)}" ${editing && editing.clubId === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')
                  })}
                </div>
                <div class="field">
                  <label class="field-label" for="eventName"><span>Event Title</span></label>
                  <input id="eventName" name="name" type="text" placeholder="e.g. Campus AI Showcase" value="${esc(editing ? editing.name : '')}" required>
                </div>
                <div class="field">
                  <label class="field-label" for="eventDate">
                    <span>Date</span>
                    <span class="field-hint">YYYY-MM-DD</span>
                  </label>
                  <input id="eventDate" name="date" type="date" min="${esc(editing && editing.date < today ? editing.date : today)}" value="${esc(editing ? editing.date : Data.plusDaysIso(14))}" required>
                </div>
                <div class="field">
                  <label class="field-label" for="eventLocation"><span>Venue</span></label>
                  <div class="input-wrap">
                    <span class="input-icon">${ICONS.mapPin}</span>
                    <input id="eventLocation" name="location" type="text" class="input-with-icon" placeholder="e.g. Dewan Kuliah 1" value="${esc(editing ? editing.location : '')}" required>
                  </div>
                </div>
                <div class="field">
                  <label class="field-label" for="eventCapacity">
                    <span>Capacity</span>
                    <span class="field-hint">${editing ? `Min ${Math.max(1, editing.regCount)}` : 'Min 1'}</span>
                  </label>
                  ${renderNumberControl({
                    id: 'eventCapacity',
                    name: 'capacity',
                    value: editing ? editing.capacity : 50,
                    min: editing ? Math.max(1, editing.regCount) : 1,
                    step: 1,
                    buttonStep: 5,
                    unit: 'seats'
                  })}
                </div>
                <div class="field">
                  <label class="field-label" for="eventPoints">
                    <span>Loyalty Points</span>
                    <span class="field-hint">Reward</span>
                  </label>
                  ${renderNumberControl({
                    id: 'eventPoints',
                    name: 'points',
                    value: editing ? editing.points : 15,
                    min: 0,
                    step: 1,
                    buttonStep: 5,
                    unit: 'pts'
                  })}
                </div>
              </div>
              <div class="form-actions">
                <button type="submit">${editing ? 'Update Event' : 'Create Event'}</button>
                ${editing ? '<button type="button" class="btn-outline" data-action="cancel-edit-event">Cancel</button>' : ''}
              </div>
              <p class="form-error" role="alert"></p>
            </form>
          ` : '<p class="muted" style="margin:0">Register at least one club before scheduling events.</p>'}
        </section>
      </div>

      <section class="surface-card" style="margin-top:22px">
        <div class="section-heading">
          <h2>All Campus Events</h2>
          <span class="mono muted" style="font-size:0.78rem">${store.events.length} events</span>
        </div>
        <div class="table-scroll">
          <table>
            <thead><tr><th>ID</th><th>Event</th><th>Date</th><th>Venue</th><th>RSVPs</th><th>Points</th><th>Actions</th></tr></thead>
            <tbody>
              ${store.events.length ? store.events.map((e) => `
                <tr>
                  <td class="mono">${esc(e.id)}</td>
                  <td><strong>${esc(e.name)}</strong></td>
                  <td class="mono">${esc(e.date)}</td>
                  <td class="muted">${esc(e.location)}</td>
                  <td class="mono">${e.regCount} / ${e.capacity}</td>
                  <td><span class="badge badge-gold">+${e.points}</span></td>
                  <td>
                    <div class="row-actions">
                      <button type="button" class="btn-outline btn-sm" data-action="edit-event" data-id="${esc(e.id)}">Edit</button>
                      <button type="button" class="btn-danger btn-sm" data-action="delete-event" data-id="${esc(e.id)}">Delete</button>
                    </div>
                  </td>
                </tr>
              `).join('') : '<tr><td colspan="7" class="empty-cell">No campus events scheduled yet.</td></tr>'}
            </tbody>
          </table>
        </div>
      </section>
    `;
  }

  function renderAdminReports() {
    const reports = [
      { id: 'members', label: 'Members Directory', file: 'members_report.txt' },
      { id: 'attendance', label: 'Event Attendance', file: 'attendance_report.txt' },
      { id: 'expiring', label: 'Expiring Memberships', file: 'expiring_report.txt' },
      { id: 'clubs', label: 'Clubs Utilisation', file: 'clubs_summary_report.txt' }
    ];
    const activeMeta = reports.find((r) => r.id === uiState.activeReport) || reports[0];
    const previewText = Data.buildReportText(store, activeMeta.id);

    return `
      <div class="page-header">
        <div>
          <span class="kicker">Admin · Archival Reports</span>
          <h1 class="page-title">Text Reports &amp; Export</h1>
          <p class="page-subtitle">Formatted identically to Java <code>ReportService</code> output saved inside <code>reports/</code>.</p>
        </div>
        <button type="button" data-action="download-report" data-id="${esc(activeMeta.id)}" data-file="${esc(activeMeta.file)}">Download ${esc(activeMeta.file)}</button>
      </div>

      <section class="surface-card">
        <div class="report-tabs">
          ${reports.map((r) => `
            <button type="button" class="${r.id === activeMeta.id ? '' : 'btn-outline'} btn-sm" data-action="select-report" data-id="${esc(r.id)}">${esc(r.label)}</button>
          `).join('')}
        </div>
        <pre class="report-paper">${esc(previewText)}</pre>
      </section>
    `;
  }

  // ---------- Main Render ----------

  function render() {
    syncSessionUser();
    if (!user) {
      els.masthead.hidden = true;
      closeDrawer();
      if (location.hash) {
        history.replaceState(null, '', location.pathname + location.search);
      }
      els.app.innerHTML = renderLogin();
      return;
    }

    const route = activeRoute();
    if (location.hash !== `#${route}`) {
      history.replaceState(null, '', `#${route}`);
    }

    const items = navItemsForRole();
    els.masthead.hidden = false;
    if (els.brandLink) {
      els.brandLink.setAttribute('href', `#${defaultRoute()}`);
    }
    els.userChip.textContent = `${user.username} · ${user.role.toUpperCase()}`;
    els.subnav.innerHTML = items.map((item) => `
      <a href="#${item.id}" class="${item.id === route ? 'active' : ''}">
        ${esc(item.label)}
        ${item.count !== undefined ? `<span class="nav-count">${item.count}</span>` : ''}
      </a>
    `).join('');

    const views = {
      overview: renderStudentOverview,
      clubs: renderClubIndex,
      events: renderEventAgenda,
      advisor: renderAiAdvisor,
      pass: renderMemberPassPage,
      desk: renderAdminDesk,
      members: renderAdminMembers,
      'clubs-admin': renderAdminClubs,
      'events-admin': renderAdminEvents,
      reports: renderAdminReports
    };

    els.app.innerHTML = (views[route] || views[defaultRoute()])();
  }

  // ---------- Live Search Partial Updaters ----------

  function syncClubSearchResults() {
    const resultsEl = document.getElementById('clubIndexResults');
    const countEl = document.getElementById('clubResultCount');
    const clearBtn = document.querySelector('[data-action="clear-search"][data-target="clubSearchInput"]');
    const filtered = getFilteredClubs();
    if (resultsEl) resultsEl.innerHTML = renderClubIndexRows(filtered);
    if (countEl) countEl.textContent = `${filtered.length} of ${store.clubs.length} societies shown`;
    if (clearBtn) clearBtn.hidden = uiState.clubQuery.length === 0;
  }

  function syncMemberSearchResults() {
    const tbodyEl = document.getElementById('memberTableBody');
    const countEl = document.getElementById('memberResultCount');
    const clearBtn = document.querySelector('[data-action="clear-search"][data-target="memberSearchInput"]');
    const list = getFilteredMembers();
    if (tbodyEl) tbodyEl.innerHTML = renderAdminMemberRows(list);
    if (countEl) countEl.textContent = `${list.length} of ${store.members.length} members`;
    if (clearBtn) clearBtn.hidden = uiState.memberQuery.length === 0;
  }

  // ---------- Action Handlers ----------

  function handleJoinClub(clubId) {
    const m = currentMember();
    const club = store.clubs.find((c) => c.id === clubId);
    if (!m || !club) return;
    if (m.expiry < Data.todayIso()) return notify(`Membership expired on ${m.expiry}. Renew before joining.`);
    if (isMemberOf(m.id, club.id)) return notify(`Already a member of ${club.name}.`);
    if (club.memberCount >= club.capacity) return notify(`${club.name} is full.`);
    store.memberships.push({ memberId: m.id, clubId: club.id });
    club.memberCount++;
    persist();
    notify(`Joined ${club.name}!`);
    render();
    if (!els.drawer.hidden && openDrawerClubId === clubId) openClubDrawer(clubId);
  }

  async function handleLeaveClub(clubId, triggerEl) {
    const m = currentMember();
    const club = store.clubs.find((c) => c.id === clubId);
    if (!m || !club) return;
    const ok = await confirmDialog({
      kicker: 'Membership Change',
      title: `Leave ${club.name}?`,
      message: 'Your seat in this society will be released. You can rejoin later if seats remain available.',
      confirmLabel: 'Leave Club',
      danger: true,
      triggerEl
    });
    if (!ok) return;
    const before = store.memberships.length;
    store.memberships = store.memberships.filter((x) => !(x.memberId === m.id && x.clubId === club.id));
    if (store.memberships.length < before && club.memberCount > 0) {
      club.memberCount--;
    }
    persist();
    notify(`Left ${club.name}.`);
    render();
    if (!els.drawer.hidden && openDrawerClubId === clubId) openClubDrawer(clubId);
  }

  function handleRsvpEvent(eventId) {
    const m = currentMember();
    const ev = store.events.find((e) => e.id === eventId);
    const today = Data.todayIso();
    if (!m || !ev) return;
    if (m.expiry < today) return notify(`Membership expired on ${m.expiry}. Renew before RSVPing.`);
    if (ev.date < today) return notify(`Event "${ev.name}" has already ended.`);
    if (isRegistered(m.id, ev.id)) return notify(`Already registered for ${ev.name}.`);
    if (ev.regCount >= ev.capacity) return notify(`${ev.name} is full.`);
    store.registrations.push({ memberId: m.id, eventId: ev.id });
    ev.regCount++;
    persist();
    notify(`Seat reserved for ${ev.name}!`);
    render();
  }

  async function handleCancelRsvp(eventId, triggerEl) {
    const m = currentMember();
    const ev = store.events.find((e) => e.id === eventId);
    if (!m || !ev) return;
    if (!isRegistered(m.id, ev.id)) return notify(`You are not registered for ${ev.name}.`);
    if (hasAttended(m.id, ev.id)) return notify(`Cannot cancel RSVP after attendance has been verified.`);
    const ok = await confirmDialog({
      kicker: 'Event RSVP',
      title: 'Cancel your RSVP?',
      message: `Release your reserved seat for "${ev.name}" on ${ev.date}.`,
      confirmLabel: 'Cancel RSVP',
      danger: true,
      triggerEl
    });
    if (!ok) return;
    store.registrations = store.registrations.filter((r) => !(r.memberId === m.id && r.eventId === ev.id));
    if (ev.regCount > 0) ev.regCount--;
    persist();
    notify(`Cancelled RSVP for ${ev.name}.`);
    render();
  }

  // ---------- Event Delegation ----------

  document.addEventListener('click', async (event) => {
    const target = event.target.closest('[data-action]');
    if (!target) {
      if (event.target === els.drawerBackdrop) closeDrawer();
      return;
    }

    const action = target.dataset.action;
    const id = target.dataset.id;

    if (action === 'close-drawer') {
      closeDrawer();
      return;
    }

    if (action === 'toggle-password') {
      const input = document.getElementById(target.dataset.target || '');
      if (!input || input.disabled) return;
      const showing = input.type === 'text';
      input.type = showing ? 'password' : 'text';
      target.innerHTML = showing ? ICONS.eye : ICONS.eyeOff;
      target.setAttribute('aria-pressed', String(!showing));
      target.setAttribute('aria-label', showing ? 'Show PIN' : 'Hide PIN');
      input.focus();
      return;
    }

    if (action === 'step-number') {
      const input = document.getElementById(target.dataset.target || '');
      if (!input || input.disabled) return;
      const delta = Number(target.dataset.delta || 1);
      const min = input.min !== '' ? Number(input.min) : -Infinity;
      const current = input.value.trim() === '' ? (Number.isFinite(min) ? min : 0) : Number(input.value);
      const next = Math.max(min, (Number.isNaN(current) ? 0 : current) + delta);
      input.value = String(next);
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.focus();
      return;
    }

    if (action === 'clear-search') {
      const targetId = target.dataset.target || '';
      const input = document.getElementById(targetId);
      if (targetId === 'clubSearchInput') {
        uiState.clubQuery = '';
        if (input) input.value = '';
        syncClubSearchResults();
        if (input) input.focus();
      } else if (targetId === 'memberSearchInput') {
        uiState.memberQuery = '';
        if (input) input.value = '';
        syncMemberSearchResults();
        if (input) input.focus();
      }
      return;
    }

    if (action === 'auth-mode') {
      uiState.authMode = id === 'signup' ? 'signup' : 'login';
      render();
      const focusId = uiState.authMode === 'signup' ? 'signupFullName' : 'loginUsername';
      const focusEl = document.getElementById(focusId);
      if (focusEl && !focusEl.disabled) focusEl.focus();
      return;
    }

    if (action === 'fill-login') {
      const u = document.getElementById('loginUsername');
      const p = document.getElementById('loginPin');
      const form = document.getElementById('loginForm');
      if (u && p && !u.disabled) {
        u.value = target.dataset.user || '';
        p.value = target.dataset.pin || '';
        uiState.selectedDemoUser = u.value;
        document.querySelectorAll('.demo-pill').forEach((btn) => {
          btn.classList.toggle('is-selected', btn.dataset.user === uiState.selectedDemoUser);
        });
        if (form) clearFormError(form);
        const submitBtn = form ? form.querySelector('button[type="submit"]') : null;
        if (submitBtn) submitBtn.focus();
      }
      return;
    }

    if (action === 'logout') {
      user = null;
      Data.saveSession(null);
      resetUiState();
      history.replaceState(null, '', location.pathname + location.search);
      render();
      return;
    }

    if (action === 'reset-demo') {
      const ok = await confirmDialog({
        kicker: 'Demo Sandbox',
        title: 'Restore Initial Demo Dataset?',
        message: 'This clears all local edits and restores the initial synced ClubHub records and login attempt counter.',
        confirmLabel: 'Reset Demo',
        danger: true,
        triggerEl: target
      });
      if (!ok) return;
      store = Data.reset();
      resetUiState();
      syncSessionUser();
      notify('Demo dataset restored to initial synced seed.');
      render();
      return;
    }

    if (action === 'set-category') {
      uiState.clubCategory = id;
      render();
      return;
    }

    if (action === 'open-club') {
      openClubDrawer(id, target);
      return;
    }

    if (action === 'join-club') {
      handleJoinClub(id);
      return;
    }

    if (action === 'leave-club') {
      await handleLeaveClub(id, target);
      return;
    }

    if (action === 'rsvp-event') {
      handleRsvpEvent(id);
      return;
    }

    if (action === 'cancel-rsvp') {
      await handleCancelRsvp(id, target);
      return;
    }

    if (action === 'ai-chip') {
      const box = document.getElementById('aiInterestInput');
      const counter = document.getElementById('aiCharCount');
      const form = document.getElementById('aiAdvisorForm');
      if (box) {
        box.value = target.dataset.text || '';
        uiState.aiDraft = box.value;
        if (counter) counter.textContent = formatAiCounter(box.value);
        if (form) clearFormError(form);
        box.focus();
      }
      return;
    }

    if (action === 'clear-ai') {
      uiState.aiDraft = '';
      uiState.aiSubmittedPrompt = '';
      uiState.aiResults = null;
      render();
      return;
    }

    if (!isAdmin()) return;

    if (action === 'remove-club-member') {
      const clubId = target.dataset.club;
      const memberId = target.dataset.member;
      const club = store.clubs.find((c) => c.id === clubId);
      const mem = store.members.find((m) => m.id === memberId);
      if (!club || !mem) return;
      const ok = await confirmDialog({
        kicker: 'Society Roster',
        title: `Remove ${mem.name}?`,
        message: `Remove ${mem.name} (${mem.id}) from ${club.name}.`,
        confirmLabel: 'Remove Member',
        danger: true,
        triggerEl: target
      });
      if (!ok) return;
      const before = store.memberships.length;
      store.memberships = store.memberships.filter((x) => !(x.memberId === memberId && x.clubId === clubId));
      if (store.memberships.length < before && club.memberCount > 0) {
        club.memberCount--;
      }
      persist();
      notify(`Removed ${mem.name} from ${club.name}.`);
      render();
      if (!els.drawer.hidden && openDrawerClubId === clubId) openClubDrawer(clubId);
      return;
    }

    if (action === 'edit-member') {
      uiState.editingMemberId = id;
      render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (action === 'cancel-edit-member') {
      uiState.editingMemberId = null;
      render();
      return;
    }

    if (action === 'renew-member') {
      const m = store.members.find((x) => x.id === id);
      if (!m) return;
      const today = Data.todayIso();
      const base = m.expiry > today ? m.expiry : today;
      m.expiry = Data.addOneYearIso(base);
      persist();
      notify(`Renewed ${m.name} until ${m.expiry}.`);
      render();
      return;
    }

    if (action === 'delete-member') {
      const m = store.members.find((x) => x.id === id);
      if (!m) return;
      const ok = await confirmDialog({
        kicker: 'Cascade Delete',
        title: `Delete ${m.name} (${m.id})?`,
        message: 'This removes the member along with their club memberships, event RSVPs, attendance history, and linked login.',
        confirmLabel: 'Delete Member',
        danger: true,
        triggerEl: target
      });
      if (!ok) return;
      for (const mem of store.memberships.filter((x) => x.memberId === id)) {
        const club = store.clubs.find((c) => c.id === mem.clubId);
        if (club && club.memberCount > 0) club.memberCount--;
      }
      for (const reg of store.registrations.filter((x) => x.memberId === id)) {
        const ev = store.events.find((e) => e.id === reg.eventId);
        if (ev && ev.regCount > 0) ev.regCount--;
      }
      store.memberships = store.memberships.filter((x) => x.memberId !== id);
      store.registrations = store.registrations.filter((x) => x.memberId !== id);
      store.attendance = store.attendance.filter((x) => x.memberId !== id);
      store.users = store.users.filter((u) => u.memberId !== id);
      store.members = store.members.filter((x) => x.id !== id);
      if (uiState.editingMemberId === id) {
        uiState.editingMemberId = null;
      }
      persist();
      notify(`Deleted member ${id}.`);
      render();
      return;
    }

    if (action === 'edit-club') {
      uiState.editingClubId = id;
      render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (action === 'cancel-edit-club') {
      uiState.editingClubId = null;
      render();
      return;
    }

    if (action === 'delete-club') {
      const club = store.clubs.find((c) => c.id === id);
      if (!club) return;
      const ok = await confirmDialog({
        kicker: 'Cascade Delete',
        title: `Delete ${club.name}?`,
        message: 'This permanently deletes the society along with all enrolled memberships and hosted events.',
        confirmLabel: 'Delete Club',
        danger: true,
        triggerEl: target
      });
      if (!ok) return;
      const hostedIds = store.events.filter((e) => e.clubId === id).map((e) => e.id);
      store.registrations = store.registrations.filter((r) => !hostedIds.includes(r.eventId));
      store.attendance = store.attendance.filter((a) => !hostedIds.includes(a.eventId));
      store.events = store.events.filter((e) => e.clubId !== id);
      store.memberships = store.memberships.filter((x) => x.clubId !== id);
      store.clubs = store.clubs.filter((c) => c.id !== id);
      if (uiState.editingClubId === id) {
        uiState.editingClubId = null;
      }
      if (!els.drawer.hidden && openDrawerClubId === id) {
        closeDrawer();
      }
      persist();
      notify(`Deleted club ${club.name}.`);
      render();
      return;
    }

    if (action === 'edit-event') {
      uiState.editingEventId = id;
      render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (action === 'cancel-edit-event') {
      uiState.editingEventId = null;
      render();
      return;
    }

    if (action === 'delete-event') {
      const ev = store.events.find((e) => e.id === id);
      if (!ev) return;
      const ok = await confirmDialog({
        kicker: 'Cascade Delete',
        title: `Delete "${ev.name}"?`,
        message: 'This removes the event along with all RSVPs and verified attendance records for it.',
        confirmLabel: 'Delete Event',
        danger: true,
        triggerEl: target
      });
      if (!ok) return;
      store.registrations = store.registrations.filter((r) => r.eventId !== id);
      store.attendance = store.attendance.filter((a) => a.eventId !== id);
      store.events = store.events.filter((e) => e.id !== id);
      if (uiState.editingEventId === id) {
        uiState.editingEventId = null;
      }
      persist();
      notify(`Deleted event ${ev.name}.`);
      render();
      return;
    }

    if (action === 'select-report') {
      uiState.activeReport = id;
      render();
      return;
    }

    if (action === 'download-report') {
      const content = Data.buildReportText(store, id);
      const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = target.dataset.file || 'report.txt';
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      notify(`Downloaded ${a.download}`);
    }
  });

  els.app.addEventListener('submit', (event) => {
    event.preventDefault();
    const form = event.target;
    const formId = form.getAttribute('id');
    const raw = Object.fromEntries(new FormData(form));

    clearFormError(form);

    for (const [key, val] of Object.entries(raw)) {
      if (/[|]/.test(String(val))) {
        setFormError(form, "The '|' character is reserved for text storage and cannot be used.", key);
        return;
      }
    }

    if (formId === 'loginForm') {
      if (uiState.loginAttempts >= 3) {
        setFormError(form, 'Maximum 3 login attempts reached. Use Reset Demo below to unlock.');
        return;
      }
      const username = String(raw.username || '').trim();
      const pin = String(raw.pin || '').trim();
      if (!username) {
        setFormError(form, 'Please enter your username.', 'username');
        return;
      }
      if (!pin) {
        setFormError(form, 'Please enter your 4-digit PIN.', 'pin');
        return;
      }
      const found = store.users.find(
        (u) => u.username.toLowerCase() === username.toLowerCase() && Data.verifyPin(pin, u.pinHash)
      );
      if (found) {
        user = { username: found.username, role: found.role, memberId: found.memberId };
        uiState.loginAttempts = 0;
        uiState.selectedDemoUser = '';
        Data.saveAttempts(0);
        Data.saveSession(user);
        location.hash = defaultRoute();
        render();
        return;
      }
      uiState.loginAttempts++;
      Data.saveAttempts(uiState.loginAttempts);
      if (uiState.loginAttempts >= 3) {
        render();
        return;
      }
      setFormError(form, `Invalid credentials. ${3 - uiState.loginAttempts} attempt(s) remaining.`, 'pin');
      return;
    }

    if (formId === 'signupForm') {
      const res = Data.registerStudent(store, {
        fullName: raw.fullName,
        email: raw.email,
        username: raw.signupUser,
        pin: raw.signupPin,
        pinConfirm: raw.signupPinConfirm
      });
      if (!res.ok) {
        setFormError(form, res.error, res.field);
        return;
      }
      persist();
      user = {
        username: res.account.username,
        role: res.account.role,
        memberId: res.account.memberId
      };
      uiState.authMode = 'login';
      uiState.loginAttempts = 0;
      uiState.selectedDemoUser = '';
      Data.saveAttempts(0);
      Data.saveSession(user);
      location.hash = defaultRoute();
      notify(`Welcome to ClubHub, ${res.member.name}! Member ID ${res.member.id}.`);
      render();
      return;
    }

    if (formId === 'aiAdvisorForm') {
      const promptText = String(raw.interest || '').trim();
      if (!promptText) {
        setFormError(form, 'Please enter at least one skill, hobby, or interest.', 'interest');
        return;
      }
      const m = currentMember();
      uiState.aiDraft = promptText;
      uiState.aiSubmittedPrompt = promptText;
      const recs = Data.recommendClubs(store, m ? m.id : '', promptText);
      uiState.aiResults = recs;
      const summary = recs.slice(0, 2).map((r) => `${r.club.name} [${r.club.category}]`).join(' & ');
      store.aiLogs.push(
        `${Data.todayIso()} | user=${user.username} | feature=student-advisor | prompt=${Data.sanitizeLogField(promptText)} | reply=${Data.sanitizeLogField(`Offline match: ${summary}`)}`
      );
      persist();
      notify('Recommendations updated and logged.');
      render();
      return;
    }

    if (!isAdmin()) return;

    if (formId === 'memberForm') {
      const editingId = String(raw.memberId || '').trim();
      const name = String(raw.name || '').trim();
      const email = String(raw.email || '').trim();
      const expiry = String(raw.expiry || '').trim();
      const points = parseWholeNumber(raw.points);

      if (!name) return setFormError(form, 'Full name cannot be blank.', 'name');
      if (!email) return setFormError(form, 'Email address cannot be blank.', 'email');
      if (!isValidEmail(email)) return setFormError(form, 'Please enter a valid email address.', 'email');
      if (points === null || points < 0) return setFormError(form, 'Loyalty points must be a whole number >= 0.', 'points');
      if (!isValidIsoDate(expiry)) return setFormError(form, 'Please enter a valid expiry date (YYYY-MM-DD).', 'expiry');

      const dupEmail = store.members.find(
        (m) => m.email.toLowerCase() === email.toLowerCase() && m.id !== editingId
      );
      if (dupEmail) {
        return setFormError(form, `Email "${email}" is already used by ${dupEmail.id}.`, 'email');
      }

      if (editingId) {
        const existing = store.members.find((m) => m.id === editingId);
        if (!existing) return notify(`Member ${editingId} was not found.`);
        existing.name = name;
        existing.email = email;
        existing.points = points;
        existing.expiry = expiry;
        uiState.editingMemberId = null;
        persist();
        notify(`Updated member ${existing.id}.`);
      } else {
        const loginUser = String(raw.loginUser || '').trim();
        const loginPin = String(raw.loginPin || '').trim();
        if (loginUser || loginPin) {
          if (!loginUser) return setFormError(form, 'Enter a username to pair with the PIN, or leave both blank.', 'loginUser');
          if (store.users.some((u) => u.username.toLowerCase() === loginUser.toLowerCase())) {
            return setFormError(form, `Username "${loginUser}" is already taken.`, 'loginUser');
          }
          if (!/^\d{4}$/.test(loginPin)) {
            return setFormError(form, 'PIN must be a 4-digit number (e.g. 1234).', 'loginPin');
          }
        }
        const newId = Data.allocateId(store, 'member', 'M', 3);
        const newMember = { id: newId, name, email, points, expiry };
        store.members.push(newMember);
        if (loginUser) {
          store.users.push({ username: loginUser, pinHash: Data.hashPin(loginPin), role: 'student', memberId: newId });
        }
        persist();
        notify(`Created member ${newMember.id}${loginUser ? ` (login: ${loginUser})` : ''}.`);
      }
      render();
      return;
    }

    if (formId === 'clubForm') {
      const editingId = String(raw.clubId || '').trim();
      const name = String(raw.name || '').trim();
      const category = String(raw.category || '').trim();
      const description = String(raw.description || '').trim();
      const cap = parseWholeNumber(raw.capacity);

      if (!name) return setFormError(form, 'Club name cannot be blank.', 'name');
      if (!category) return setFormError(form, 'Category cannot be blank.', 'category');
      if (cap === null || cap < 1) return setFormError(form, 'Club capacity must be a whole number >= 1.', 'capacity');
      if (!description) return setFormError(form, 'Short description cannot be blank.', 'description');

      const dupClub = store.clubs.find(
        (c) => c.name.toLowerCase() === name.toLowerCase() && c.id !== editingId
      );
      if (dupClub) {
        return setFormError(form, `A club named "${name}" already exists.`, 'name');
      }

      if (editingId) {
        const existing = store.clubs.find((c) => c.id === editingId);
        if (!existing) return notify(`Club ${editingId} was not found.`);
        if (cap < existing.memberCount) {
          return setFormError(form, `Capacity (${cap}) cannot be below current members (${existing.memberCount}).`, 'capacity');
        }
        existing.name = name;
        existing.category = category;
        existing.description = description;
        existing.capacity = cap;
        uiState.editingClubId = null;
        persist();
        notify(`Updated ${existing.name}.`);
      } else {
        store.clubs.push({
          id: Data.allocateId(store, 'club', '', 2),
          name,
          category,
          description,
          memberCount: 0,
          capacity: cap
        });
        persist();
        notify(`Added society "${name}".`);
      }
      render();
      return;
    }

    if (formId === 'eventForm') {
      const editingId = String(raw.eventId || '').trim();
      const name = String(raw.name || '').trim();
      const locationText = String(raw.location || '').trim();
      const date = String(raw.date || '').trim();
      const cap = parseWholeNumber(raw.capacity);
      const pts = parseWholeNumber(raw.points);
      const today = Data.todayIso();

      if (!name) return setFormError(form, 'Event title cannot be blank.', 'name');
      if (!isValidIsoDate(date)) return setFormError(form, 'Please enter a valid event date (YYYY-MM-DD).', 'date');
      if (!locationText) return setFormError(form, 'Venue cannot be blank.', 'location');
      if (cap === null || cap < 1) return setFormError(form, 'Capacity must be a whole number >= 1.', 'capacity');
      if (pts === null || pts < 0) return setFormError(form, 'Loyalty points must be a whole number >= 0.', 'points');

      if (editingId) {
        const existing = store.events.find((e) => e.id === editingId);
        if (!existing) return notify(`Event ${editingId} was not found.`);
        if (date !== existing.date && date < today) {
          return setFormError(form, 'Event date cannot be moved to a past date.', 'date');
        }
        if (cap < existing.regCount) {
          return setFormError(form, `Capacity (${cap}) cannot be below current RSVPs (${existing.regCount}).`, 'capacity');
        }
        existing.name = name;
        existing.date = date;
        existing.location = locationText;
        existing.capacity = cap;
        existing.points = pts;
        uiState.editingEventId = null;
        persist();
        notify(`Updated event ${existing.id} — ${existing.name}.`);
      } else {
        if (!raw.clubId || !store.clubs.some((c) => c.id === raw.clubId)) {
          return setFormError(form, 'Please select a valid hosting club.', 'clubId');
        }
        if (date < today) {
          return setFormError(form, 'Event date cannot be in the past.', 'date');
        }
        const created = {
          id: Data.allocateId(store, 'event', 'E', 2),
          clubId: raw.clubId,
          name,
          date,
          location: locationText,
          capacity: cap,
          regCount: 0,
          points: pts
        };
        store.events.push(created);
        persist();
        notify(`Scheduled event ${created.id} — ${created.name}.`);
      }
      render();
      return;
    }

    if (formId === 'checkinForm') {
      const m = store.members.find((x) => x.id === raw.memberId);
      const ev = store.events.find((x) => x.id === raw.eventId);
      const today = Data.todayIso();
      if (!m || !ev) return setFormError(form, 'Member or event not found.');
      if (ev.date > today) return setFormError(form, `Check-in blocked: ${ev.name} opens on ${ev.date}.`, 'eventId');
      if (m.expiry < today) return setFormError(form, `Check-in blocked: ${m.name}'s membership expired on ${m.expiry}.`, 'memberId');
      if (!isRegistered(m.id, ev.id)) return setFormError(form, `Check-in blocked: ${m.name} is not registered for ${ev.name}.`, 'memberId');
      if (hasAttended(m.id, ev.id)) return setFormError(form, `Check-in blocked: ${m.name} already checked in.`, 'memberId');
      store.attendance.push({ memberId: m.id, eventId: ev.id, date: today });
      m.points += ev.points;
      persist();
      notify(`Verified ${m.name}! +${ev.points} pts -> ${m.points} pts (${Data.getTier(m.points)} tier).`);
      render();
    }
  });

  els.app.addEventListener('input', (event) => {
    const target = event.target;
    const field = target.closest('.field');
    const form = target.closest('form');
    if (field && field.classList.contains('is-invalid')) {
      field.classList.remove('is-invalid');
    }
    if (form && !(form.id === 'loginForm' && uiState.loginAttempts >= 3)) {
      const errEl = form.querySelector('.form-error');
      if (errEl) errEl.textContent = '';
    }

    if (target.id === 'clubSearchInput') {
      uiState.clubQuery = target.value;
      syncClubSearchResults();
      return;
    }
    if (target.id === 'memberSearchInput') {
      uiState.memberQuery = target.value;
      syncMemberSearchResults();
      return;
    }
    if (target.id === 'aiInterestInput') {
      uiState.aiDraft = target.value;
      const counter = document.getElementById('aiCharCount');
      if (counter) counter.textContent = formatAiCounter(target.value);
      return;
    }
    if (target.id === 'loginUsername' || target.id === 'loginPin') {
      uiState.selectedDemoUser = '';
      document.querySelectorAll('.demo-pill.is-selected').forEach((btn) => btn.classList.remove('is-selected'));
    }
  });

  els.app.addEventListener('change', (event) => {
    const target = event.target;
    const field = target.closest('.field');
    const form = target.closest('form');
    if (field && field.classList.contains('is-invalid')) {
      field.classList.remove('is-invalid');
    }
    if (form && !(form.id === 'loginForm' && uiState.loginAttempts >= 3)) {
      const errEl = form.querySelector('.form-error');
      if (errEl) errEl.textContent = '';
    }
  });

  document.addEventListener('keydown', (event) => {
    if (!els.confirmModal.hidden) {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeConfirmModal(false);
        return;
      }
      if (event.key === 'Tab') {
        const focusable = [els.confirmCancelBtn, els.confirmOkBtn];
        if (event.shiftKey && document.activeElement === focusable[0]) {
          event.preventDefault();
          focusable[1].focus();
        } else if (!event.shiftKey && document.activeElement === focusable[1]) {
          event.preventDefault();
          focusable[0].focus();
        }
      }
      return;
    }

    if (els.drawer.hidden) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      closeDrawer();
      return;
    }
    if (event.key === 'Tab') {
      const focusable = Array.from(
        els.drawer.querySelectorAll('button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])')
      );
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  });

  window.addEventListener('hashchange', () => {
    closeDrawer();
    render();
  });

  render();
})();
