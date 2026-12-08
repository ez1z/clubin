# ClubHub — Hackathon Submission Package

**Track:** Campus Club / Society Management System
**Team:** 4 students (same OCC)
**Deadline:** 11:00 pm, 10 December 2026
**Repo:** https://github.com/ez1z/clubin
**Live web demo (GitHub Pages):** https://ez1z.github.io/clubin/

## What is ClubHub

ClubHub is a campus club management system with a **Java console core** (the graded
deliverable) and an **HTML/JS web prototype** (allowed by the rules; deployed with
GitHub Pages). Students browse and join clubs, register for events, check in to earn
loyalty points (Bronze/Silver/Gold tiers), and get **AI-powered club recommendations**
through the ILMU Code endpoint. Admins manage members, clubs and events, run event
check-in, and generate text reports.

## SDG Alignment

**SDG 4 — Quality Education:** ClubHub makes it easier for students to discover and
join co-curricular clubs, which build teamwork, leadership and organisational skills
that complement formal coursework.

**SDG 11 — Sustainable Cities & Communities:** A single organised hub for campus club
life strengthens the campus community itself — better-run clubs, visible events and
inclusive participation keep student communities active and connected.

## Requirement Checklist

| Requirement | Status | Where |
|---|---|---|
| ≥ 10 Java classes | 13 classes | `ClubHub/src/` |
| Scanner-based text menu | yes | `ClubHubApp`, `Student`, `Admin` |
| Plain arrays + int counters (no ArrayList/LinkedList/HashMap) | yes | `DataStore` |
| Loops for search/add/delete | yes | `DataStore` (find/delete/shift loops) |
| Data saved to .txt and reloaded | yes | `FileManager` + `data/*.txt` |
| File formats documented | yes | `ClubHub/README.md` |
| Reports saved to file | yes | `reports/members_report.txt`, `attendance_report.txt`, `expiring_report.txt` |
| Business rules per role | yes | 3-attempt login, capacity/full, duplicate, expiry checks |
| Abstract parent + 2 subclasses, overridden methods | yes | `User` (abstract) → `Student`, `Admin` override `showMenu()`/`getRole()` |
| Custom exception | yes | `AIServiceException` |
| Invalid input never crashes | yes | `InputReader` + guards throughout |
| `AIHelper` with `String ask(String prompt)` | yes | `AIHelper.java` |
| HTTP via `java.net.HttpURLConnection` | yes | `AIHelper.post()` |
| JSON built/parsed with String methods, no libraries | yes | `AIHelper` (indexOf/substring/charAt) |
| API key read from file, not in source/GitHub | yes | `.env` (gitignored); `.env.example` template |
| Setup instructions for evaluator | yes | `ClubHub/README.md` — "AI assistant setup" |
| AI unavailable → clear fallback, program keeps working | yes | catches `AIServiceException`, local recommendation |
| AI replies logged to ai_log.txt | yes | `data/ai_log.txt` |
| Compiles in NetBeans | yes | default package, Java 8 language level verified |

## How to Run (evaluator)

1. Clone or download the repo.
2. `cd ClubHub`
3. Compile: `javac -encoding UTF-8 -d build src/*.java`
4. Run: `java -cp build ClubHubApp` (in NetBeans: open the folder, set main class
   `ClubHubApp`)
5. Demo accounts: **student / 1234**, **admin / 4321**
6. For the AI assistant: copy `.env.example` to `.env` and paste an ILMU API key
   (see `ClubHub/README.md`). Without a key the app still runs — the assistant
   falls back to a local recommendation.

## Submission Items (deadline 11 pm, 10 Dec 2026)

- [ ] GitHub repo link → https://github.com/ez1z/clubin
- [ ] Web demo link → https://ez1z.github.io/clubin/
- [ ] Video demo / presentation
- [ ] Final code zip (or repo link) via Spectrum
- [ ] Register team via UM SiswaMail on the hackathon portal

## Team Notes

- The `.env` file with the real API key is **never pushed** (in `.gitignore`).
  Each team member / evaluator creates their own from `.env.example`.
- The web prototype is a UI demo; the Java console program is the complete,
  graded implementation of all rules.
- AI usage follows the hackathon rules: the app's AI feature is implemented through
  `AIHelper` exactly as required (ILMU Code endpoint, sponsored credits).
