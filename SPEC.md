# Club Events · Student Club Hub
1. Route (`routes/registrations.js`): reads the request, checks session/auth, and calls the service layer.
## Project option
Club events.
Mismatch: Some helper or route checks may duplicate light validation — kept for now to avoid breaking existing API tests.
## Goals
- A signed-in member browses upcoming club events, sees how many free places remain, and signs up for or cancels a registration on an event with free places.
- An organizer creates and edits club events with a capacity limit and views the list of members registered for an event.
- Club events enforce capacity limits and role-based permissions cleanly through the REST API and PostgreSQL database.

## Non-goals
- No payments or paid tickets: every club event is free.
- No email or push notifications: members check the web app directly.
- No native mobile app: a responsive web UI works on both desktop and phone screens.
- No public event browsing without signing in: unauthenticated visitors are redirected or denied access.

## Constraints
- Backend uses Node.js with Express and PostgreSQL, and the UI uses plain HTML, CSS, and JavaScript.
- Passwords are stored only as a bcrypt hash, never as readable text.
- No secrets, API keys, or OAuth client secrets are committed to the repository.

## The model feature
Model: Gemini 2.5 Flash vision, called from `services/poster.js` and nowhere else.
Input: The event poster image uploaded by an organizer, with no member personal data included.
Output: Suggested event title, date, and location shown in the event form for the organizer to review and edit.
When it fails: Missing API key, timeout, or rate-limit (429) leaves the form fields empty with a clear note asking the organizer to type the details manually; nothing is saved without explicit submission, and unparseable dates are left blank rather than guessed.

## Auth
Local: Email and password sign-in where passwords are verified against a stored bcrypt hash.
Provider: Sign in with Google via server-side OAuth authorization-code flow.
Linking: Accounts are matched by provider account ID, and an email address not marked as verified by Google is never linked to an existing account.

## MCP tools
| Tool | What it does | Who may call it |
| --- | --- | --- |
| `upcoming_events` | Lists upcoming club events together with remaining free spots | Signed-in user |
| `my_registrations` | Lists club events that the currently signed-in member has registered for | Token owner |
| `register_event` | Registers the signed-in member for an event while refusing full events | Token owner |

## UI
Plain HTML, CSS, and JavaScript served by Express with three main views: sign-in screen (`/login`), upcoming events list (`/events`), and event detail/registration view (`/events/:id`), following the UI checklist in `docs/UI.md`.

## Acceptance criteria
- [AC-1] A signed-in member who opens `/events` sees upcoming club events with their title, date, and remaining free places.
- [AC-2] A member who attempts to sign up for an event with zero free places sees "This event is full", and no new row is added to `registrations`.
- [AC-3] An organizer who opens an event sees the list of registered members, while a regular member opening the same event does not see that roster.
- [AC-4] A member who is already registered for an event and submits registration again receives a 409 response and still has only one registration row.
- [AC-5] Signing in with Google using a verified email that matches an existing account signs into that same account without creating a duplicate user row.
- [AC-6] When the model API key is missing or returns an error, uploading a poster leaves the form empty and displays a manual-entry note.
- [AC-7] Calling the `register_event` MCP tool for a full event rejects the registration with a full-event message.
- [AC-8] Cancelling a registration frees a spot in the event and allows another member to register immediately.

### Slice 1: sign-in and the upcoming events list
- [AC-9] A visitor who requests `/events` without being signed in receives a 401/302 or lands on `/login` instead of seeing event rows.
- [AC-10] After signing in with a seeded account, `/events` displays the seeded club events with their title, date, and free places count.
- [AC-11] Deleting an event row from the database and reloading `/events` removes that event from the displayed list.

## Architecture
- HTTP: Express routes validate the signed-in session and authorized role, then call a service function rather than issuing SQL directly.
- Domain: `services/` contains event listing, registration capacity checks, duplicate-registration checks, poster-model fallback behavior, and account linking rules.
- Data: `db/` owns the PostgreSQL pool and migration/seed access; migrations add or change tables, and services use parameterized queries.
- MCP: each project MCP tool authenticates the caller token, resolves the same signed-in account, and calls the corresponding domain service.
- UI: plain HTML, CSS, and JavaScript call the API and render the returned event or registration state; authorization-sensitive roster data is never rendered for a regular member.
- Request example: `POST /events/:id/registrations` passes the session user and event ID to the registration service, which checks the remaining capacity and existing registration before an INSERT, and returns 409 for duplicates or full events.
1. Route (`routes/registrations.js`): reads the request, checks session/auth, and calls the service layer.
2. Service (`services/registrations.js`): holds capacity/duplicate checks and authorization rules.
3. Database (`migrations/...` / DB layer): runs parameterized queries and enforces uniqueness/constraints.
4. Browser REST call & state (`public/registrations-ui.js`): sends the `fetch` request and updates loading, empty, error, and list state.
5. View (`public/registrations.html` / `public/registrations-ui.js`): renders the current state.

## Traceability
| Criterion | Test |
| --- | --- |
| AC-1 | tests/registrations-api.test.js |
| AC-2 | tests/registrations.test.js |
| AC-3 | tests/registrations-api.test.js |
| AC-4 | tests/registrations-api.test.js |
| AC-5 | tests/account-linking.test.js |
| AC-6 | tests/poster.test.js |
| AC-7 | tests/registrations-api.test.js |
| AC-8 | tests/registrations.test.js |
| AC-9 | tests/registrations-ui.test.js |
| AC-10 | tests/registrations-ui.test.js |
| AC-11 | checks/ex2.mjs & Slice 1 check |

## Spec vs result
Passed: Unauthenticated request to `/events` is blocked, and initial repository checks run cleanly.
Missed: Full PostgreSQL environment connection and interactive Slice 1 UI verification are completed during active runtime setup.
Changed: Clarified that `/events` shows event title, date, and remaining free places and explicitly excluded unauthenticated event access in Non-goals.
