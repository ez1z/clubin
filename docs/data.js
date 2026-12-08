'use strict';

/**
 * ClubHub Synced Data Store & Business Rules (Web Companion)
 *
 * Mirrors the exact seed records, loyalty thresholds, validation rules,
 * report formats, and offline AI fallback implemented in the Java console core
 * (`src/clubhub/storage/DataStore.java`, `ClubService.java`, `ReportService.java`).
 */
window.ClubHubData = (() => {
  const STORAGE_KEY = 'clubhub-almanac-v3';
  const SESSION_KEY = 'clubhub-session-v3';
  const ATTEMPTS_KEY = 'clubhub-login-attempts-v3';
  const SILVER_THRESHOLD = 50;
  const GOLD_THRESHOLD = 150;

  function createSeed() {
    return {
      seq: { member: 4, club: 6, event: 6 },
      users: [
        { username: 'student', pin: '1234', role: 'student', memberId: 'M001' },
        { username: 'aisyah', pin: '2345', role: 'student', memberId: 'M002' },
        { username: 'weijian', pin: '3456', role: 'student', memberId: 'M003' },
        { username: 'arjun', pin: '5678', role: 'student', memberId: 'M004' },
        { username: 'admin', pin: '4321', role: 'admin', memberId: '-' }
      ],
      members: [
        { id: 'M001', name: 'Nurul Izzah', email: 'izzah@siswa.um.edu.my', points: 165, expiry: '2027-12-31' },
        { id: 'M002', name: 'Aisyah Rahman', email: 'aisyah@siswa.um.edu.my', points: 85, expiry: '2026-12-28' },
        { id: 'M003', name: 'Lim Wei Jian', email: 'weijian@siswa.um.edu.my', points: 35, expiry: '2027-06-30' },
        { id: 'M004', name: 'Arjun Nair', email: 'arjun@siswa.um.edu.my', points: 110, expiry: '2026-11-15' }
      ],
      clubs: [
        {
          id: '01',
          name: 'UM Chess Society',
          category: 'Strategy',
          description: 'Weekly classical and blitz matches, tactical study circles, and inter-varsity leagues.',
          memberCount: 2,
          capacity: 80
        },
        {
          id: '02',
          name: 'Computer Science Society',
          category: 'Technology',
          description: 'Student-run coding and software guild hosting hackathons, AI & open-source sprints, and systems workshops.',
          memberCount: 3,
          capacity: 120
        },
        {
          id: '03',
          name: 'Varsity Athletics Collective',
          category: 'Athletics',
          description: 'Track sessions, weekend trail runs around Varsity Lake, and inter-college tournaments.',
          memberCount: 2,
          capacity: 150
        },
        {
          id: '04',
          name: 'Visual Arts & Print Studio',
          category: 'Arts',
          description: 'Editorial zines, screen printing, campus exhibitions, and documentary photography walks.',
          memberCount: 1,
          capacity: 45
        },
        {
          id: '05',
          name: 'Malaya Chamber Ensemble',
          category: 'Music',
          description: 'Acoustic ensemble rehearsals, indie showcases, and semester recitals at DTC.',
          memberCount: 1,
          capacity: 60
        },
        {
          id: '06',
          name: 'Green Campus Initiative',
          category: 'Sustainability',
          description: 'Zero-waste drives, urban composting, and SDG community outreach across Klang Valley.',
          memberCount: 1,
          capacity: 90
        }
      ],
      events: [
        { id: 'E01', clubId: '01', name: 'Malaya Rapid Chess Open', date: '2026-12-06', location: 'Dewan Kuliah 1, FSKTM', capacity: 40, regCount: 2, points: 15 },
        { id: 'E02', clubId: '02', name: 'Git & Open-Source Sprint', date: '2026-12-07', location: 'MM2 Lab, FSKTM', capacity: 60, regCount: 2, points: 20 },
        { id: 'E03', clubId: '02', name: 'Winter Campus Hackathon', date: '2026-12-18', location: 'MM1 Lab, FSKTM', capacity: 80, regCount: 3, points: 30 },
        { id: 'E04', clubId: '03', name: 'Varsity Lake Sunrise 5K', date: '2026-12-21', location: 'Varsity Lake Pavilion', capacity: 100, regCount: 1, points: 15 },
        { id: 'E05', clubId: '04', name: 'Student Zine & Print Fair', date: '2026-12-26', location: 'Kompleks Perdana Siswa', capacity: 35, regCount: 1, points: 10 },
        { id: 'E06', clubId: '06', name: 'Zero-Waste Campus Audit', date: '2026-12-29', location: 'DTC Courtyard', capacity: 50, regCount: 1, points: 20 }
      ],
      memberships: [
        { memberId: 'M001', clubId: '01' },
        { memberId: 'M001', clubId: '02' },
        { memberId: 'M001', clubId: '06' },
        { memberId: 'M002', clubId: '02' },
        { memberId: 'M002', clubId: '04' },
        { memberId: 'M003', clubId: '02' },
        { memberId: 'M003', clubId: '03' },
        { memberId: 'M003', clubId: '05' },
        { memberId: 'M004', clubId: '01' },
        { memberId: 'M004', clubId: '03' }
      ],
      registrations: [
        { memberId: 'M001', eventId: 'E01' },
        { memberId: 'M003', eventId: 'E01' },
        { memberId: 'M002', eventId: 'E02' },
        { memberId: 'M001', eventId: 'E02' },
        { memberId: 'M001', eventId: 'E03' },
        { memberId: 'M002', eventId: 'E03' },
        { memberId: 'M003', eventId: 'E03' },
        { memberId: 'M003', eventId: 'E04' },
        { memberId: 'M002', eventId: 'E05' },
        { memberId: 'M001', eventId: 'E06' }
      ],
      attendance: [
        { memberId: 'M001', eventId: 'E01', date: '2026-12-06' },
        { memberId: 'M002', eventId: 'E02', date: '2026-12-07' }
      ],
      aiLogs: [
        '2026-12-08 | user=student | feature=student-advisor | prompt=coding and sustainability | reply=Top match: Computer Science Society [Technology] & Green Campus Initiative [Sustainability].'
      ]
    };
  }

  function todayIso() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function plusDaysIso(days) {
    const dt = new Date();
    dt.setDate(dt.getDate() + days);
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const d = String(dt.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  /** Adds 1 calendar year to an ISO yyyy-mm-dd date, clamping Feb 29 to Feb 28 like Java LocalDate.plusYears(1). */
  function addOneYearIso(isoDate) {
    const parts = String(isoDate).split('-').map((n) => parseInt(n, 10));
    if (parts.length !== 3 || parts.some(Number.isNaN)) {
      return addOneYearIso(todayIso());
    }
    const nextYear = parts[0] + 1;
    const month = parts[1];
    let day = parts[2];
    const isLeap = (nextYear % 4 === 0 && nextYear % 100 !== 0) || nextYear % 400 === 0;
    if (month === 2 && day === 29 && !isLeap) {
      day = 28;
    }
    return `${nextYear}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  }

  function isValidStore(obj) {
    if (!obj || typeof obj !== 'object') return false;
    const requiredArrays = [
      'users', 'members', 'clubs', 'events',
      'memberships', 'registrations', 'attendance', 'aiLogs'
    ];
    return requiredArrays.every((key) => Array.isArray(obj[key]));
  }

  function reconcileStore(store) {
    const memberIds = new Set(store.members.map((m) => m.id));
    const clubIds = new Set(store.clubs.map((c) => c.id));
    const eventIds = new Set(store.events.map((e) => e.id));

    const seenMem = new Set();
    store.memberships = store.memberships.filter((m) => {
      if (!m || !memberIds.has(m.memberId) || !clubIds.has(m.clubId)) return false;
      const key = `${m.memberId}|${m.clubId}`;
      if (seenMem.has(key)) return false;
      seenMem.add(key);
      return true;
    });

    const seenReg = new Set();
    store.registrations = store.registrations.filter((r) => {
      if (!r || !memberIds.has(r.memberId) || !eventIds.has(r.eventId)) return false;
      const key = `${r.memberId}|${r.eventId}`;
      if (seenReg.has(key)) return false;
      seenReg.add(key);
      return true;
    });

    for (const club of store.clubs) {
      club.memberCount = store.memberships.filter((m) => m.clubId === club.id).length;
    }
    for (const ev of store.events) {
      ev.regCount = store.registrations.filter((r) => r.eventId === ev.id).length;
    }

    if (!store.seq || typeof store.seq !== 'object') {
      store.seq = { member: 0, club: 0, event: 0 };
    }
    for (const m of store.members) {
      const n = parseInt(String(m.id).replace(/^M/i, ''), 10);
      if (!Number.isNaN(n) && n > (store.seq.member || 0)) store.seq.member = n;
    }
    for (const c of store.clubs) {
      const n = parseInt(String(c.id), 10);
      if (!Number.isNaN(n) && n > (store.seq.club || 0)) store.seq.club = n;
    }
    for (const e of store.events) {
      const n = parseInt(String(e.id).replace(/^E/i, ''), 10);
      if (!Number.isNaN(n) && n > (store.seq.event || 0)) store.seq.event = n;
    }
    return store;
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (isValidStore(parsed)) {
          return reconcileStore(parsed);
        }
      }
    } catch {
      // fall through to clean seed
    }
    const fresh = createSeed();
    save(fresh);
    return fresh;
  }

  function save(store) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    } catch {
      // ignore storage quota errors in restricted browsing modes
    }
  }

  function reset() {
    const fresh = createSeed();
    save(fresh);
    saveAttempts(0);
    return fresh;
  }

  function loadSession() {
    try {
      const parsed = JSON.parse(sessionStorage.getItem(SESSION_KEY));
      if (parsed && typeof parsed.username === 'string' && typeof parsed.role === 'string') {
        return {
          username: parsed.username,
          role: parsed.role,
          memberId: parsed.memberId || '-'
        };
      }
    } catch {
      // ignore invalid session payload
    }
    return null;
  }

  function saveSession(user) {
    try {
      if (!user) {
        sessionStorage.removeItem(SESSION_KEY);
      } else {
        // Never store plaintext PIN in sessionStorage
        sessionStorage.setItem(SESSION_KEY, JSON.stringify({
          username: user.username,
          role: user.role,
          memberId: user.memberId || '-'
        }));
      }
    } catch {
      // ignore storage restrictions
    }
  }

  function loadAttempts() {
    try {
      const n = parseInt(sessionStorage.getItem(ATTEMPTS_KEY) || '0', 10);
      return Number.isNaN(n) || n < 0 ? 0 : n;
    } catch {
      return 0;
    }
  }

  function saveAttempts(count) {
    try {
      if (!count) {
        sessionStorage.removeItem(ATTEMPTS_KEY);
      } else {
        sessionStorage.setItem(ATTEMPTS_KEY, String(count));
      }
    } catch {
      // ignore storage restrictions
    }
  }

  function getTier(points) {
    if (points >= GOLD_THRESHOLD) return 'Gold';
    if (points >= SILVER_THRESHOLD) return 'Silver';
    return 'Bronze';
  }

  function getTierProgress(points) {
    if (points >= GOLD_THRESHOLD) {
      return { percent: 100, note: 'Gold tier unlocked' };
    }
    if (points >= SILVER_THRESHOLD) {
      const pct = Math.round(((points - SILVER_THRESHOLD) / (GOLD_THRESHOLD - SILVER_THRESHOLD)) * 100);
      return { percent: pct, note: `${GOLD_THRESHOLD - points} pts to Gold` };
    }
    const pct = Math.round((points / SILVER_THRESHOLD) * 100);
    return { percent: pct, note: `${SILVER_THRESHOLD - points} pts to Silver` };
  }

  function memberStatus(member) {
    const today = todayIso();
    const cutoff = plusDaysIso(30);
    if (member.expiry < today) return 'EXPIRED';
    if (member.expiry <= cutoff) return 'EXPIRING SOON';
    return 'ACTIVE';
  }

  /** Monotonic ID generator matching DataStore.java high-water counters. */
  function allocateId(store, kind, prefix, padLen) {
    if (!store.seq || typeof store.seq !== 'object') {
      reconcileStore(store);
    }
    const nextNum = (store.seq[kind] || 0) + 1;
    store.seq[kind] = nextNum;
    return prefix + String(nextNum).padStart(padLen, '0');
  }

  const STOP_WORDS = new Set([
    'and', 'the', 'for', 'with', 'into', 'from', 'that', 'this', 'have',
    'like', 'love', 'enjoy', 'want', 'some', 'more', 'about', 'club', 'clubs'
  ]);
  const ALLOWED_SHORT = new Set(['ai', 'ml', 'ui', 'ux', 'cs', 'it', 'sdg']);

  function isSearchKeyword(word) {
    if (!word) return false;
    if (ALLOWED_SHORT.has(word)) return true;
    return word.length >= 3 && !STOP_WORDS.has(word);
  }

  function matchesClubTokens(tokens, query) {
    for (const tok of tokens) {
      if (tok === query) return true;
      if (query.length >= 4 && (tok.startsWith(query) || (tok.length >= 4 && query.startsWith(tok)))) {
        return true;
      }
      if (query.length === 3 && tok.startsWith(query) && tok.length <= 5) {
        return true;
      }
    }
    return false;
  }

  /** Keyword-scored local recommendation matching Java StudentMenu.offlineClubRecommendation */
  function recommendClubs(store, memberId, interestText) {
    const words = String(interestText || '')
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter(isSearchKeyword);
    const joinedSet = new Set(
      store.memberships.filter((m) => m.memberId === memberId).map((m) => m.clubId)
    );

    const scored = store.clubs.map((club) => {
      const tokens = `${club.name} ${club.category} ${club.description}`
        .toLowerCase()
        .split(/[^a-z0-9]+/)
        .filter(Boolean);
      const matched = [];
      let score = 0;
      for (const word of words) {
        if (matchesClubTokens(tokens, word)) {
          score += 5;
          if (!matched.includes(word)) matched.push(word);
        }
      }
      if (!joinedSet.has(club.id)) score += 2;
      if (club.memberCount < club.capacity) score += 1;
      const openSeats = Math.max(0, club.capacity - club.memberCount);
      const reason = matched.length
        ? `Matches your interest in "${matched.join(', ')}" within the ${club.category} track.`
        : !joinedSet.has(club.id)
          ? `Open ${club.category} community (${openSeats} seats available) you have not explored yet.`
          : `Active ${club.category} society aligned with your profile.`;
      return { club, score, matchedCount: matched.length, reason, alreadyJoined: joinedSet.has(club.id) };
    });

    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, 3);
  }

  function sanitizeLogField(text) {
    return String(text ?? '')
      .replace(/[\r\n]+/g, ' ')
      .replace(/\|/g, '/')
      .replace(/\s+/g, ' ')
      .trim();
  }

  /** Mirrors Java AdminMenu.buildOfflineInsights */
  function buildAdminInsights(store) {
    const cutoff = plusDaysIso(30);
    const needRenewal = store.members.filter((m) => m.expiry <= cutoff);
    const sortedClubs = [...store.clubs].sort((a, b) => a.memberCount - b.memberCount);
    const lowest = sortedClubs[0];
    const checkInRate = store.registrations.length
      ? Math.round((store.attendance.length / store.registrations.length) * 100)
      : 0;
    return [
      `Priority 1 (Retention): ${needRenewal.length} member(s) are expired or expiring within 30 days (${needRenewal.map((m) => m.name).join(', ') || 'none'}). Run the Expiring Report to send renewal notices.`,
      lowest
        ? `Priority 2 (Growth): Promote ${lowest.name} (${lowest.memberCount}/${lowest.capacity} seats filled) during upcoming campus events to balance society participation.`
        : '',
      `Priority 3 (Turnout): Verified check-in conversion currently stands at ${checkInRate}% (${store.attendance.length} of ${store.registrations.length} RSVPs checked in).`
    ].filter(Boolean);
  }

  function fit(value, maxLen) {
    const str = String(value ?? '');
    if (str.length <= maxLen) return str;
    return str.slice(0, maxLen - 1) + '~';
  }

  function buildReportText(store, type) {
    const today = todayIso();
    const cutoff = plusDaysIso(30);

    if (type === 'members') {
      const sep = '='.repeat(94);
      const dash = '-'.repeat(94);
      let expired = 0;
      let expiringSoon = 0;
      let pts = 0;
      const rows = store.members.map((m) => {
        const st = memberStatus(m);
        if (st === 'EXPIRED') expired++;
        else if (st === 'EXPIRING SOON') expiringSoon++;
        pts += m.points;
        return `${fit(m.id, 6).padEnd(6)} ${fit(m.name, 20).padEnd(20)} ${fit(m.email, 25).padEnd(25)} ${String(m.points).padEnd(6)} ${getTier(m.points).padEnd(7)} ${m.expiry.padEnd(11)} ${st}`;
      });
      return [
        sep,
        `  CLUBHUB MEMBERS DIRECTORY REPORT (${today})`,
        sep,
        `${'ID'.padEnd(6)} ${'Name'.padEnd(20)} ${'Email'.padEnd(25)} ${'Pts'.padEnd(6)} ${'Tier'.padEnd(7)} ${'Expiry'.padEnd(11)} Status`,
        dash,
        ...rows,
        dash,
        `Total members: ${store.members.length} | Expired: ${expired} | Expiring soon: ${expiringSoon} | Combined loyalty points: ${pts}`
      ].join('\n');
    }

    if (type === 'attendance') {
      const sep = '='.repeat(76);
      const dash = '-'.repeat(76);
      const rows = store.attendance.length
        ? store.attendance.map((a) => {
            const m = store.members.find((x) => x.id === a.memberId);
            const ev = store.events.find((x) => x.id === a.eventId);
            return `${fit(a.date, 12).padEnd(12)} ${fit(a.memberId, 7).padEnd(7)} ${fit(m ? m.name : '(deleted)', 20).padEnd(20)} ${fit(a.eventId, 6).padEnd(6)} ${fit(ev ? ev.name : '(deleted)', 27)}`;
          })
        : ['No verified attendance records found.'];
      return [
        sep,
        `  CLUBHUB EVENT ATTENDANCE REPORT (${today})`,
        sep,
        `${'Check-in'.padEnd(12)} ${'Member'.padEnd(7)} ${'Member Name'.padEnd(20)} ${'Event'.padEnd(6)} Event Title`,
        dash,
        ...rows,
        dash,
        `Total verified check-ins: ${store.attendance.length}`
      ].join('\n');
    }

    if (type === 'expiring') {
      const sep = '='.repeat(80);
      const dash = '-'.repeat(80);
      const flagged = store.members.filter((m) => m.expiry <= cutoff);
      const rows = flagged.length
        ? flagged.map((m) => {
            const st = memberStatus(m);
            return `${fit(m.id, 6).padEnd(6)} ${fit(m.name, 20).padEnd(20)} ${fit(m.email, 25).padEnd(25)} ${m.expiry.padEnd(12)} ${st}`;
          })
        : ['No memberships are expired or expiring within 30 days.'];
      return [
        sep,
        `  CLUBHUB EXPIRING MEMBERSHIPS REPORT (${today} to ${cutoff})`,
        sep,
        `${'ID'.padEnd(6)} ${'Name'.padEnd(20)} ${'Email'.padEnd(25)} ${'Expiry'.padEnd(12)} Status`,
        dash,
        ...rows,
        dash,
        `Total flagged memberships: ${flagged.length}`
      ].join('\n');
    }

    // clubs summary
    const sep = '='.repeat(74);
    const dash = '-'.repeat(74);
    let filled = 0;
    let totalCap = 0;
    const rows = store.clubs.map((c) => {
      filled += c.memberCount;
      totalCap += c.capacity;
      const pct = c.capacity ? Math.round((c.memberCount / c.capacity) * 100) : 0;
      return `${fit(c.id, 4).padEnd(4)} ${fit(c.name, 29).padEnd(29)} ${fit(c.category, 15).padEnd(15)} ${String(c.memberCount).padStart(3)} / ${String(c.capacity).padEnd(5)} ${String(pct).padStart(3)}%`;
    });
    const totalPct = totalCap ? Math.round((filled / totalCap) * 100) : 0;
    return [
      sep,
      `  CLUBHUB CAMPUS CLUBS UTILISATION REPORT (${today})`,
      sep,
      `${'ID'.padEnd(4)} ${'Club Name'.padEnd(29)} ${'Category'.padEnd(15)} ${'Seats'.padEnd(11)} Fill %`,
      dash,
      ...rows,
      dash,
      `Total clubs: ${store.clubs.length} | Seats filled: ${filled} / ${totalCap} (${totalPct}%)`
    ].join('\n');
  }

  return {
    todayIso,
    plusDaysIso,
    addOneYearIso,
    load,
    save,
    reset,
    loadSession,
    saveSession,
    loadAttempts,
    saveAttempts,
    getTier,
    getTierProgress,
    memberStatus,
    allocateId,
    recommendClubs,
    sanitizeLogField,
    buildAdminInsights,
    buildReportText
  };
})();
