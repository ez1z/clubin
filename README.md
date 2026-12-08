# ClubHub — Campus Club & Society Management System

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

### Compile & Run from Terminal

**Windows (PowerShell):**
```powershell
New-Item -ItemType Directory -Force -Path build | Out-Null
$sources = Get-ChildItem -Path src -Recurse -Filter *.java | ForEach-Object { $_.FullName }
javac -encoding UTF-8 -d build $sources
java -cp build clubhub.app.ClubHubApp
```

**macOS / Linux:**
```bash
mkdir -p build
javac -encoding UTF-8 -d build $(find src -name "*.java")
java -cp build clubhub.app.ClubHubApp
```

**NetBeans:**
1. Create or open a Java Application project pointing its Source Package Folder to `src/`.
2. Set the Main Class to `clubhub.app.ClubHubApp`.
3. Run the project — starter data is created automatically in `data/` on first run.

### Demo Accounts

| Role | Username | PIN | Profile Notes |
|---|---|---|---|
| Student | `student` | `1234` | Nurul Izzah (`M001`) — 165 pts, Gold tier |
| Student | `aisyah` | `2345` | Aisyah Rahman (`M002`) — expiring within 30 days |
| Student | `weijian` | `3456` | Lim Wei Jian (`M003`) — 35 pts, Bronze tier |
| Student | `arjun` | `5678` | Arjun Nair (`M004`) — expired membership |
| Admin | `admin` | `4321` | Full Operations Desk, Check-in, Reports & AI Insights |

---

## AI Assistant Setup (`config.txt`)

Every AI request in ClubHub passes through `clubhub.ai.AIHelper` and its
`String ask(String prompt)` method using `java.net.HttpURLConnection` and manual
`String`-based JSON construction/parsing (zero external libraries).

1. Copy `config.example.txt` to `config.txt` in the repository root.
2. Open `config.txt` and replace the placeholder with your ILMUCode API key:
   ```text
   ILMU_API_KEY=your-real-api-key
   ```
3. Run `ClubHubApp`, log in as `student` (option `7`) or `admin` (option `7`).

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
├── config.example.txt            # Template API configuration (copy to config.txt)
├── .gitignore                    # Excludes config.txt, .env, build/, data/, reports/
├── src/clubhub/
│   ├── app/ClubHubApp.java               # Entry point, 3-attempt login, polymorphic menu dispatch
│   ├── model/
│   │   ├── FileRecord.java               # Shared pipe-delimited persistence interface
│   │   ├── User.java                     # Abstract parent class (showMenu, getRole, getAccessSummary)
│   │   ├── Student.java                  # Student subclass overriding User behaviour
│   │   ├── Admin.java                    # Admin subclass overriding User behaviour
│   │   ├── Club.java                     # Club model with category, description, capacity
│   │   ├── Event.java                    # Event model with venue, capacity, points
│   │   ├── Member.java                   # Member profile, expiry, Bronze/Silver/Gold tiers
│   │   ├── Membership.java               # Member ↔ Club link
│   │   ├── Registration.java             # Member ↔ Event RSVP link
│   │   └── Attendance.java               # Verified check-in record
│   ├── storage/
│   │   ├── DataStore.java                # Plain arrays + int counters + loop CRUD/search (zero collections)
│   │   └── FileManager.java              # UTF-8 .txt load/save, first-run seed, reports, ai_log.txt
│   ├── service/
│   │   ├── ClubService.java              # Business rules & cascading deletes (throws BusinessRuleException)
│   │   └── ReportService.java            # Generates 4 formatted text reports into reports/
│   ├── ai/AIHelper.java                  # Single AI gateway: ask(String), config.txt, HttpURLConnection
│   ├── exception/
│   │   ├── AIServiceException.java       # Checked exception for AI fallback handling
│   │   └── BusinessRuleException.java    # Checked exception for domain rule violations
│   └── ui/
│       ├── InputReader.java              # Crash-proof Scanner input & validation helpers
│       ├── StudentMenu.java              # Student console flows + AI Club Advisor
│       └── AdminMenu.java                # Admin console flows + AI Engagement Insights
└── docs/                                 # Standalone University Editorial Almanac web UI (GitHub Pages)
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
| `data/users.txt` | `username\|pin\|role\|memberId` |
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
