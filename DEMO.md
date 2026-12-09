# ClubHub — 3-Minute Hackathon Pitch & Live Demo Script

## 1. Opening Pitch (0:00 – 0:35)

- **Problem:** University clubs and societies often coordinate registrations, event RSVPs, attendance tracking, and member renewals across scattered spreadsheets and chat threads. Students miss societies that fit their interests, and officers spend hours reconciling attendance lists.
- **Solution:** **ClubHub** unifies campus society operations in a pure-Java console core (`src/`, WIX1002 compliant) paired with a live **Editorial Almanac** web companion (`docs/`).
- **SDG Alignment:**
  - **SDG 4 (Quality Education):** Connects students to co-curricular learning communities via an AI Club Advisor.
  - **SDG 11 (Sustainable Cities & Communities):** Keeps campus organisations transparent, inclusive, and active with verified check-ins and renewal alerts.

---

## 2. Live Web Companion Demo (0:35 – 2:05)

Open **https://ez1z.github.io/clubin/** (or `docs/index.html` locally):

1. **Self-Service Sign Up (`0:35 – 0:55`):**
   - Switch to the **Create Account** tab on the sign-in card.
   - Enter a full name, `@siswa.um.edu.my` email, username, and a 4-digit PIN + confirmation (demonstrating validation against weak PINs like `1111` or non-UM emails).
   - Submit to receive an instant **Bronze** member pass (`M005`, 0 pts, 1-year validity).
2. **Student Discovery, RSVP & AI Advisor (`0:55 – 1:25`):**
   - Open **Club Index**, inspect a society drawer, and click **Join Society**.
   - Switch to **Event Agenda** and **RSVP** to an upcoming event.
   - Open **AI Advisor**, type `"coding and sustainability"`, and show tailored society recommendations.
3. **Admin Operations Desk & Reports (`1:25 – 2:05`):**
   - Click **Sign Out**, quick-fill `admin / 4321`, and enter the **Operations Desk**.
   - Open **Events & Check-in**, verify the newly signed-up student's RSVP to award loyalty points live.
   - Open **Reports**, preview the **Expiring Memberships** or **Members Directory** report, and click **Download** to export the formatted `.txt` report.

---

## 3. Java Console Core Demo (2:05 – 2:45)

Run the packaged JAR in a terminal:

```powershell
.\build.ps1
java -jar dist\clubhub.jar
```

1. Choose **2. Sign up (new student account)** and register a student with a `@siswa.um.edu.my` email.
2. Inside the Student Portal, choose **8. Change my PIN** to rotate the PIN.
3. Open `data/users.txt` to show that **every PIN is stored as a salted SHA-256 hash** (`sha256$<salt>$<digest>`) — never plaintext.
4. Optionally log in as `admin / 4321` to show **AI Engagement Insights** (with automatic offline fallback if `config.txt` is absent) and `reports/*.txt` generation.

---

## 4. Technical Highlights & Judge Q&A (2:45 – 3:00)

- **Why plain arrays instead of `ArrayList`/`HashMap`?**
  - Strictly adheres to WIX1002 Weeks 1–10 constraints: `DataStore` uses 7 fixed-capacity typed arrays with `int` counters, explicit search/filter loops, shift-left deletes, and cascading cleanup.
- **How does the AI integration fail safely?**
  - Every AI call goes through `AIHelper.ask(String)` using `HttpURLConnection` and manual `String`-based JSON parsing with `config.txt` gitignored. If offline or unconfigured, `AIServiceException` triggers a deterministic keyword-scored fallback and logs every reply to `data/ai_log.txt`.
- **How are credentials secured?**
  - Both Java (`PinHasher`) and the web companion (`docs/data.js`) use matching salted SHA-256 hashes (`sha256$<16-byte-salt>$<digest>`), automatically upgrade legacy plaintext entries on load, enforce a 3-attempt login guard, and reject `|` to prevent storage injection.
- **How is it deployed and verified?**
  - The static web UI deploys via GitHub Pages from `docs/`; the Java core packages cleanly via `build.ps1` / `build.sh` into `dist/clubhub.jar`; and GitHub Actions CI verifies JDK 8 & JDK 17 compilation, automated CLI sign-up/hashing/login smoke tests, and JS syntax checks on every push.
