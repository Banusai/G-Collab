# G-Collab: Connect. Collaborate. Create.

A MERN campus collaboration platform with two modules:

- **Find Teammates**: student profiles, discovery by skill, project recruitment, join requests, team management.
- **Community Wall**: a corkboard of sticky notes (thoughts, questions, polls) with reactions, comments, anonymous posting, reporting and drag-to-reposition.

**Stack:** MongoDB Atlas, Express, React (Vite), Node.js, plain CSS. Supporting: Mongoose, JWT, bcryptjs, dotenv, CORS, Morgan, react-router-dom (client-side routing).

## Run locally

```bash
# 1. Backend
cd backend
cp .env.example .env        # fill in MONGODB_URI and JWT_SECRET
npm install
npm run dev                 # http://localhost:5000/api/health

# 2. Frontend (new terminal)
cd frontend
npm install
npm run dev                 # http://localhost:5173
```

Atlas checklist: create a database user, and under Network Access add your IP address (or 0.0.0.0/0 for testing only).

## Folder structure

```
backend/
  config/db.js            Mongoose connection
  models/                 Student, Project, JoinRequest, Note, Comment, Reaction
  middleware/             auth (JWT), errorHandler
  controllers/            business logic
  routes/                 URL -> controller mapping
  app.js / server.js      Express app / startup
frontend/src/
  pages/                  Login, Register, Dashboard, Discover, Projects, ProjectDetail, Wall, Profile
  components/             Navbar, Tags, StickyNote
  api.js, auth.jsx        fetch wrapper, auth context
  styles.css              all styling (corkboard built with CSS gradients, pseudo-elements, SVG noise)
```

## API summary (all except register/login/health need `Authorization: Bearer <token>`)

| Method | Path | Purpose |
|---|---|---|
| POST | /api/auth/register, /api/auth/login | Create account / log in |
| GET | /api/auth/me | Current student |
| GET | /api/students?q=&department= | Discover students |
| PUT | /api/students/me | Edit own profile |
| GET/POST | /api/projects | List (search) / create project |
| GET | /api/projects/mine | My projects, memberships, requests |
| GET/PUT/DELETE | /api/projects/:id | View / edit (owner) / delete (owner) |
| POST | /api/projects/:id/join, /leave | Request to join / leave |
| GET | /api/projects/:id/requests | Pending requests (owner) |
| PATCH | /api/projects/:id/requests/:rid | Accept or reject (owner) |
| DELETE | /api/projects/:id/members/:sid | Remove member (owner) |
| GET/POST | /api/notes | List (?type=) / create note |
| PUT/DELETE | /api/notes/:id | Edit / delete own note |
| PATCH | /api/notes/:id/position | Move own note |
| POST | /api/notes/:id/react, /vote, /report | Reaction, poll vote, report |
| GET/POST/DELETE | /api/notes/:id/comments[/:cid] | Comments |

## Security decisions

- Passwords hashed with bcrypt (cost 10); `select: false` keeps hashes out of query results.
- JWT signed with `JWT_SECRET`, expires in 7 days. Login returns the same error for unknown email and wrong password.
- Request bodies are whitelisted field by field (no mass assignment); `email`/`password` are type-checked to block NoSQL operator injection.
- Authorization is checked on the server for every write (owner-only project actions, author-only note edits).
- Anonymous notes: the API never sends the author; the client only receives `mine: true/false`.
- Integrity rules live in the database where possible: unique indexes for email, one join request per student per project, one reaction per student per note; poll voting and request decisions use atomic updates.
- Notes reported by 3 different students are hidden automatically.

## Known limitations (be upfront about these in the assessment)

- No admin role: reported notes are hidden but there is no review screen.
- A rejected student cannot re-apply to the same project (unique index).
- The JWT is stored in `localStorage`, which is readable by any injected script (XSS). React escapes output by default, but an httpOnly cookie is stronger.
- No rate limiting on login, no email verification, no password reset, no automated tests.
- Only the author can drag a note; positions are stored as % of board width (x) and pixels (y). On phones notes flow in a list and dragging is disabled.
- Written and syntax-checked, and the frontend builds, but it has not been run against a live Atlas cluster by the author of this scaffold. Run the manual test list below before relying on it.

## Manual test list

1. Register two students (use two browsers or a private window).
2. Student A posts a project; Student B requests to join; A accepts; B appears in Team.
3. Register with a duplicate email: expect "already registered".
4. Call `GET /api/notes` without a token: expect 401.
5. Post an anonymous note as A; as B inspect the network response and confirm there is no `author`.
6. B tries `DELETE /api/notes/<A's note id>`: expect 403.
7. Vote twice in a poll: second attempt is refused.
8. Report a note from three accounts: it disappears from the wall.

## CodeZero-assisted development log

Fill this in honestly as you go. Only list what you actually did.

| Date | Task | What CodeZero did | What I changed / verified |
|---|---|---|---|
| | | | |
