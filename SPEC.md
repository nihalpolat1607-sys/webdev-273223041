# Club Events

<!-- Exercise 2. Write the non-goals first. Every acceptance criterion must be checkable in under a minute.
     Keep these headings exactly as they are: the self-checks look for them by name.
     The full target is on the course site under Resources → The course project. -->

## Project option
<!-- One line: lab booking, study groups, club events, or the own project the lecturer approved. -->
Club events.
## Goals
- A member signs in, sees upcoming events and signs up for one that has free places.
- An organizer creates an event with a limit on places and sees who signed up for it.
## Non-goals
- No payments: every event is free.
- No email or push notifications: members check the site.
- No mobile app: one web UI that also works on a phone screen.
## Constraints
- Node with Express, PostgreSQL, plain HTML and JavaScript in the UI.
- Passwords are stored only as a hash, never as readable text.
## The model feature
<!-- Which model, which modality, and what it does for a user.
     Name three things or the check fails: the input it receives, the output it produces,
     and what happens when the model is slow, rate-limited or wrong. -->
- Model:Gemini Flash (text modality).
- Input:Event title, date, and brief notes from an organizer.
- Output:A short, clear event description and suggested place limit.
- When it fails:If slow, rate-limited, or returning an invalid response, the form shows a neutral notice and keeps the user's typed text so they can save manually.

## Auth
<!-- Local sign-in plus at least one provider. Say how an account signing in both ways stays one account. -->
- Local:Email and password sign-in using a salted password hash and an HTTP-only session cookie.
- Provider:Google OAuth sign-in via OpenID Connect / OAuth 2.0 with state check.
- Linking:Matching by verified email links Google sign-in to the existing account after verifying ownership, keeping one account per person.

## MCP tools
| Tool | What it does | Who may call it |
| --- | --- | --- |
| `list_upcoming_events` | Lists upcoming club events with start time, capacity, and remaining spots. | Signed-in members and organizers |
| `get_event_registrations` | Returns confirmed member sign-ups and attendance status for a given event id. | Event organizers |
| `create_club_event` | Creates a new club event with title, schedule, and capacity limit in the database. | Event organizers |

## UI
<!-- Stack, and the three or more screens. The graded checklist lives in docs/UI.md. -->
- Sign-in page with email/password form and Google sign-in button.
- Events list page showing upcoming events from the database, remaining places, and a sign-up action.
- Organizer view or form to create an event and inspect registered members.
## Architecture
<!-- Exercise 3. One request traced through every layer, naming the file for each one,
     plus one place where your own code does not match this layering. -->

## Acceptance criteria
<!-- Every criterion carries an id. A test proves it by naming that id in its title, for example
     test('AC-3 a booking that overlaps another is refused with 409', ...).
     Say who acts, what they see, and what must be true in the database. -->
- [AC-1] A member signs in with a valid email and password and sees the upcoming events list.
- [AC-2] A member who signs up for an event with free places sees a confirmation and a new row in `registrations`.
- [AC-3] A member who signs up for an event with no free places sees "This event is full", and no new row appears in `registrations`.
- [AC-4] A signed-out visitor who opens `/events` is redirected to the sign-in screen or sees 401/302 without event rows.
- [AC-5] An organizer creates an event with a place limit and sees the new event on the list after reload.
- [AC-6] A member cancels their registration for an event and sees their status change or the registration row removed.
- [AC-7] A member who enters a wrong password sees an error message and is not signed in.
- [AC-8] Deleting an event row in the database removes it from the events list after a page reload.

### Slice 1: sign-in and <list screen>
- [AC-9] A signed-in user opens the event list and sees rows coming from the database.
- [AC-10] A signed-out user requests `/events` directly and does not see the event list.
- [AC-11] Signing in with a known user account leads to the event list without errors.
## Traceability
<!-- Filled in from Exercise 3 onward: each AC id, and the test that names it. -->
| Criterion | Test |
| --- | --- |
| AC-1 |  |

## Spec vs result
- Initial spec written for Club Events; coding has not started yet, so there are no differences yet.