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
      clubQuery: '',
      clubCategory: 'All',
      memberQuery: '',
      aiPrompt: '',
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
    drawerCloseBtn: document.getElementById('drawerCloseBtn')
  };

  const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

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
    return `
      <section class="login-spread">
        <div class="login-editorial">
          <span class="kicker">Universiti Malaya · Edition 2026</span>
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
          <span class="kicker">Member &amp; Officer Access</span>
          <h2>Sign in to ClubHub</h2>
          <p class="subtitle">Authenticate with your demo handle and PIN (3-attempt guard).</p>
          <form id="loginForm" novalidate>
            <div class="field">
              <label for="loginUsername">Username</label>
              <input id="loginUsername" name="username" type="text" autocomplete="username" placeholder="e.g. student or admin" ${locked ? 'disabled' : ''} required>
            </div>
            <div class="field">
              <label for="loginPin">PIN</label>
              <input id="loginPin" name="pin" type="password" autocomplete="current-password" placeholder="4-digit PIN" ${locked ? 'disabled' : ''} required>
            </div>
            <button type="submit" style="width:100%;margin-top:6px" ${locked ? 'disabled' : ''}>Enter Portal</button>
            <p id="loginError" class="form-error" role="alert">${locked ? 'Maximum 3 login attempts reached. Use Reset Demo below to unlock.' : ''}</p>
          </form>

          <div class="demo-pills">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
              <span class="demo-pills-title" style="margin:0">Quick-fill demo accounts</span>
              <button type="button" class="btn-ghost btn-sm" data-action="reset-demo" style="padding:3px 8px;font-size:0.72rem">Reset Demo</button>
            </div>
            <div class="demo-pill-row">
              <button type="button" class="demo-pill" data-action="fill-login" data-user="student" data-pin="1234">student / 1234 (Gold)</button>
              <button type="button" class="demo-pill" data-action="fill-login" data-user="aisyah" data-pin="2345">aisyah / 2345 (Expiring)</button>
              <button type="button" class="demo-pill" data-action="fill-login" data-user="weijian" data-pin="3456">weijian / 3456 (Bronze)</button>
              <button type="button" class="demo-pill" data-action="fill-login" data-user="arjun" data-pin="5678">arjun / 5678 (Expired)</button>
              <button type="button" class="demo-pill" data-action="fill-login" data-user="admin" data-pin="4321">admin / 4321 (Officer)</button>
            </div>
          </div>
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
          <span class="pass-org">Universiti Malaya · ClubHub</span>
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
        <div class="editorial-banner" style="border-left-color:var(--crimson);background:var(--crimson-soft)">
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

  function renderClubIndex() {
    const categories = ['All', ...new Set(store.clubs.map((c) => c.category))];
    const q = uiState.clubQuery.trim().toLowerCase();
    const filtered = store.clubs.filter((c) => {
      const catOk = uiState.clubCategory === 'All' || c.category === uiState.clubCategory;
      const textOk = !q || `${c.name} ${c.category} ${c.description}`.toLowerCase().includes(q);
      return catOk && textOk;
    });
    const m = currentMember();
    const expired = m ? m.expiry < Data.todayIso() : false;

    return `
      <div class="page-header">
        <div>
          <span class="kicker">Directory of Student Organisations</span>
          <h1 class="page-title">Campus Club Index</h1>
          <p class="page-subtitle">Click any society title to inspect hosted events and enrolment details.</p>
        </div>
        <span class="mono muted" style="font-size:0.82rem">${filtered.length} of ${store.clubs.length} societies shown</span>
      </div>

      <div class="filter-bar">
        <div class="command-search">
          <input id="clubSearchInput" type="text" value="${esc(uiState.clubQuery)}" placeholder="Filter by club, category, or interest..." aria-label="Filter societies">
        </div>
        <div class="category-links" role="tablist" aria-label="Filter by category">
          ${categories.map((cat) => `
            <button type="button" class="cat-link ${uiState.clubCategory === cat ? 'active' : ''}" data-action="set-category" data-id="${esc(cat)}">${esc(cat)}</button>
          `).join('')}
        </div>
      </div>

      ${filtered.length ? `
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
      ` : '<div class="surface-card" style="margin-top:16px"><p class="muted" style="margin:0">No societies match that filter.</p></div>'}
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

  function renderAiAdvisor() {
    const m = currentMember();
    const expired = m ? m.expiry < Data.todayIso() : false;
    const hasCustomQuery = Boolean(uiState.aiResults && uiState.aiPrompt);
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
            <label for="aiInterestInput">What skills, hobbies, or impact areas interest you?</label>
            <textarea id="aiInterestInput" name="interest" placeholder="e.g. I enjoy coding, AI, hackathons, and climate sustainability initiatives..." required>${esc(uiState.aiPrompt)}</textarea>
          </div>
          <div class="prompt-chips">
            <button type="button" class="chip-btn" data-action="ai-chip" data-text="hackathons, coding, AI, and software systems">Coding &amp; Hackathons</button>
            <button type="button" class="chip-btn" data-action="ai-chip" data-text="sustainability, zero-waste, and SDG community impact">Sustainability &amp; SDG</button>
            <button type="button" class="chip-btn" data-action="ai-chip" data-text="chess strategy and competitive tournaments">Strategy &amp; Chess</button>
            <button type="button" class="chip-btn" data-action="ai-chip" data-text="photography, zines, printmaking, and live music">Arts &amp; Music</button>
          </div>
          <button type="submit">Generate Recommendations</button>
        </form>

        <div class="section-heading" style="margin-top:22px;margin-bottom:4px">
          <h2 style="font-size:1.3rem">${hasCustomQuery ? 'Recommended Matches' : 'Suggested Open Societies'}</h2>
          <span class="mono muted" style="font-size:0.75rem">${hasCustomQuery ? `Query: "${esc(uiState.aiPrompt)}"` : 'Enter your interests above for tailored scoring'}</span>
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

  function renderAdminMembers() {
    const editing = uiState.editingMemberId
      ? store.members.find((m) => m.id === uiState.editingMemberId)
      : null;
    if (uiState.editingMemberId && !editing) {
      uiState.editingMemberId = null;
    }
    const q = uiState.memberQuery.trim().toLowerCase();
    const list = store.members.filter((m) =>
      !q || `${m.id} ${m.name} ${m.email}`.toLowerCase().includes(q)
    );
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
            <div class="field"><label>Full Name<input name="name" type="text" placeholder="e.g. Siti Hajar" value="${esc(editing ? editing.name : '')}" required></label></div>
            <div class="field"><label>Email<input name="email" type="email" placeholder="name@siswa.um.edu.my" value="${esc(editing ? editing.email : '')}" required></label></div>
            <div class="field"><label>Loyalty Points<input name="points" type="number" min="0" step="1" value="${editing ? editing.points : 0}" required></label></div>
            <div class="field"><label>Expiry Date<input name="expiry" type="date" value="${esc(editing ? editing.expiry : defaultExpiry)}" required></label></div>
            ${!editing ? `
              <div class="field"><label>Login Username (optional)<input name="loginUser" type="text" placeholder="e.g. hajar"></label></div>
              <div class="field"><label>4-Digit PIN (if creating login)<input name="loginPin" type="password" inputmode="numeric" maxlength="4" placeholder="e.g. 1234"></label></div>
            ` : ''}
          </div>
          <div style="margin-top:16px">
            <button type="submit">${editing ? 'Update Member' : 'Create Member'}</button>
          </div>
        </form>
      </section>

      <section class="surface-card">
        <div class="filter-bar" style="border-bottom:0;padding-bottom:8px">
          <div class="command-search">
            <input id="memberSearchInput" type="text" value="${esc(uiState.memberQuery)}" placeholder="Search by ID, name, or email..." aria-label="Search members">
          </div>
          <span class="mono muted" style="font-size:0.78rem">${list.length} members</span>
        </div>
        <div class="table-scroll">
          <table>
            <thead><tr><th>ID</th><th>Name</th><th>Email</th><th>Login</th><th>Pts / Tier</th><th>Expiry</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              ${list.map((m) => {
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
              }).join('')}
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
            <div class="field"><label>Club Name<input name="name" type="text" value="${esc(editing ? editing.name : '')}" required></label></div>
            <div class="field"><label>Category<input name="category" type="text" placeholder="e.g. Technology, Arts" value="${esc(editing ? editing.category : '')}" required></label></div>
            <div class="field"><label>Capacity<input name="capacity" type="number" min="1" step="1" value="${editing ? editing.capacity : 60}" required></label></div>
          </div>
          <div class="field" style="margin-top:14px">
            <label>Short Description<input name="description" type="text" value="${esc(editing ? editing.description : '')}" required></label>
          </div>
          <button type="submit">${editing ? 'Save Changes' : 'Add Club'}</button>
        </form>
      </section>

      <section class="surface-card">
        <div class="table-scroll">
          <table>
            <thead><tr><th>ID</th><th>Club</th><th>Category</th><th>Enrolled</th><th>Actions</th></tr></thead>
            <tbody>
              ${store.clubs.map((c) => `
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
              `).join('')}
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
    const canCheckIn = store.events.length > 0 && store.members.length > 0;
    const canSchedule = store.clubs.length > 0;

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
                <label>Event
                  <select name="eventId" required>
                    ${eligibleEvents.map((e) => `<option value="${esc(e.id)}">${esc(e.id)} — ${esc(e.name)} (${esc(e.date)} · +${e.points} pts)</option>`).join('')}
                    ${futureEvents.map((e) => `<option value="${esc(e.id)}">${esc(e.id)} — ${esc(e.name)} (Opens ${esc(e.date)} · +${e.points} pts)</option>`).join('')}
                  </select>
                </label>
              </div>
              <div class="field">
                <label>Member
                  <select name="memberId" required>
                    ${store.members.map((m) => `<option value="${esc(m.id)}">${esc(m.id)} — ${esc(m.name)} (${Data.memberStatus(m)})</option>`).join('')}
                  </select>
                </label>
              </div>
              <button type="submit">Verify &amp; Award Points</button>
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
                  <label>Hosting Club
                    <select name="clubId" ${editing ? 'disabled' : ''} required>
                      ${store.clubs.map((c) => `<option value="${esc(c.id)}" ${editing && editing.clubId === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}
                    </select>
                  </label>
                </div>
                <div class="field"><label>Event Title<input name="name" type="text" value="${esc(editing ? editing.name : '')}" required></label></div>
                <div class="field"><label>Date<input name="date" type="date" min="${esc(editing && editing.date < today ? editing.date : today)}" value="${esc(editing ? editing.date : Data.plusDaysIso(14))}" required></label></div>
                <div class="field"><label>Venue<input name="location" type="text" placeholder="e.g. Dewan Kuliah 1" value="${esc(editing ? editing.location : '')}" required></label></div>
                <div class="field"><label>Capacity<input name="capacity" type="number" min="1" step="1" value="${editing ? editing.capacity : 50}" required></label></div>
                <div class="field"><label>Loyalty Points<input name="points" type="number" min="0" step="1" value="${editing ? editing.points : 15}" required></label></div>
              </div>
              <div style="margin-top:14px">
                <button type="submit">${editing ? 'Update Event' : 'Create Event'}</button>
              </div>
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
              ${store.events.map((e) => `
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
              `).join('')}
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

  function handleLeaveClub(clubId) {
    const m = currentMember();
    const club = store.clubs.find((c) => c.id === clubId);
    if (!m || !club) return;
    if (!confirm(`Leave ${club.name}?`)) return;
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

  function handleCancelRsvp(eventId) {
    const m = currentMember();
    const ev = store.events.find((e) => e.id === eventId);
    if (!m || !ev) return;
    if (!isRegistered(m.id, ev.id)) return notify(`You are not registered for ${ev.name}.`);
    if (hasAttended(m.id, ev.id)) return notify(`Cannot cancel RSVP after attendance has been verified.`);
    if (!confirm(`Cancel your RSVP for "${ev.name}"?`)) return;
    store.registrations = store.registrations.filter((r) => !(r.memberId === m.id && r.eventId === ev.id));
    if (ev.regCount > 0) ev.regCount--;
    persist();
    notify(`Cancelled RSVP for ${ev.name}.`);
    render();
  }

  // ---------- Event Delegation ----------

  document.addEventListener('click', (event) => {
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

    if (action === 'fill-login') {
      const u = document.getElementById('loginUsername');
      const p = document.getElementById('loginPin');
      if (u && p && !u.disabled) {
        u.value = target.dataset.user || '';
        p.value = target.dataset.pin || '';
        u.focus();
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
      if (!confirm('Restore the initial ClubHub demo dataset and clear all local changes?')) return;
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
      handleLeaveClub(id);
      return;
    }

    if (action === 'rsvp-event') {
      handleRsvpEvent(id);
      return;
    }

    if (action === 'cancel-rsvp') {
      handleCancelRsvp(id);
      return;
    }

    if (action === 'ai-chip') {
      const box = document.getElementById('aiInterestInput');
      if (box) {
        box.value = target.dataset.text || '';
        uiState.aiPrompt = box.value;
        box.focus();
      }
      return;
    }

    if (!isAdmin()) return;

    if (action === 'remove-club-member') {
      const clubId = target.dataset.club;
      const memberId = target.dataset.member;
      const club = store.clubs.find((c) => c.id === clubId);
      const mem = store.members.find((m) => m.id === memberId);
      if (!club || !mem) return;
      if (!confirm(`Remove ${mem.name} (${mem.id}) from ${club.name}?`)) return;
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
      if (!m || !confirm(`Delete ${m.name} (${m.id}) and cascade memberships, RSVPs, attendance, and login?`)) return;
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
      if (!club || !confirm(`Delete ${club.name} along with its memberships and hosted events?`)) return;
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
      if (!ev || !confirm(`Delete event "${ev.name}" and its registrations/attendance?`)) return;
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

    if (Object.values(raw).some((val) => /[|]/.test(String(val)))) {
      notify("The '|' character is reserved for text storage and cannot be used.");
      return;
    }

    if (formId === 'loginForm') {
      const err = document.getElementById('loginError');
      if (uiState.loginAttempts >= 3) {
        if (err) err.textContent = 'Maximum 3 login attempts reached. Use Reset Demo below to unlock.';
        return;
      }
      const username = String(raw.username || '').trim();
      const pin = String(raw.pin || '').trim();
      if (!username || !pin) {
        if (err) err.textContent = 'Please enter both username and PIN.';
        return;
      }
      const found = store.users.find(
        (u) => u.username.toLowerCase() === username.toLowerCase() && u.pin === pin
      );
      if (found) {
        user = { username: found.username, role: found.role, memberId: found.memberId };
        uiState.loginAttempts = 0;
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
      if (err) err.textContent = `Invalid credentials. ${3 - uiState.loginAttempts} attempt(s) remaining.`;
      return;
    }

    if (formId === 'aiAdvisorForm') {
      const promptText = String(raw.interest || '').trim();
      if (!promptText) {
        notify('Please enter at least one skill, hobby, or interest.');
        return;
      }
      const m = currentMember();
      uiState.aiPrompt = promptText;
      const recs = Data.recommendClubs(store, m ? m.id : '', uiState.aiPrompt);
      uiState.aiResults = recs;
      const summary = recs.slice(0, 2).map((r) => `${r.club.name} [${r.club.category}]`).join(' & ');
      store.aiLogs.push(
        `${Data.todayIso()} | user=${user.username} | feature=student-advisor | prompt=${Data.sanitizeLogField(uiState.aiPrompt)} | reply=${Data.sanitizeLogField(`Offline match: ${summary}`)}`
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
      const points = Number(raw.points);

      if (!name || !email) return notify('Full name and email cannot be blank.');
      if (!isValidEmail(email)) return notify('Please enter a valid email address.');
      if (!Number.isInteger(points) || points < 0) return notify('Loyalty points must be a whole number >= 0.');
      if (!isValidIsoDate(expiry)) return notify('Please enter a valid expiry date (yyyy-mm-dd).');

      const dupEmail = store.members.find(
        (m) => m.email.toLowerCase() === email.toLowerCase() && m.id !== editingId
      );
      if (dupEmail) {
        return notify(`Email "${email}" is already used by ${dupEmail.id}.`);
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
          if (!loginUser) return notify('Enter a username to pair with the PIN, or leave both blank.');
          if (store.users.some((u) => u.username.toLowerCase() === loginUser.toLowerCase())) {
            return notify(`Username "${loginUser}" is already taken.`);
          }
          if (!/^\d{4}$/.test(loginPin)) {
            return notify('PIN must be a 4-digit number (e.g. 1234).');
          }
        }
        const newId = Data.allocateId(store, 'member', 'M', 3);
        const newMember = { id: newId, name, email, points, expiry };
        store.members.push(newMember);
        if (loginUser) {
          store.users.push({ username: loginUser, pin: loginPin, role: 'student', memberId: newId });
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
      const cap = Number(raw.capacity);

      if (!name || !category || !description) {
        return notify('Club name, category, and description cannot be blank.');
      }
      if (!Number.isInteger(cap) || cap < 1) {
        return notify('Club capacity must be a whole number >= 1.');
      }
      const dupClub = store.clubs.find(
        (c) => c.name.toLowerCase() === name.toLowerCase() && c.id !== editingId
      );
      if (dupClub) {
        return notify(`A club named "${name}" already exists.`);
      }

      if (editingId) {
        const existing = store.clubs.find((c) => c.id === editingId);
        if (!existing) return notify(`Club ${editingId} was not found.`);
        if (cap < existing.memberCount) {
          return notify(`Capacity (${cap}) cannot be below current members (${existing.memberCount}).`);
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
      const cap = Number(raw.capacity);
      const pts = Number(raw.points);
      const today = Data.todayIso();

      if (!name || !locationText) return notify('Event title and venue cannot be blank.');
      if (!isValidIsoDate(date)) return notify('Please enter a valid event date (yyyy-mm-dd).');
      if (!Number.isInteger(cap) || cap < 1 || !Number.isInteger(pts) || pts < 0) {
        return notify('Capacity (>= 1) and points (>= 0) must be whole numbers.');
      }

      if (editingId) {
        const existing = store.events.find((e) => e.id === editingId);
        if (!existing) return notify(`Event ${editingId} was not found.`);
        if (date !== existing.date && date < today) {
          return notify('Event date cannot be moved to a past date.');
        }
        if (cap < existing.regCount) {
          return notify(`Capacity (${cap}) cannot be below current RSVPs (${existing.regCount}).`);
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
          return notify('Please select a valid hosting club.');
        }
        if (date < today) {
          return notify('Event date cannot be in the past.');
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
      if (!m || !ev) return notify('Member or event not found.');
      if (ev.date > today) return notify(`Check-in blocked: ${ev.name} opens on ${ev.date}.`);
      if (m.expiry < today) return notify(`Check-in blocked: ${m.name}'s membership expired on ${m.expiry}.`);
      if (!isRegistered(m.id, ev.id)) return notify(`Check-in blocked: ${m.name} is not registered for ${ev.name}.`);
      if (hasAttended(m.id, ev.id)) return notify(`Check-in blocked: ${m.name} already checked in.`);
      store.attendance.push({ memberId: m.id, eventId: ev.id, date: today });
      m.points += ev.points;
      persist();
      notify(`Verified ${m.name}! +${ev.points} pts -> ${m.points} pts (${Data.getTier(m.points)} tier).`);
      render();
    }
  });

  els.app.addEventListener('input', (event) => {
    if (event.target.id === 'clubSearchInput') {
      uiState.clubQuery = event.target.value;
      const pos = event.target.selectionStart;
      render();
      const input = document.getElementById('clubSearchInput');
      if (input) {
        input.focus();
        input.setSelectionRange(pos, pos);
      }
    }
    if (event.target.id === 'memberSearchInput') {
      uiState.memberQuery = event.target.value;
      const pos = event.target.selectionStart;
      render();
      const input = document.getElementById('memberSearchInput');
      if (input) {
        input.focus();
        input.setSelectionRange(pos, pos);
      }
    }
  });

  document.addEventListener('keydown', (event) => {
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

  window.addEventListener('hashchange', render);
  render();
})();
