# ClubHub — Campus Club & Society Management System

[![ClubHub CI](https://github.com/ez1z/clubin/actions/workflows/ci.yml/badge.svg)](https://github.com/ez1z/clubin/actions/workflows/ci.yml)

**WIX1002 Fundamentals of Programming Group Assignment & FOP Hackathon Entry**  
**Track:** Campus Club / Society Management System  
**Live Web Companion (GitHub Pages):** https://ez1z.github.io/clubin/

ClubHub is a pure-Java `Scanner` console application backed by plain arrays and
pipe-delimited `.txt` persistence, paired with a standalone **University Editorial
Almanac** web companion in `docs/`. Students discover and join societies, RSVP
for campus events, earn loyalty tier points (**Bronze / Silver / Gold**), and
consult an **AI Club Advisor** routed through `AIHelper`. Administrators run an
operations desk for member/club/event CRUD, verified event check-in, `.txt`
report generation, and **AI Engagement Insights**.

---

## UN Sustainable Development Goals (SDG) Alignment

- **SDG 4 — Quality Education:** Co-curricular clubs build teamwork, leadership,
  and technical craft alongside formal coursework. ClubHub lowers barriers to
  discovering campus societies and uses an AI advisor to connect students with
  relevant learning communities.
- **SDG 11 — Sustainable Cities & Communities:** A transparent, well-managed hub
  for campus events, attendance, and renewals keeps university student
  communities inclusive, active, and resilient.

---

## Quick Start (Evaluator Instructions)

### Prerequisites
- JDK 8 or later (verified with JDK 17 targeting `--release 8`)
- Works in **NetBeans**, IntelliJ IDEA, VS Code, or directly from the terminal

### Build & Package Runnable JAR

```powershell
# Windows (PowerShell)
.\build.ps1
java -jar dist\clubhub.jar
```

```bash
# macOS / Linux
./build.sh
java -jar dist/clubhub.jar
```

### Compile & Run Manually from Terminal

**Windows (PowerShell):**
```powershell
New-Item -ItemType Directory -Force -Path build | Out-Null
$sources = Get-ChildItem -Path src -Recurse -Filter *.java | ForEach-Object { $_.FullName }
javac -encoding UTF-8 -d build $sources
java -cp build app.ClubHubApp
```

**macOS / Linux:**
```bash
mkdir -p build
javac -encoding UTF-8 -d build $(find src -name "*.java")
java -cp build app.ClubHubApp
```

**NetBeans:**
1. Create or open a Java Application project pointing its Source Package Folder to `src/`.
2. Set the Main Class to `app.ClubHubApp`.
3. Run the project — starter data is created automatically in `data/` on first run.

### Student Sign Up (Self-Registration)

New students can self-register in both the Java console (main menu option `2`) and the web companion (**Create Account** tab):
- **Full Name:** 2–60 characters, containing at least one letter (no `|`).
- **UM Student Email:** Must end with `@siswa.um.edu.my` (unique across members).
- **Username:** 3–20 characters starting with a letter (`A-Z`, `a-z`, `0-9`, `_`, unique).
- **4-Digit PIN + Confirm:** Numeric 4-digit PIN (rejects weak all-same-digit PINs such as `1111`).
- Automatically provisions a linked `Member` record at **Bronze** tier (`0 pts`, 1-year validity) and signs the student in. Students can also update their PIN later via console option `8` (**Change my PIN**).

### Demo Accounts (Main Menu Option `3` for Overview)

| Role | Username | PIN | Profile Notes |
|---|---|---|---|
| Student | `student` | `1234` | Nurul Izzah (`M001`) — 165 pts, Gold tier |
| Student | `aisyah` | `2345` | Aisyah Rahman (`M002`) — expiring within 30 days |
| Student | `weijian` | `3456` | Lim Wei Jian (`M003`) — 35 pts, Bronze tier |
| Student | `arjun` | `5678` | Arjun Nair (`M004`) — expired membership |
| Admin | `admin` | `4321` | Full Operations Desk, Check-in, Reports & AI Insights |

---

## Security & Deployment Notes

- **Salted SHA-256 PIN Hashing:** Both the Java core (`PinHasher`) and the web companion (`docs/data.js`) store PINs in the byte-identical format `sha256$<16-byte-hex-salt>$<64-char-hex-digest>` using `SHA-256(salt + ":" + pin)`. Legacy plaintext `users.txt` or `localStorage` entries are automatically upgraded on load.
- **Auth & Input Guards:** Login enforces a 3-attempt guard; all user inputs reject the reserved `|` delimiter so pipe-delimited `.txt` files cannot be corrupted.
- **Secret Handling:** `config.txt` holds `ILMU_API_KEY` and is gitignored — never committed to GitHub.
- **Deployment Architecture:** The Java console application (`src/`, packaged to `dist/clubhub.jar`) is the persistent `.txt` system of record. The static web companion in `docs/` deploys cleanly via GitHub Pages (with `.nojekyll`) and stores browser-session edits locally in `localStorage`.

---

## AI Assistant Setup (`config.txt`)

Every AI request in ClubHub passes through `ai.AIHelper` and its
`String ask(String prompt)` method using `java.net.HttpURLConnection` and manual
`String`-based JSON construction/parsing (zero external libraries).

1. Copy `config.example.txt` to `config.txt` in the repository root.
2. Open `config.txt` and replace the placeholder with your ILMUCode API key:
   ```text
   ILMU_API_KEY=your-real-api-key
   ```
3. Run `ClubHubApp`, choose `1` to log in as `student` (option `7` in portal) or `admin` (option `7` in desk).

**GitHub Actions CI Secret (Optional):** In GitHub, go to **Settings → Secrets and variables → Actions → New repository secret** and add `ILMU_API_KEY` (plus optional `AI_ENDPOINT` / `AI_MODEL`). When `config.txt` is absent in CI, `AIHelper` reads these environment variables automatically; if no secret is set, CI still passes by verifying the offline fallback.

> **Security & Offline Fallback:** `config.txt` is listed in `.gitignore` and is
> never committed to GitHub. When `config.txt` is missing, the key is invalid, or
> there is no internet connection, `AIHelper` throws `AIServiceException`. The
> caller catches it, prints a clear fallback notice, computes a keyword-matched
> local recommendation/summary, and keeps the rest of the program running. Every
> AI reply shown to a user is appended to `data/ai_log.txt`.

---

## Repository Structure

```text
.
├── README.md                     # Project overview, run guide, file formats, evaluator setup
├── SUBMISSION.md                 # Hackathon submission checklist & rubric mapping
├── DEMO.md                       # 3-minute hackathon pitch & live demo script
├── build.ps1                     # Windows build & runnable JAR packager (dist/clubhub.jar)
├── build.sh                      # Linux/macOS build & runnable JAR packager
├── config.example.txt            # Template API configuration (copy to config.txt)
├── .gitattributes                # Enforces LF line endings on shell scripts
├── .gitignore                    # Excludes config.txt, .env, build/, dist/, data/, reports/
├── .github/workflows/ci.yml      # GitHub Actions CI (JDK 8 & 17 smoke tests + web syntax check)
├── scripts/smoke-test.sh         # Automated CLI signup, hashing & login verification
├── src/
│   ├── app/ClubHubApp.java               # Entry point, 3-attempt login, student sign-up, polymorphic dispatch
│   ├── model/
│   │   ├── FileRecord.java               # Shared pipe-delimited persistence interface
│   │   ├── User.java                     # Abstract parent class (hashed PIN auth, showMenu, getRole)
│   │   ├── Student.java                  # Student subclass overriding User behaviour
│   │   ├── Admin.java                    # Admin subclass overriding User behaviour
│   │   ├── Club.java                     # Club model with category, description, capacity
│   │   ├── Event.java                    # Event model with venue, capacity, points
│   │   ├── Member.java                   # Member profile, expiry, Bronze/Silver/Gold tiers
│   │   ├── Membership.java               # Member ↔ Club link
│   │   ├── Registration.java             # Member ↔ Event RSVP link
│   │   └── Attendance.java               # Verified check-in record
│   ├── security/
│   │   └── PinHasher.java                # Salted SHA-256 PIN hashing, verification & legacy migration
│   ├── storage/
│   │   ├── DataStore.java                # Plain arrays + int counters + loop CRUD/search (zero collections)
│   │   └── FileManager.java              # UTF-8 .txt load/save, first-run seed, reports, ai_log.txt
│   ├── service/
│   │   ├── ClubService.java              # Business rules, student registration & cascading deletes
│   │   └── ReportService.java            # Generates 4 formatted text reports into reports/
│   ├── ai/AIHelper.java                  # Single AI gateway: ask(String), config.txt, HttpURLConnection
│   ├── exception/
│   │   ├── AIServiceException.java       # Checked exception for AI fallback handling
│   │   └── BusinessRuleException.java    # Checked exception for domain rule violations
│   └── ui/
│       ├── InputReader.java              # Crash-proof Scanner input & validation helpers
│       ├── StudentMenu.java              # Student console flows, Change PIN & AI Club Advisor
│       └── AdminMenu.java                # Admin console flows + AI Engagement Insights
└── docs/                                 # Standalone University Editorial Almanac web UI (GitHub Pages)
    ├── .nojekyll
    ├── index.html
    ├── styles.css
    ├── data.js
    ├── app.js
    └── README.md
```

---

## Text File Formats (`data/` & `reports/`)

All data files are UTF-8 plain text with one record per line and `|` as the
field separator. User input containing `|` is rejected by `InputReader`.

| File | Format |
|---|---|
| `data/users.txt` | `username\|pinHash\|role\|memberId` |
| `data/clubs.txt` | `clubId\|name\|category\|description\|memberCount\|capacity` |
| `data/members.txt` | `memberId\|name\|email\|points\|expiry` |
| `data/events.txt` | `eventId\|clubId\|name\|date\|location\|capacity\|regCount\|points` |
| `data/memberships.txt` | `memberId\|clubId` |
| `data/registrations.txt` | `memberId\|eventId` |
| `data/attendance.txt` | `memberId\|eventId\|date` |
| `data/ai_log.txt` | `yyyy-mm-dd \| user=<u > \| feature=<f> \| prompt=<p> \| reply=<r>` |

Generated reports are saved automatically inside `reports/`:
- `reports/members_report.txt`
- `reports/attendance_report.txt`
- `reports/expiring_report.txt`
- `reports/clubs_summary_report.txt`
