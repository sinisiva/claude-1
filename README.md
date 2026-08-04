# Login UI + Validation Demo

A minimal login form with client-side validation, backed by an Express API
that re-validates on the server and appends accepted submissions to a text
file (`server/data/submissions.txt`, one JSON object per line).

## Structure

```
public/          Static login page (HTML/CSS/JS)
server/          Express API
  routes/register.js  POST /api/register handler
  data/                Created at runtime, gitignored (holds submissions.txt)
```

## Validation rules

- **Username:** 3-20 characters, must start with a letter, letters/numbers/underscores only.
- **Password:** 8-128 characters, at least one uppercase letter, one lowercase letter,
  one number, one special character, and no whitespace.

Validation runs on the client for immediate feedback, and again on the server
(the client is never trusted).

## Running it

```bash
cd server
npm install
npm start
```

Then open `http://localhost:3000`.

## Security notes

This is a first pass, scoped to what was asked (no encryption yet). What's
already in place:

- Server-side re-validation with `express-validator` (client checks are UX only)
- `helmet` for standard secure HTTP headers
- CORS restricted to a configurable origin (`CORS_ORIGIN` env var)
- Rate limiting on `POST /api/register` (20 requests / 15 min / IP) to blunt
  brute-force / credential-stuffing attempts
- Request body size capped at 10kb
- Generic error responses (no stack traces or internals leaked to clients)
- Data file created with restrictive permissions (`0600`) and kept out of git
- Duplicate usernames rejected (409)

**Explicitly out of scope for now, called out here so it's not mistaken for
an oversight:**

- Passwords are stored **in plaintext** in `submissions.txt` — fine for this
  prototype step, but must not go further without hashing (bcrypt/argon2)
  and moving off a flat file to a real datastore.
- No HTTPS/TLS termination — add this (e.g. via a reverse proxy) before any
  real deployment, since credentials currently travel in the clear.
- No authentication/session handling yet — this only accepts and stores a
  submission, it doesn't log a user in.
- No CSRF protection — not needed yet since there's no session/cookie state,
  but revisit if sessions are added.

## Next steps (send when ready)

- Hash passwords before storage
- Swap the text file for a real database
- Add login (as opposed to just registration) with session/token issuance
- Add CSRF protection once sessions exist
- Add automated tests
