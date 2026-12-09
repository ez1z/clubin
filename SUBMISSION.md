# ClubHub — Hackathon Submission Package

**Track:** Campus Club / Society Management System  
**Team:** 4 students (same OCC)  
**Deadline:** 11:00 pm, 10 December 2026  
**Repository:** https://github.com/ez1z/clubin  
**Live Web Companion (GitHub Pages):** https://ez1z.github.io/clubin/

## Overview

ClubHub combines a **pure-Java `Scanner` console core** (`src/`, the
graded WIX1002 deliverable) with a synced **University Editorial Almanac web
companion** (`docs/`, published via GitHub Pages). Students explore and join
campus societies, RSVP for upcoming events, earn loyalty tier points
(Bronze / Silver / Gold), and consult an **AI Club Advisor** powered by
ILMUCode. Admins operate a full management desk for members, clubs, events,
verified check-in, text reports, and **AI Engagement Insights**.

## SDG Alignment

- **SDG 4 — Quality Education:** Expands access to co-curricular student
  organisations that cultivate leadership, collaboration, and applied technical
  skills alongside formal coursework.
- **SDG 11 — Sustainable Cities & Communities:** Keeps university campus life
  organised, transparent, and inclusive through structured society directories,
  event attendance tracking, and renewal alerts.

## Requirement & Rubric Checklist

| Requirement | Status | Location |
|---|---|---|
| ≥ 10 Java classes (Weeks 1–10 topics) | 22 classes | `src/` |
| Text menu reading input with `Scanner` | Yes | `ClubHubApp`, `StudentMenu`, `AdminMenu`, `InputReader` |
| Plain Java arrays + `int` counters (no `ArrayList`/`LinkedList`/`HashMap`) | Yes | `DataStore` (7 typed arrays + 7 counters) |
| Loops for searching, adding, deleting | Yes | `DataStore` (loop search/filter & shift-left delete) |
| Save/reload all data via `.txt` files | Yes | `FileManager` + `data/*.txt` |
| Documented file formats | Yes | `README.md` & `FileManager.java` |
| Generated reports saved to `.txt` | Yes | `ReportService` → `reports/*.txt` (4 reports) |
| Menus & business rules for every role | Yes | `StudentMenu`, `AdminMenu`, `ClubService` |
| Abstract parent + ≥2 subclasses + overridden methods | Yes | `User` → `Student`, `Admin` (`showMenu`, `getRole`, `getAccessSummary`) |
| Custom exceptions (AI + business rules) | Yes | `AIServiceException`, `BusinessRuleException` |
| Invalid input handled without crashing | Yes | `InputReader` + exception handling across menus |
| Single `AIHelper` with `String ask(String prompt)` | Yes | `src/ai/AIHelper.java` |
| HTTP via `java.net.HttpURLConnection` | Yes | `AIHelper.postJson()` |
| JSON built & parsed with `String` methods only | Yes | `AIHelper.buildRequestJson()` & `extractReplyText()` |
| API key read from `config.txt`, excluded from GitHub | Yes | `config.txt` in `.gitignore`; `config.example.txt` provided |
| Evaluator setup instructions | Yes | `README.md` — "AI Assistant Setup (`config.txt`)" |
| Offline fallback on `AIServiceException` | Yes | Caught in `StudentMenu` & `AdminMenu` with local fallback |
| Every AI reply logged to `ai_log.txt` | Yes | `FileManager.appendAiLog()` → `data/ai_log.txt` |
| Compiles cleanly in NetBeans / JDK 8+ | Yes | Verified with `javac --release 8` |
| Self-service student sign-up (`@siswa.um.edu.my`) | Yes | `ClubHubApp`, `ClubService`, `docs/app.js`, `docs/data.js` |
| Salted SHA-256 PIN hashing & legacy migration | Yes | `PinHasher`, `User`, `FileManager`, `docs/data.js` |
| Student in-portal Change PIN flow | Yes | `StudentMenu.changePinFlow()` (option `8`) |
| Automated CI (JDK 8 & 17) & runnable `.jar` packaging | Yes | `.github/workflows/ci.yml`, `build.ps1`, `build.sh`, `scripts/smoke-test.sh` |
| Live pitch & demo script | Yes | [DEMO.md](DEMO.md) |

## Submission Items (Deadline: 11:00 pm, 10 Dec 2026)

- [ ] GitHub repository link → https://github.com/ez1z/clubin
- [ ] Live web companion link → https://ez1z.github.io/clubin/
- [ ] Video demo / presentation
- [ ] Final code zip / repository link submitted on Spectrum & Hackathon Portal
- [ ] Team registration completed via UM SiswaMail on the Hackathon Portal
