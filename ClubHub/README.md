# ClubHub — Campus Club Management (Java console)

FOP Hackathon / WIX1002 group project. A console application where students join
clubs, register for events and collect loyalty points, and admins manage members,
clubs, events and attendance. The web demo (ClubHub-Frontend) is the UI prototype;
this Java program is the graded core.

**SDG 4 (Quality Education) / SDG 11 (Sustainable Cities & Communities):** ClubHub
strengthens student participation in campus club life, which is linked to better
engagement, wellbeing and soft-skill development during university.

## Running

```
cd ClubHub
javac -encoding UTF-8 -d build src/*.java
java -cp build ClubHubApp
```

Works in NetBeans too (Java 8+). On first run, `data/` is created and seeded with
demo data. Demo accounts: `student / 1234`, `admin / 4321`.

## AI assistant setup (evaluator instructions)

The student menu option "AI assistant" calls the ILMU Code AI endpoint
(`https://api.ilmu.ai/anthropic/v1/messages`). It needs an API key:

1. Copy `.env.example` to `.env` (in the folder you run `java` from).
2. Open `.env` and replace the placeholder with your key:
   `ILMU_API_KEY=your-key-here`
3. Run the program, log in as `student`, choose option 7 and describe
   your interests.

The key stays in `.env`, which is listed in `.gitignore` and never committed.
If `.env` is missing, the key is invalid, or there is no internet, the program
prints `[AI service unavailable: ...]` and falls back to a recommendation
computed from the local club data - nothing crashes and every other feature
keeps working. Every AI reply shown to a user is logged to `data/ai_log.txt`
as `date | user | prompt | reply`.

## File formats (`data/`, one record per line, `|` separated)

| File | Format |
|---|---|
| `users.txt` | `username\|pin\|role\|memberId` |
| `clubs.txt` | `clubId\|name\|memberCount\|capacity` |
| `members.txt` | `memberId\|name\|email\|points\|expiry` |
| `events.txt` | `eventId\|clubId\|name\|date\|location\|capacity\|regCount\|points` |
| `memberships.txt` | `memberId\|clubId` |
| `registrations.txt` | `memberId\|eventId` |
| `attendance.txt` | `memberId\|eventId\|date` |

Input containing `|` is rejected so records cannot be corrupted. Reports are
written to `reports/` (`members_report.txt`, `attendance_report.txt`,
`expiring_report.txt`), and AI replies shown to users are logged to
`data/ai_log.txt` (Plan 3).

## Classes

| Class | Role |
|---|---|
| `ClubHubApp` | main; login loop (3 attempts) |
| `User` (abstract), `Student`, `Admin` | inheritance + polymorphic `showMenu()` |
| `Club`, `Event`, `Member`, `Membership`, `Registration`, `Attendance` | domain records |
| `DataStore` | plain arrays + one `int` counter each; loop-based search/add/delete |
| `FileManager` | load/save of all `.txt` files, seeding, reports, AI log |
| `InputReader` | crash-proof console input (int, text, date) |
| `FileRecord` | shared `toFileString()` contract for persistence |
| `AIHelper` | `String ask(String prompt)` via `java.net.HttpURLConnection`; JSON built/parsed with String methods only; key from `.env` |
| `AIServiceException` | thrown when the AI service is unavailable, caught for the fallback |

## Admin features

- Dashboard with record counts, expired-member count and total loyalty points
- Member management: add (auto `M004`… IDs, optional student login account),
  edit, renew (+1 year from today or current expiry), delete with cascading
  cleanup of memberships, registrations, attendance and the login account
- Club management: add (auto `06`… IDs), edit (capacity cannot go below the
  current member count), remove a member from a club, delete with cascading
  membership removal
- Event management: add (auto `E05`… IDs), edit, delete with cascading
  registration removal
- Event check-in: member must exist, be unexpired, be registered and not
  already checked in; awards the event's points and updates the tier
- Reports: members, attendance, and memberships expiring within 30 days,
  saved to `reports/`

## Status

- [x] Plan 1 — data layer, domain classes, login, student menu, persistence
- [x] Plan 2 — admin menu (member/club/event CRUD, check-in, reports)
- [x] Plan 3 — `AIHelper` (ILMU Code endpoint, `.env` key), recommendations, `ai_log.txt`
- [ ] Plan 4 — NetBeans check, GitHub repo (frontend to GitHub Pages), submission
