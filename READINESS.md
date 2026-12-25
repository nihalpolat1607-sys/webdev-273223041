## 2. Environment variables
Expected variables are documented in `.env.example` (`PORT`, `DATABASE_URL`, `SESSION_SECRET`, `PUBLIC_BASE_URL`).
How I checked: Inspected `.env.example` in GitHub commit `d8a0638382dfecb17673515073cee2fe1b89ba17`.

## 3. What happens when things fail
Local test suite passed (20/20), and repository files include health/error-handling structure.
How I checked: Reviewed prior local `20/20` test result and commit `d8a0638382dfecb17673515073cee2fe1b89ba17` files (`Dockerfile`, `.dockerignore`, `.env.example`, `server.js`, `testler/startup.test.js`).

## 4. Four states of one screen
Not re-verified end-to-end on a live deployment because no public URL could be provisioned.
How I checked: Checked browser tabs/UI context; live loading, empty, populated, and offline states were not re-tested after the terminal reset.

## 5. Request waterfall
Not measured against a live production endpoint.
How I checked: Confirmed absence of a live `*.onrender.com` deployment URL.

## 6. Security basics checked
Exposed credentials from `env (1).txt` (`PGPASSWORD` / `DATABASE_URL`) require rotation in Neon and must not be committed to git.
How I checked: Checked repository commit view (`d8a0638382dfecb17673515073cee2fe1b89ba17`) and flagged the chat-exposed credential for rotation.

## 7. Known gaps, ranked by risk
1. Missing public HTTPS URL due to Render card/billing verification wall.
2. Exposed Neon database password (`env (1).txt`) needs rotation and local cleanup.
3. Remaining Exercise 04 artifacts (`docs/UI.md`, `course.json` `liveUrl`, `AGENT_LOG.md`, `USAGE.md`, and `node checks/ex4.mjs`) are not yet completed/verified post-reset.
How I checked: Compared Exercise 04 requirements against the current GitHub repository state.

## 8. Model feature
Not verified in a live deployed environment.
How I checked: Static inspection of repository state only.

## 9. MCP
Not verified in a live environment.
How I checked: Static inspection of repository state only.