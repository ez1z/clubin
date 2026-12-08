'use strict';

(() => {
  const Data = window.ClubHubData;
  let store = Data.load();
  let user = Data.loadSession();

  const uiState = {
    loginAttempts: 0,
    clubQuery: '',
    clubCategory: 'All',
    memberQuery: '',
    aiPrompt: '',
    aiResults: null,
    activeReport: 'members',
    editingMemberId: null,
    editingClubId: null
  };

  const els = {
    masthead: document.getElementById('masthead'),
    subnav: document.getElementById('subnav'),
    userChip: document.getElementById('userChip'),
    app: document.getElementById('app'),
    toast: document.getElementById('toast'),
    drawer: document.getElementById('drawer'),
    drawerBackdrop: document.getElementById('drawerBackdrop'),
    drawerKicker: document.getElementById('drawerKicker'),
    drawerBody: document.getElementById('drawerBody')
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

  function isAdmin() {
    return user && user.role === 'admin';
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
    if (status === 'EXPIRING') {
      return '<span class="badge badge-warn"><span class="status-dot"></span>Expiring Soon</span>';
    }
    return '<span class="badge badge-open"><span class="status-dot"></span>Active</span>';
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

  function openClubDrawer(clubId) {
    const club = store.clubs.find((c) => c.id === clubId);
    if (!club) return;
    const member = currentMember();
    const joined = member ? isMemberOf(member.id, club.id) : false;
    const full = club.memberCount >= club.capacity;
    const hostedEvents = store.events.filter((e) => e.clubId === club.id);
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
          <div style="margin-top:16px;display:flex;gap:10px;align-items:center">
            ${joined
              ? `<span class="badge badge-open"><span class="status-dot"></span>Member</span>
                 <button type="button" class="btn-danger btn-sm" data-action="leave-club" data-id="${esc(club.id)}">Leave Club</button>`
              : full
                ? '<button type="button" disabled>Club Full</button>'
                : `<button type="button" data-action="join-club" data-id="${esc(club.id)}">Join Society</button>`}
          </div>
        ` : ''}
      </div>
      <div class="section-heading">
        <h2>Hosted Events</h2>
        <span class="mono muted" style="font-size:0.78rem">${hostedEvents.length} scheduled</span>
      </div>
      ${hostedEvents.length ? hostedEvents.map((ev) => `
        <div class="surface-card" style="padding:16px;margin-bottom:12px">
          <div class="mono" style="font-size:0.74rem;color:var(--gold)">${esc(ev.date)} · +${ev.points} PTS</div>
          <strong style="display:block;margin:4px 0;color:var(--navy)">${esc(ev.name)}</strong>
          <div class="muted" style="font-size:0.83rem">${esc(ev.location)} · ${ev.regCount}/${ev.capacity} registered</div>
        </div>
      `).join('') : '<p class="muted">No events scheduled by this society yet.</p>'}
    `;

    els.drawerBackdrop.hidden = false;
    els.drawer.hidden = false;
  }

  function closeDrawer() {
    els.drawerBackdrop.hidden = true;
    els.drawer.hidden = true;
  }

  // ---------- Views: Login ----------

  function renderLogin() {
    const totalUpcoming = store.events.filter((e) => e.date >= Data.todayIso()).length;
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
          <form id="loginForm">
            <div class="field">
              <label for="loginUsername">Username</label>
              <input id="loginUsername" name="username" type="text" autocomplete="username" placeholder="e.g. student or admin" required>
            </div>
            <div class="field">
              <label for="loginPin">PIN</label>
              <input id="loginPin" name="pin" type="password" autocomplete="current-password" placeholder="4-digit PIN" required>
            </div>
            <button type="submit" style="width:100%;margin-top:6px">Enter Portal</button>
            <p id="loginError" class="form-error" role="alert"></p>
          </form>

          <div class="demo-pills">
            <span class="demo-pills-title">Quick-fill demo accounts</span>
            <div class="demo-pill-row">
              <button type="button" class="demo-pill" data-action="fill-login" data-user="student" data-pin="1234">student / 1234 (Gold)</button>
              <button type="button" class="demo-pill" data-action="fill-login" data-user="aisyah" data-pin="2345">aisyah / 2345 (Expiring)</button>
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
    const myEvents = store.registrations
      .filter((r) => r.memberId === m.id)
      .map((r) => store.events.find((e) => e.id === r.eventId))
      .filter(Boolean);
    const myClubs = store.memberships
      .filter((x) => x.memberId === m.id)
      .map((x) => store.clubs.find((c) => c.id === x.clubId))
      .filter(Boolean);

    return `
      <div class="page-header">
        <div>
          <span class="kicker">Student Portal · ${esc(Data.todayIso())}</span>
          <h1 class="page-title">Welcome back, ${esc(m.name)}</h1>
          <p class="page-subtitle">You hold ${myClubs.length} active club membership(s) and ${myEvents.length} event RSVP(s) this semester.</p>
        </div>
        <a class="btn" href="#clubs">Explore Club Index &rarr;</a>
      </div>

      <div class="overview-grid">
        <div>
          <div class="section-heading">
            <h2>Your Upcoming Schedule</h2>
            <a href="#events" class="mono" style="font-size:0.78rem">Full agenda &rarr;</a>
          </div>
          ${myEvents.length ? `
            <div class="agenda-list">
              ${myEvents.map((ev) => {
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
                        : '<span class="badge badge-neutral">RSVP Confirmed</span>'}
                    </div>
                  </article>
                `;
              }).join('')}
            </div>
          ` : '<div class="surface-card"><p class="muted" style="margin:0">No event RSVPs yet. Browse the Event Agenda to reserve a seat.</p></div>'}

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
          <input id="clubSearchInput" type="text" value="${esc(uiState.clubQuery)}" placeholder="Filter by club, category, or interest...">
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
                <div style="text-align:right">
                  ${joined
                    ? '<span class="badge badge-open"><span class="status-dot"></span>Joined</span>'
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

  function renderEventAgenda() {
    const m = currentMember();
    const sorted = [...store.events].sort((a, b) => a.date.localeCompare(b.date));

    return `
      <div class="page-header">
        <div>
          <span class="kicker">Campus Calendar · Semester 1</span>
          <h1 class="page-title">Event Agenda</h1>
          <p class="page-subtitle">Reserve seats for upcoming club events and earn loyalty points upon verified check-in.</p>
        </div>
        <span class="mono muted" style="font-size:0.82rem">${sorted.length} scheduled events</span>
      </div>

      <div class="agenda-list">
        ${sorted.map((ev) => {
          const club = store.clubs.find((c) => c.id === ev.clubId);
          const stamp = formatDateStamp(ev.date);
          const rsvped = m ? isRegistered(m.id, ev.id) : false;
          const full = ev.regCount >= ev.capacity;
          const pct = ev.capacity ? Math.min(100, Math.round((ev.regCount / ev.capacity) * 100)) : 0;
          return `
            <article class="agenda-card">
              <div class="date-stamp">
                <span class="date-month">${stamp.month}</span>
                <span class="date-day">${stamp.day}</span>
              </div>
              <div>
                <h2 class="agenda-title">${esc(ev.name)}</h2>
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
                ${rsvped
                  ? '<span class="badge badge-open"><span class="status-dot"></span>Going &check;</span>'
                  : full
                    ? '<button type="button" class="btn-sm" disabled>Event Full</button>'
                    : `<button type="button" class="btn-sm" data-action="rsvp-event" data-id="${esc(ev.id)}">RSVP Seat</button>`}
              </div>
            </article>
          `;
        }).join('')}
      </div>
    `;
  }

  function renderAiAdvisor() {
    const m = currentMember();
    const results = uiState.aiResults || Data.recommendClubs(store, m ? m.id : '', 'coding sustainability');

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
        <form id="aiAdvisorForm">
          <div class="field">
            <label for="aiInterestInput">What skills, hobbies, or impact areas interest you?</label>
            <textarea id="aiInterestInput" name="interest" placeholder="e.g. I enjoy open-source software, hackathons, and climate sustainability initiatives..." required>${esc(uiState.aiPrompt)}</textarea>
          </div>
          <div class="prompt-chips">
            <button type="button" class="chip-btn" data-action="ai-chip" data-text="hackathons, coding, and software systems">Coding &amp; Hackathons</button>
            <button type="button" class="chip-btn" data-action="ai-chip" data-text="sustainability, zero-waste, and community impact">Sustainability &amp; SDG</button>
            <button type="button" class="chip-btn" data-action="ai-chip" data-text="chess strategy and competitive tournaments">Strategy &amp; Chess</button>
            <button type="button" class="chip-btn" data-action="ai-chip" data-text="photography, zines, printmaking, and live music">Arts &amp; Music</button>
          </div>
          <button type="submit">Generate Recommendations</button>
        </form>

        <div class="rec-grid">
          ${results.map((item, idx) => `
            <article class="rec-card">
              <div>
                <span class="mono" style="font-size:0.72rem;color:var(--gold)">MATCH 0${idx + 1} · ${esc(item.club.category)}</span>
                <h3>${esc(item.club.name)}</h3>
                <p style="margin:0;font-size:0.86rem;color:var(--ink-secondary)">${esc(item.reason)}</p>
              </div>
              <div style="display:flex;justify-content:space-between;align-items:center;padding-top:10px;border-top:1px solid var(--rule)">
                <span class="mono muted" style="font-size:0.76rem">${item.club.memberCount}/${item.club.capacity} seats</span>
                ${item.alreadyJoined
                  ? '<span class="badge badge-open">Joined</span>'
                  : `<button type="button" class="btn-sm" data-action="join-club" data-id="${esc(item.club.id)}">Join</button>`}
              </div>
            </article>
          `).join('')}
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
          <span class="kpi-note">${store.registrations.length} total RSVPs</span>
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
    const q = uiState.memberQuery.trim().toLowerCase();
    const list = store.members.filter((m) =>
      !q || `${m.id} ${m.name} ${m.email}`.toLowerCase().includes(q)
    );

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
        <form id="memberForm">
          <input type="hidden" name="id" value="${esc(editing ? editing.id : '')}">
          <div class="form-grid">
            <div class="field"><label>Full Name<input name="name" type="text" value="${esc(editing ? editing.name : '')}" required></label></div>
            <div class="field"><label>Email<input name="email" type="email" value="${esc(editing ? editing.email : '')}" required></label></div>
            <div class="field"><label>Loyalty Points<input name="points" type="number" min="0" value="${editing ? editing.points : 0}" required></label></div>
            <div class="field"><label>Expiry Date<input name="expiry" type="date" value="${esc(editing ? editing.expiry : '2027-12-31')}" required></label></div>
          </div>
          <div style="margin-top:16px">
            <button type="submit">${editing ? 'Update Member' : 'Create Member'}</button>
          </div>
        </form>
      </section>

      <section class="surface-card">
        <div class="filter-bar" style="border-bottom:0;padding-bottom:8px">
          <div class="command-search">
            <input id="memberSearchInput" type="text" value="${esc(uiState.memberQuery)}" placeholder="Search by ID, name, or email...">
          </div>
          <span class="mono muted" style="font-size:0.78rem">${list.length} members</span>
        </div>
        <div class="table-scroll">
          <table>
            <thead><tr><th>ID</th><th>Name</th><th>Email</th><th>Pts / Tier</th><th>Expiry</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              ${list.map((m) => `
                <tr>
                  <td class="mono">${esc(m.id)}</td>
                  <td><strong>${esc(m.name)}</strong></td>
                  <td class="muted">${esc(m.email)}</td>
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
              `).join('')}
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

    return `
      <div class="page-header">
        <div>
          <span class="kicker">Admin · Society Registry</span>
          <h1 class="page-title">Manage Clubs</h1>
          <p class="page-subtitle">Capacity cannot drop below current enrolled members (enforced identically to Java ClubService).</p>
        </div>
      </div>

      <section class="surface-card">
        <div class="section-heading">
          <h2>${editing ? `Edit Society #${esc(editing.id)}` : 'Register New Club'}</h2>
          ${editing ? '<button type="button" class="btn-ghost btn-sm" data-action="cancel-edit-club">Cancel Edit</button>' : ''}
        </div>
        <form id="clubForm">
          <input type="hidden" name="id" value="${esc(editing ? editing.id : '')}">
          <div class="form-grid">
            <div class="field"><label>Club Name<input name="name" type="text" value="${esc(editing ? editing.name : '')}" required></label></div>
            <div class="field"><label>Category<input name="category" type="text" placeholder="e.g. Technology, Arts" value="${esc(editing ? editing.category : '')}" required></label></div>
            <div class="field"><label>Capacity<input name="capacity" type="number" min="1" value="${editing ? editing.capacity : 60}" required></label></div>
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
    return `
      <div class="page-header">
        <div>
          <span class="kicker">Admin · Events &amp; Verification</span>
          <h1 class="page-title">Events &amp; Attendance Check-in</h1>
          <p class="page-subtitle">Check-in verifies active membership, prior RSVP, and duplicate guard before awarding points.</p>
        </div>
      </div>

      <div class="split-two">
        <section class="surface-card">
          <div class="section-heading">
            <h2>Verified Event Check-in</h2>
          </div>
          <form id="checkinForm">
            <div class="field">
              <label>Event
                <select name="eventId" required>
                  ${store.events.map((e) => `<option value="${esc(e.id)}">${esc(e.id)} — ${esc(e.name)} (+${e.points} pts)</option>`).join('')}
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
        </section>

        <section class="surface-card">
          <div class="section-heading">
            <h2>Schedule New Event</h2>
          </div>
          <form id="eventForm">
            <div class="form-grid">
              <div class="field">
                <label>Hosting Club
                  <select name="clubId" required>
                    ${store.clubs.map((c) => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('')}
                  </select>
                </label>
              </div>
              <div class="field"><label>Event Title<input name="name" type="text" required></label></div>
              <div class="field"><label>Date<input name="date" type="date" value="2026-12-30" required></label></div>
              <div class="field"><label>Venue<input name="location" type="text" placeholder="e.g. Dewan Kuliah 1" required></label></div>
              <div class="field"><label>Capacity<input name="capacity" type="number" min="1" value="50" required></label></div>
              <div class="field"><label>Loyalty Points<input name="points" type="number" min="0" value="15" required></label></div>
            </div>
            <div style="margin-top:14px">
              <button type="submit">Create Event</button>
            </div>
          </form>
        </section>
      </div>

      <section class="surface-card" style="margin-top:22px">
        <div class="section-heading">
          <h2>Scheduled Events</h2>
          <span class="mono muted" style="font-size:0.78rem">${store.events.length} events</span>
        </div>
        <div class="table-scroll">
          <table>
            <thead><tr><th>ID</th><th>Event</th><th>Date</th><th>Venue</th><th>RSVPs</th><th>Points</th><th>Action</th></tr></thead>
            <tbody>
              ${store.events.map((e) => `
                <tr>
                  <td class="mono">${esc(e.id)}</td>
                  <td><strong>${esc(e.name)}</strong></td>
                  <td class="mono">${esc(e.date)}</td>
                  <td class="muted">${esc(e.location)}</td>
                  <td class="mono">${e.regCount} / ${e.capacity}</td>
                  <td><span class="badge badge-gold">+${e.points}</span></td>
                  <td><button type="button" class="btn-danger btn-sm" data-action="delete-event" data-id="${esc(e.id)}">Delete</button></td>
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
    if (!user) {
      els.masthead.hidden = true;
      closeDrawer();
      els.app.innerHTML = renderLogin();
      return;
    }

    const route = activeRoute();
    const items = navItemsForRole();
    els.masthead.hidden = false;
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
    if (!els.drawer.hidden) openClubDrawer(clubId);
  }

  function handleLeaveClub(clubId) {
    const m = currentMember();
    const club = store.clubs.find((c) => c.id === clubId);
    if (!m || !club) return;
    const before = store.memberships.length;
    store.memberships = store.memberships.filter((x) => !(x.memberId === m.id && x.clubId === club.id));
    if (store.memberships.length < before && club.memberCount > 0) {
      club.memberCount--;
    }
    persist();
    notify(`Left ${club.name}.`);
    render();
    if (!els.drawer.hidden) openClubDrawer(clubId);
  }

  function handleRsvpEvent(eventId) {
    const m = currentMember();
    const ev = store.events.find((e) => e.id === eventId);
    if (!m || !ev) return;
    if (m.expiry < Data.todayIso()) return notify(`Membership expired on ${m.expiry}. Renew before RSVPing.`);
    if (isRegistered(m.id, ev.id)) return notify(`Already registered for ${ev.name}.`);
    if (ev.regCount >= ev.capacity) return notify(`${ev.name} is full.`);
    store.registrations.push({ memberId: m.id, eventId: ev.id });
    ev.regCount++;
    persist();
    notify(`Seat reserved for ${ev.name}!`);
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
      if (u && p) {
        u.value = target.dataset.user || '';
        p.value = target.dataset.pin || '';
        u.focus();
      }
      return;
    }

    if (action === 'logout') {
      user = null;
      Data.saveSession(null);
      location.hash = '';
      render();
      return;
    }

    if (action === 'reset-demo') {
      store = Data.reset();
      uiState.aiResults = null;
      uiState.editingMemberId = null;
      uiState.editingClubId = null;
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
      openClubDrawer(id);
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

    if (action === 'ai-chip') {
      const box = document.getElementById('aiInterestInput');
      if (box) {
        box.value = target.dataset.text || '';
        uiState.aiPrompt = box.value;
      }
      return;
    }

    if (!isAdmin()) return;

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
      const dt = new Date(`${base}T00:00:00Z`);
      dt.setUTCFullYear(dt.getUTCFullYear() + 1);
      m.expiry = dt.toISOString().slice(0, 10);
      persist();
      notify(`Renewed ${m.name} until ${m.expiry}.`);
      render();
      return;
    }

    if (action === 'delete-member') {
      const m = store.members.find((x) => x.id === id);
      if (!m || !confirm(`Delete ${m.name} (${m.id}) and cascade memberships, RSVPs, and attendance?`)) return;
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
      persist();
      notify(`Deleted club ${club.name}.`);
      render();
      return;
    }

    if (action === 'delete-event') {
      const ev = store.events.find((e) => e.id === id);
      if (!ev || !confirm(`Delete event "${ev.name}" and its registrations?`)) return;
      store.registrations = store.registrations.filter((r) => r.eventId !== id);
      store.attendance = store.attendance.filter((a) => a.eventId !== id);
      store.events = store.events.filter((e) => e.id !== id);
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
    const raw = Object.fromEntries(new FormData(form));

    if (Object.values(raw).some((val) => /[|]/.test(String(val)))) {
      notify("The '|' character is reserved for text storage and cannot be used.");
      return;
    }

    if (form.id === 'loginForm') {
      const err = document.getElementById('loginError');
      if (uiState.loginAttempts >= 3) {
        err.textContent = 'Maximum 3 login attempts reached. Refresh the page to retry.';
        return;
      }
      const found = store.users.find(
        (u) => u.username.toLowerCase() === raw.username.trim().toLowerCase() && u.pin === raw.pin.trim()
      );
      if (found) {
        user = found;
        uiState.loginAttempts = 0;
        Data.saveSession(user);
        location.hash = defaultRoute();
        render();
        return;
      }
      uiState.loginAttempts++;
      err.textContent = `Invalid credentials. ${3 - uiState.loginAttempts} attempt(s) remaining.`;
      return;
    }

    if (form.id === 'aiAdvisorForm') {
      const m = currentMember();
      uiState.aiPrompt = raw.interest.trim();
      const recs = Data.recommendClubs(store, m ? m.id : '', uiState.aiPrompt);
      uiState.aiResults = recs;
      const summary = recs.slice(0, 2).map((r) => `${r.club.name} [${r.club.category}]`).join(' & ');
      store.aiLogs.push(
        `${Data.todayIso()} | user=${user.username} | feature=student-advisor | prompt=${uiState.aiPrompt.replace(/\s+/g, ' ')} | reply=Offline match: ${summary}`
      );
      persist();
      notify('Recommendations updated and logged.');
      render();
      return;
    }

    if (!isAdmin()) return;

    if (form.id === 'memberForm') {
      const points = Number(raw.points);
      if (points < 0) return notify('Loyalty points cannot be negative.');
      if (raw.id) {
        const existing = store.members.find((m) => m.id === raw.id);
        if (existing) {
          existing.name = raw.name.trim();
          existing.email = raw.email.trim();
          existing.points = points;
          existing.expiry = raw.expiry;
          uiState.editingMemberId = null;
          persist();
          notify(`Updated member ${existing.id}.`);
        }
      } else {
        const newMember = {
          id: Data.nextId(store.members, 'M', 3),
          name: raw.name.trim(),
          email: raw.email.trim(),
          points,
          expiry: raw.expiry
        };
        store.members.push(newMember);
        persist();
        notify(`Created member ${newMember.id}.`);
      }
      render();
      return;
    }

    if (form.id === 'clubForm') {
      const cap = Number(raw.capacity);
      const name = raw.name.trim();
      if (raw.id) {
        const existing = store.clubs.find((c) => c.id === raw.id);
        if (!existing) return;
        if (cap < existing.memberCount) {
          return notify(`Capacity (${cap}) cannot be below current members (${existing.memberCount}).`);
        }
        existing.name = name;
        existing.category = raw.category.trim();
        existing.description = raw.description.trim();
        existing.capacity = cap;
        uiState.editingClubId = null;
        persist();
        notify(`Updated ${existing.name}.`);
      } else {
        if (store.clubs.some((c) => c.name.toLowerCase() === name.toLowerCase())) {
          return notify(`A club named "${name}" already exists.`);
        }
        store.clubs.push({
          id: Data.nextId(store.clubs, '', 2),
          name,
          category: raw.category.trim(),
          description: raw.description.trim(),
          memberCount: 0,
          capacity: cap
        });
        persist();
        notify(`Added society "${name}".`);
      }
      render();
      return;
    }

    if (form.id === 'eventForm') {
      const cap = Number(raw.capacity);
      const pts = Number(raw.points);
      if (cap < 1 || pts < 0) return notify('Invalid capacity or points.');
      const created = {
        id: Data.nextId(store.events, 'E', 2),
        clubId: raw.clubId,
        name: raw.name.trim(),
        date: raw.date,
        location: raw.location.trim(),
        capacity: cap,
        regCount: 0,
        points: pts
      };
      store.events.push(created);
      persist();
      notify(`Scheduled event ${created.id} — ${created.name}.`);
      render();
      return;
    }

    if (form.id === 'checkinForm') {
      const m = store.members.find((x) => x.id === raw.memberId);
      const ev = store.events.find((x) => x.id === raw.eventId);
      const today = Data.todayIso();
      if (!m || !ev) return notify('Member or event not found.');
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
    if (event.key === 'Escape' && !els.drawer.hidden) {
      closeDrawer();
    }
  });

  window.addEventListener('hashchange', render);
  render();
})();
