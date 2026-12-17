# AGENTS

## Project
Club Events web application where student club organizers create and manage events with capacity limits and members sign in to browse upcoming events and manage their registrations.

## Commands
- Install: `npm install`
- Run: `npm start`
- Test: `npm test`
- MCP server: `npm run --silent mcp`

## Conventions
- Keep HTTP routes/controllers in `routes/` or `server.js`, domain and business logic in `services/`, and SQL queries/database access in `db/`.
- Never store plaintext passwords; always hash with `bcrypt` and enforce authorization checks on the server.

## Always ask before
- deleting files or folders
- changing database schema or running destructive migrations
- adding or removing dependencies
- changing authentication or authorization rules
- modifying CI or test configuration
- exposing new network ports or external endpoints
- committing secrets, tokens, or `.env` files
- pushing changes to a remote repository
- sending user data to a third-party model

## The MCP server
- MCP tools must call through the `services/` layer rather than accessing SQL or raw tables directly.
