# 📚 Book Explorer

A full-stack book browsing application built with **Django + Django REST Framework** on the
backend and **React (Vite)** on the frontend. Users log in, browse and search a seeded catalogue
of classic books, view details, and keep **private, per-user notes** on each book.

The notes feature is the assignment's "complex feature" — see
[The complex feature](#the-complex-feature-user-specific-book-notes) for the design write-up.

---

## Table of contents

- [Tech stack](#tech-stack)
- [Project layout](#project-layout)
- [Quick start with Docker](#quick-start-with-docker-one-command)
- [Prerequisites](#prerequisites)
- [Backend setup](#backend-setup-django--drf)
- [Frontend setup](#frontend-setup-react--vite)
- [Using the app](#using-the-app)
- [Dependency management](#dependency-management)
- [Seed data](#seed-data)
- [The complex feature](#the-complex-feature-user-specific-book-notes)
- [API reference](#api-reference)
- [Running the tests](#running-the-tests)
- [Assumptions & decisions](#assumptions--decisions)

---

## Tech stack

| Layer    | Choice                                                                        |
| -------- | ----------------------------------------------------------------------------- |
| Backend  | Python 3.12+, Django 5.2 (LTS), Django REST Framework, SimpleJWT, django-filter |
| Auth     | JWT (access + refresh) via `djangorestframework-simplejwt`                    |
| Database | SQLite by default; swap to Postgres with one env var (see below)              |
| Frontend | React 19 + **TypeScript** + Vite, React Router, Axios, Tailwind CSS v4         |
| Tooling  | Poetry (backend), npm (frontend), pytest (tests)                              |

---

## Project layout

```
further/
├── docker-compose.yml       # one-command full-stack run (Postgres + API + frontend)
├── backend/                 # Django + DRF API
│   ├── config/              # project (settings, urls, wsgi)
│   ├── books/               # app: models, serializers, views, filters, migrations, tests
│   ├── Dockerfile
│   ├── pyproject.toml       # Poetry dependencies
│   ├── .env.example         # environment template
│   └── manage.py
└── frontend/                # React + TypeScript + Vite SPA
    ├── src/
    │   ├── types.ts          # shared domain types (Book, Note, User, Paginated<T>)
    │   ├── api/client.ts     # shared axios instance + JWT refresh interceptor
    │   ├── auth/AuthContext.tsx
    │   ├── components/       # SearchBar, BookCard, NotesPanel, ProtectedRoute (.tsx)
    │   └── pages/            # LoginPage, BookListPage, BookDetailPage (.tsx)
    └── package.json
```

---

## Quick start with Docker (one command)

The fastest way to run everything. Requires only Docker (with Compose v2):

```bash
docker compose up --build
```

This starts three containers — **Postgres**, the **Django API** (which auto-runs migrations,
seeds the books, and creates the demo user on boot), and the **Vite dev server** — then:

- App → **http://localhost:5173** (log in with **`demo` / `demo12345`**)
- API → **http://localhost:8000**

Stop with `Ctrl+C`, or `docker compose down` (add `-v` to also drop the Postgres volume).

> The Compose stack runs against **Postgres** (containerised, no host install) to demonstrate the
> `DATABASE_URL` swap. Running locally without Docker uses **SQLite** by default — see below.

---

## Prerequisites

- **Python 3.12+** (developed and tested on 3.14)
- **Node.js 18+** and **npm**
- **[Poetry](https://python-poetry.org/docs/#installation)** for the backend

> Install Poetry (if you don't have it):
> `curl -sSL https://install.python-poetry.org | python3 -`

---

## Backend setup (Django + DRF)

From the repository root:

```bash
cd backend

# 1. Install dependencies into a managed virtualenv
poetry install

# 2. Create your local environment file
cp .env.example .env        # the defaults work out of the box (SQLite)

# 3. Apply migrations — this also SEEDS the book catalogue (data migration)
poetry run python manage.py migrate

# 4. Create the demo user (username: demo / password: demo12345)
poetry run python manage.py create_demo_user
#    …or create your own superuser:
#    poetry run python manage.py createsuperuser

# 5. Run the API
poetry run python manage.py runserver
```

The API is now at **http://127.0.0.1:8000/** (admin at `/admin/`).

---

## Frontend setup (React + Vite)

In a second terminal, from the repository root:

```bash
cd frontend

# 1. Install dependencies
npm install

# 2. Run the dev server
npm run dev
```

The app is now at **http://localhost:5173/**. The Vite dev server proxies `/api/*` to the Django
backend on port 8000 (configured in `vite.config.js`), so no CORS juggling is needed in
development.

---

## Using the app

1. Open http://localhost:5173/
2. Log in with the seeded demo account — **`demo` / `demo12345`** (pre-filled on the form), or
   click **Create one** to register a new account (which logs you straight in).
3. Browse the catalogue; use the **search box** (title/author), the **author filter**, and the
   **sort dropdown**.
4. Click a book to open its detail page and manage your **private notes** (add / edit / delete).

---

## Dependency management

**Backend — Poetry.** All dependencies and their resolved versions are declared in
`backend/pyproject.toml` and pinned in `backend/poetry.lock`. `poetry install` recreates the exact
environment. Dev-only tools (pytest) live in a separate `dev` group; the optional Postgres driver
lives in an optional `postgres` group (`poetry install --with postgres`).

**Frontend — npm.** Declared in `frontend/package.json` and pinned in `frontend/package-lock.json`.
`npm install` reproduces the environment.

---

## Seed data

A **Django data migration** (`backend/books/migrations/0002_seed_books.py`) populates the database
with **11 books** the first time you run `migrate`. Each record includes title, author,
publication year, ISBN, page count, a description, and a cover image URL (served by Open Library).

The seeded titles span genres and eras (so search/filter/sort are easy to demo) — and include the
**Mistborn** trilogy by the same author, which is handy for showing the author filter:

> _1984_ · _Brave New World_ · _Fahrenheit 451_ · _Dune_ · _Foundation_ · _The Hobbit_ ·
> _Project Hail Mary_ · _Mistborn: The Final Empire_ · _The Well of Ascension_ ·
> _The Hero of Ages_ · _Neuromancer_

The migration is **idempotent** (uses `update_or_create` keyed on ISBN) and **reversible** (its
reverse deletes exactly those ISBNs), so it plays nicely with `migrate books zero`.

---

## The complex feature: User-Specific Book Notes

Logged-in users can attach private notes to any book and fully manage them (create, read, update,
delete). This was chosen as the centerpiece because it touches every layer — a relational data
model, authenticated CRUD endpoints, per-user authorization, and a stateful React UI.

### Data model

A `Note` (`books/models.py`) has a foreign key to **both** the owning `User` and the `Book`, plus
a `body` and `created_at` / `updated_at` timestamps. Cascade deletes keep things tidy when a user
or book is removed.

### API design & the key authorization decision

Notes are served by a single `NoteViewSet` (`books/views.py`) at `/api/notes/`. The important
design choice is **how ownership is enforced**:

- `get_queryset()` returns **only `Note.objects.filter(user=self.request.user)`**. Every list,
  retrieve, update, and delete operates on this scoped queryset, so a user physically cannot see
  or touch another user's note — a foreign note returns **404**, not 403, so the API doesn't even
  leak that the note exists.
- `perform_create()` sets `user=self.request.user` server-side, and `user` is read-only in the
  serializer. A client therefore **cannot** spoof ownership by sending a `user` field in the body.

This "scope the queryset to the owner" pattern is deliberately simpler and safer than writing
per-object permission classes: there is no code path that can accidentally expose another user's
data, because the data never enters the queryset in the first place. The behaviour is locked down
by tests (see `NotePermissionTests`).

### Authentication flow (JWT)

Login (`POST /api/auth/token/`) returns an **access** token (30 min) and a **refresh** token
(7 days). On the frontend, `src/api/client.ts` is a single shared axios instance with two
interceptors:

1. **Request:** attaches `Authorization: Bearer <access>` to every call.
2. **Response:** on a `401`, it transparently calls the refresh endpoint **once**, retries the
   original request, and — if refresh also fails — clears tokens and signals a logout. Concurrent
   401s share a single in-flight refresh promise so the token is never refreshed twice at once.

This keeps every component blissfully unaware of tokens: they just call `api.get('/notes/')`.

### Frontend interaction

`NotesPanel` (rendered on the book detail page) loads the user's notes for that book
(`/api/notes/?book=<id>`), and supports inline add/edit/delete with local optimistic state updates
so the UI feels instant without a full refetch.

### Challenges & how they were handled

- **Keeping notes strictly private** — solved with the owner-scoped queryset above rather than
  object permissions, and pinned down with explicit "user A cannot read/edit/delete user B's note"
  tests.
- **Token expiry without disrupting the user** — solved with the single-flight refresh interceptor,
  so an expired access token self-heals mid-session instead of bouncing the user to the login page.
- **Dev-time CORS / cookies** — sidestepped entirely by proxying `/api` through Vite, so the
  browser sees a single origin in development.

---

## API reference

| Method                | Endpoint                        | Auth | Purpose                                    |
| --------------------- | ------------------------------- | ---- | ------------------------------------------ |
| POST                  | `/api/auth/register/`           | —    | Create a new user account                  |
| POST                  | `/api/auth/token/`              | —    | Obtain access + refresh tokens (login)     |
| POST                  | `/api/auth/token/refresh/`      | —    | Exchange a refresh token for a new access  |
| GET                   | `/api/auth/me/`                 | ✓    | Current user `{id, username, email}`       |
| GET                   | `/api/books/`                   | —    | List books (see query params below)        |
| GET                   | `/api/books/{id}/`              | —    | Book detail                                |
| GET/POST              | `/api/notes/`                   | ✓    | List the user's notes / create a note      |
| GET/PUT/PATCH/DELETE  | `/api/notes/{id}/`              | ✓    | Retrieve / update / delete one's own note  |

**Book list query params:** `?search=` (title/author), `?author=`, `?title=`, `?year_min=`,
`?year_max=`, `?ordering=title|author|publication_year|created_at` (prefix `-` to reverse).
**Notes query param:** `?book=<id>` to scope to one book.

---

## Running the tests

The backend ships with a pytest suite (`backend/books/tests.py`) covering the seed migration,
search/filter/sort, the JWT login flow, and — most importantly — per-user note isolation.

```bash
cd backend
poetry run pytest          # 19 tests
```

---

## Assumptions & decisions

- **SQLite by default, Postgres on demand.** The database is configured via `DATABASE_URL`
  (`dj-database-url`). SQLite keeps the reviewer's setup to zero steps; to use Postgres instead,
  run `poetry install --with postgres` and set e.g.
  `DATABASE_URL=postgres://user:pass@localhost:5432/book_explorer` in `.env` — no code changes.
- **Books are publicly readable; notes require auth.** Browsing the catalogue doesn't strictly
  need a login at the API level, but the frontend gates everything behind login for a coherent UX.
- **Tokens are stored in `localStorage`.** Simplest approach for a take-home SPA; a production app
  would weigh httpOnly refresh cookies against XSS/CSRF trade-offs.
- **The frontend is TypeScript in `strict` mode.** Shared domain types live in `src/types.ts`,
  API responses are typed at every `api.get<T>()`/`post<T>()` call, and `npm run build` runs
  `tsc -b` so a type error fails the build. Run `npm run typecheck` for types only.
- **A demo user is provided** via `manage.py create_demo_user` so the app is usable immediately
  without touching the Django admin.
```
