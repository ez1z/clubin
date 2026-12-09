# ClubHub Web Companion (`docs/`)

Static **University Editorial Almanac** frontend published via GitHub Pages.
It mirrors the exact seed dataset, business rules, self-service student sign-up
(`Create Account` tab with `@siswa.um.edu.my` validation), salted SHA-256 PIN
hashing, loyalty thresholds, offline AI keyword fallback, and text report formats
implemented in the graded Java console application (`src/`). Edits made
in this static web companion persist locally in the visitor's browser
(`localStorage`), while the Java core handles `.txt` persistence.

## Local preview

Open `docs/index.html` directly in a browser, or run any local static server
inside `docs/` (for example `python -m http.server 8000`).

## Demo accounts

| Role | Username | PIN | Notes |
|---|---|---|---|
| Student | `student` | `1234` | Nurul Izzah — Gold tier (`M001`) |
| Student | `aisyah` | `2345` | Aisyah Rahman — Expiring within 30 days (`M002`) |
| Student | `weijian` | `3456` | Lim Wei Jian — Bronze tier (`M003`) |
| Student | `arjun` | `5678` | Arjun Nair — Expired membership (`M004`) |
| Admin | `admin` | `4321` | Full Operations Desk & Report Export |

> **Note:** The graded WIX1002 / FOP Hackathon deliverable is the Java console
> core in `src/`, which persists all data to pipe-delimited `.txt`
> files and connects to ILMUCode via `AIHelper.ask(String)` and `config.txt`.
