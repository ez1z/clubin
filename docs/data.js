'use strict';

/**
 * ClubHub Synced Data Store & Business Rules (Web Companion)
 *
 * Mirrors the exact seed records, loyalty thresholds, validation rules,
 * report formats, and offline AI fallback implemented in the Java console core
 * (`src/storage/DataStore.java`, `ClubService.java`, `ReportService.java`).
 */
window.ClubHubData = (() => {
  const STORAGE_KEY = 'clubhub-almanac-v3';
  const SESSION_KEY = 'clubhub-session-v3';
  const ATTEMPTS_KEY = 'clubhub-login-attempts-v3';
  const SILVER_THRESHOLD = 50;
  const GOLD_THRESHOLD = 150;

  // ---------- Salted SHA-256 PIN Hashing (matches Java PinHasher) ----------

  const SHA256_K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ];

  function rotr(x, n) {
    return (x >>> n) | (x << (32 - n));
  }

  function sha256Hex(str) {
    const bytes = new TextEncoder().encode(String(str ?? ''));
    const bitLen = bytes.length * 8;
    const totalLen = Math.ceil((bytes.length + 9) / 64) * 64;
    const padded = new Uint8Array(totalLen);
    padded.set(bytes);
    padded[bytes.length] = 0x80;
    const view = new DataView(padded.buffer);
    view.setUint32(totalLen - 8, Math.floor(bitLen / 0x100000000), false);
    view.setUint32(totalLen - 4, bitLen >>> 0, false);

    let h0 = 0x6a09e667;
    let h1 = 0xbb67ae85;
    let h2 = 0x3c6ef372;
    let h3 = 0xa54ff53a;
    let h4 = 0x510e527f;
    let h5 = 0x9b05688c;
    let h6 = 0x1f83d9ab;
    let h7 = 0x5be0cd19;

    const w = new Uint32Array(64);
    for (let offset = 0; offset < totalLen; offset += 64) {
      for (let i = 0; i < 16; i++) {
        w[i] = view.getUint32(offset + i * 4, false);
      }
      for (let i = 16; i < 64; i++) {
        const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
        const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
      }

      let a = h0;
      let b = h1;
      let c = h2;
      let d = h3;
      let e = h4;
      let f = h5;
      let g = h6;
      let h = h7;

      for (let i = 0; i < 64; i++) {
        const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
        const ch = (e & f) ^ (~e & g);
        const temp1 = (h + S1 + ch + SHA256_K[i] + w[i]) >>> 0;
        const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
        const maj = (a & b) ^ (a & c) ^ (b & c);
        const temp2 = (S0 + maj) >>> 0;

        h = g;
        g = f;
        f = e;
        e = (d + temp1) >>> 0;
        d = c;
        c = b;
        b = a;
        a = (temp1 + temp2) >>> 0;
      }

      h0 = (h0 + a) >>> 0;
      h1 = (h1 + b) >>> 0;
      h2 = (h2 + c) >>> 0;
      h3 = (h3 + d) >>> 0;
      h4 = (h4 + e) >>> 0;
      h5 = (h5 + f) >>> 0;
      h6 = (h6 + g) >>> 0;
      h7 = (h7 + h) >>> 0;
    }

    return [h0, h1, h2, h3, h4, h5, h6, h7]
      .map((x) => x.toString(16).padStart(8, '0'))
      .join('');
  }

  function randomSaltHex() {
    const bytes = new Uint8Array(16);
    const cryptoObj = globalThis.crypto || (typeof window !== 'undefined' ? window.crypto : null);
    if (!cryptoObj || typeof cryptoObj.getRandomValues !== 'function') {
      throw new Error('Secure random generator unavailable.');
    }
    cryptoObj.getRandomValues(bytes);
    return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  }

  function hashPin(pin, salt = randomSaltHex()) {
    return `sha256$${salt}$${sha256Hex(`${salt}:${pin}`)}`;
  }

  function isHashedPin(stored) {
    if (typeof stored !== 'string' || !stored.startsWith('sha256$')) return false;
    const parts = stored.split('$');
    return parts.length === 3 && Boolean(parts[1]) && Boolean(parts[2]);
  }

  function verifyPin(pin, stored) {
    if (typeof pin !== 'string' || typeof stored !== 'string') return false;
    if (isHashedPin(stored)) {
      const parts = stored.split('$');
      const computed = hashPin(pin, parts[1]);
      if (computed.length !== stored.length) return false;
      let diff = 0;
      for (let i = 0; i < computed.length; i++) {
        diff |= computed.charCodeAt(i) ^ stored.charCodeAt(i);
      }
      return diff === 0;
    }
    return stored === pin;
  }

  function createSeed() {
    return {
      seq: { member: 4, club: 6, event: 6 },
      users: [
        { username: 'student', pinHash: hashPin('1234'), role: 'student', memberId: 'M001' },
        { username: 'aisyah', pinHash: hashPin('2345'), role: 'student', memberId: 'M002' },
        { username: 'weijian', pinHash: hashPin('3456'), role: 'student', memberId: 'M003' },
        { username: 'arjun', pinHash: hashPin('5678'), role: 'student', memberId: 'M004' },
        { username: 'admin', pinHash: hashPin('4321'), role: 'admin', memberId: '-' }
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

    for (const u of store.users) {
      if (u && !isHashedPin(u.pinHash)) {
        u.pinHash = hashPin(String(u.pinHash ?? u.pin ?? ''));
      }
      if (u && 'pin' in u) {
        delete u.pin;
      }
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
          const needsMigration = parsed.users.some((u) => !u || !isHashedPin(u.pinHash) || 'pin' in u);
          const reconciled = reconcileStore(parsed);
          if (needsMigration) {
            save(reconciled);
          }
          return reconciled;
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

  // ---------- Student Sign-Up Validators & Registration ----------

  function isFourDigitPin(pin) {
    return /^\d{4}$/.test(String(pin ?? '').trim());
  }

  function isWeakPin(pin) {
    return /^(\d)\1{3}$/.test(String(pin ?? '').trim());
  }

  function isValidUsername(username) {
    return /^[A-Za-z][A-Za-z0-9_]{2,19}$/.test(String(username ?? '').trim());
  }

  function isUmStudentEmail(email) {
    return /^[a-z0-9._-]+@siswa\.um\.edu\.my$/.test(String(email ?? '').trim().toLowerCase());
  }

  function isValidFullName(name) {
    const clean = String(name ?? '').trim();
    return clean.length >= 2 && clean.length <= 60 && !/\|/.test(clean) && /\p{L}/u.test(clean);
  }

  function registerStudent(store, { fullName, email, username, pin, pinConfirm }) {
    const cleanName = String(fullName ?? '').trim();
    if (!isValidFullName(cleanName)) {
      return {
        ok: false,
        field: 'fullName',
        error: 'Full name must be 2-60 characters and contain at least one letter.'
      };
    }

    const cleanEmail = String(email ?? '').trim().toLowerCase();
    if (!isUmStudentEmail(cleanEmail)) {
      return {
        ok: false,
        field: 'email',
        error: 'Please enter a valid UM student email ending in @siswa.um.edu.my.'
      };
    }
    if (store.members.some((m) => m.email.toLowerCase() === cleanEmail)) {
      return {
        ok: false,
        field: 'email',
        error: `Email "${cleanEmail}" is already registered.`
      };
    }

    const cleanUser = String(username ?? '').trim();
    if (!isValidUsername(cleanUser)) {
      return {
        ok: false,
        field: 'signupUser',
        error: 'Username must be 3-20 characters, start with a letter, and use only letters, digits, or _.'
      };
    }
    if (store.users.some((u) => u.username.toLowerCase() === cleanUser.toLowerCase())) {
      return {
        ok: false,
        field: 'signupUser',
        error: `Username "${cleanUser}" is already taken.`
      };
    }

    const cleanPin = String(pin ?? '').trim();
    if (!isFourDigitPin(cleanPin)) {
      return {
        ok: false,
        field: 'signupPin',
        error: 'PIN must be a 4-digit number.'
      };
    }
    if (isWeakPin(cleanPin)) {
      return {
        ok: false,
        field: 'signupPin',
        error: 'Please choose a stronger PIN (avoid 4 identical digits like 1111).'
      };
    }

    const cleanConfirm = String(pinConfirm ?? '').trim();
    if (cleanPin !== cleanConfirm) {
      return {
        ok: false,
        field: 'signupPinConfirm',
        error: 'PINs do not match.'
      };
    }

    const id = allocateId(store, 'member', 'M', 3);
    const member = {
      id,
      name: cleanName,
      email: cleanEmail,
      points: 0,
      expiry: addOneYearIso(todayIso())
    };
    const account = {
      username: cleanUser,
      pinHash: hashPin(cleanPin),
      role: 'student',
      memberId: id
    };
    store.members.push(member);
    store.users.push(account);
    return { ok: true, member, account };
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
    sha256Hex,
    hashPin,
    isHashedPin,
    verifyPin,
    isFourDigitPin,
    isWeakPin,
    isValidUsername,
    isUmStudentEmail,
    isValidFullName,
    registerStudent,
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
