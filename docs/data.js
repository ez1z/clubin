'use strict';

/**
 * ClubHub Synced Data Store & Business Rules (Web Companion)
 *
 * Mirrors the exact seed records, loyalty thresholds, validation rules,
 * report formats, and offline AI fallback implemented in the Java console core
 * (`src/clubhub/storage/DataStore.java`, `ClubService.java`, `ReportService.java`).
 */
window.ClubHubData = (() => {
  const STORAGE_KEY = 'clubhub-almanac-v2';
  const SESSION_KEY = 'clubhub-session-v2';
  const SILVER_THRESHOLD = 50;
  const GOLD_THRESHOLD = 150;

  function createSeed() {
    return {
      users: [
        { username: 'student', pin: '1234', role: 'student', memberId: 'M001' },
        { username: 'aisyah', pin: '2345', role: 'student', memberId: 'M002' },
        { username: 'weijian', pin: '3456', role: 'student', memberId: 'M003' },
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
          description: 'Student-run software guild hosting hackathons, open-source sprints, and systems workshops.',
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
        { id: 'E01', clubId: '01', name: 'Malaya Rapid Chess Open', date: '2026-12-14', location: 'Dewan Kuliah 1, FSKTM', capacity: 40, regCount: 2, points: 15 },
        { id: 'E02', clubId: '02', name: 'Winter Campus Hackathon', date: '2026-12-18', location: 'MM1 Lab, FSKTM', capacity: 80, regCount: 3, points: 30 },
        { id: 'E03', clubId: '03', name: 'Varsity Lake Sunrise 5K', date: '2026-12-21', location: 'Varsity Lake Pavilion', capacity: 100, regCount: 1, points: 15 },
        { id: 'E04', clubId: '04', name: 'Student Zine & Print Fair', date: '2026-12-26', location: 'Kompleks Perdana Siswa', capacity: 35, regCount: 1, points: 10 },
        { id: 'E05', clubId: '06', name: 'Zero-Waste Campus Audit', date: '2026-12-29', location: 'DTC Courtyard', capacity: 50, regCount: 1, points: 20 }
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
        { memberId: 'M004', eventId: 'E01' },
        { memberId: 'M001', eventId: 'E02' },
        { memberId: 'M002', eventId: 'E02' },
        { memberId: 'M003', eventId: 'E02' },
        { memberId: 'M003', eventId: 'E03' },
        { memberId: 'M002', eventId: 'E04' },
        { memberId: 'M001', eventId: 'E05' }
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

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        return JSON.parse(raw);
      }
    } catch {
      // fall through to seed
    }
    return createSeed();
  }

  function save(store) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  }

  function reset() {
    const fresh = createSeed();
    save(fresh);
    return fresh;
  }

  function loadSession() {
    try {
      return JSON.parse(sessionStorage.getItem(SESSION_KEY));
    } catch {
      return null;
    }
  }

  function saveSession(user) {
    if (!user) {
      sessionStorage.removeItem(SESSION_KEY);
    } else {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(user));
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
    if (member.expiry <= cutoff) return 'EXPIRING';
    return 'ACTIVE';
  }

  function nextId(list, prefix, padLen) {
    let max = 0;
    for (const item of list) {
      const numeric = parseInt(String(item.id).replace(prefix, ''), 10);
      if (!Number.isNaN(numeric) && numeric > max) {
        max = numeric;
      }
    }
    return prefix + String(max + 1).padStart(padLen, '0');
  }

  const STOP_WORDS = new Set([
    'and', 'the', 'for', 'with', 'into', 'from', 'that', 'this', 'have',
    'like', 'love', 'enjoy', 'want', 'some', 'more', 'about', 'club', 'clubs'
  ]);

  /** Keyword-scored local recommendation matching Java StudentMenu.offlineClubRecommendation */
  function recommendClubs(store, memberId, interestText) {
    const words = interestText
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length >= 3 && !STOP_WORDS.has(w));
    const joinedSet = new Set(
      store.memberships.filter((m) => m.memberId === memberId).map((m) => m.clubId)
    );

    const scored = store.clubs.map((club) => {
      const hay = `${club.name} ${club.category} ${club.description}`.toLowerCase();
      const matched = [];
      let score = 0;
      for (const word of words) {
        if (hay.includes(word)) {
          score += 5;
          if (!matched.includes(word)) matched.push(word);
        }
      }
      if (!joinedSet.has(club.id)) score += 2;
      if (club.memberCount < club.capacity) score += 1;
      const reason = matched.length
        ? `Matches your interest in "${matched.join(', ')}" within the ${club.category} track.`
        : !joinedSet.has(club.id)
          ? `Open ${club.category} community (${club.capacity - club.memberCount} seats available) you have not explored yet.`
          : `Active ${club.category} society aligned with your profile.`;
      return { club, score, reason, alreadyJoined: joinedSet.has(club.id) };
    });

    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, 3);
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

  function buildReportText(store, type) {
    const today = todayIso();
    const cutoff = plusDaysIso(30);
    const sep = '='.repeat(74);
    const dash = '-'.repeat(74);

    if (type === 'members') {
      let expired = 0;
      let pts = 0;
      const rows = store.members.map((m) => {
        const exp = m.expiry < today;
        if (exp) expired++;
        pts += m.points;
        return `${m.id.padEnd(6)} ${m.name.padEnd(20)} ${m.email.padEnd(25)} ${String(m.points).padEnd(6)} ${getTier(m.points).padEnd(7)} ${m.expiry} ${exp ? 'EXPIRED' : 'ACTIVE'}`;
      });
      return [
        sep,
        `  CLUBHUB MEMBERS DIRECTORY REPORT (${today})`,
        sep,
        `${'ID'.padEnd(6)} ${'Name'.padEnd(20)} ${'Email'.padEnd(25)} ${'Pts'.padEnd(6)} ${'Tier'.padEnd(7)} ${'Expiry'.padEnd(10)} Status`,
        dash,
        ...rows,
        dash,
        `Total members: ${store.members.length} | Expired: ${expired} | Combined loyalty points: ${pts}`
      ].join('\n');
    }

    if (type === 'attendance') {
      const rows = store.attendance.length
        ? store.attendance.map((a) => {
            const m = store.members.find((x) => x.id === a.memberId);
            const ev = store.events.find((x) => x.id === a.eventId);
            return `${a.date.padEnd(12)} ${a.memberId.padEnd(7)} ${(m ? m.name : '(deleted)').padEnd(20)} ${a.eventId.padEnd(6)} ${ev ? ev.name : '(deleted)'}`;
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
      const flagged = store.members.filter((m) => m.expiry <= cutoff);
      const rows = flagged.length
        ? flagged.map((m) => {
            const st = m.expiry < today ? 'EXPIRED' : 'EXPIRING SOON';
            return `${m.id.padEnd(6)} ${m.name.padEnd(20)} ${m.email.padEnd(25)} ${m.expiry.padEnd(12)} ${st}`;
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
    let filled = 0;
    let totalCap = 0;
    const rows = store.clubs.map((c) => {
      filled += c.memberCount;
      totalCap += c.capacity;
      const pct = c.capacity ? Math.round((c.memberCount / c.capacity) * 100) : 0;
      return `${c.id.padEnd(4)} ${c.name.padEnd(29)} ${c.category.padEnd(15)} ${String(c.memberCount).padStart(3)} / ${String(c.capacity).padEnd(5)} ${String(pct).padStart(3)}%`;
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
    load,
    save,
    reset,
    loadSession,
    saveSession,
    getTier,
    getTierProgress,
    memberStatus,
    nextId,
    recommendClubs,
    buildAdminInsights,
    buildReportText
  };
})();
