# ClubHub frontend — local demo

Open index.html in a browser, or run `python -m http.server 8000` in this folder and visit http://localhost:8000. No dependencies.

Demo accounts: student / 1234; admin / 4321. These are not real authentication. Local storage is shared demo state, not a multi-user database. Clear browser site data to reset. Do not enter real personal data.

Screens 1–7 follow the supplied wireframes; member card and admin forms are added based on the final plan. Blue styling is a proposed visual design. Demo includes joining, registration, member editing/deleting/renewal, event creation, attendance duplicate/expiry checks and text report downloads. No real payment, QR scanning, SQLite, or AI API is implemented. AI screen explicitly shows local fallback. The sample member count is illustrative; dashboard counts actual local member records.

## Java integration handoff
The backend routes and schemas were not supplied. This frontend is standalone, not connected to Java. Agree on login/session, members, clubs, events, memberships, registration, attendance, recommendation and report endpoints with the backend developer. Replace the local data operations in app.js with fetch calls to those endpoints. Backend must enforce roles, validate inputs, persist TXT data, run AIHelper and log AI replies. Serve this folder via the Java server when integrated. Do not submit this alone as the complete FOP project; the Java console core is required. Confirm lecturer approval and AI assistance rules.
