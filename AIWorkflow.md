# AI-Assisted Development Workflow

This document explains **how AI was used to build Book Explorer**. The short version:
AI was used as an accelerator for planning and boilerplate, while all architectural
decisions were made, reviewed, and verified by me. Nothing was shipped that I can't
explain or that isn't covered by a test.

The workflow followed four repeating stages: **Plan → Break into phases → Implement →
Iterate.** Each phase was scoped so it could be built, tested, and committed on its own.

---

## 1. Plan

Before writing any code, I fed the assignment brief to the AI and worked through the
design decisions together — treating it as a design partner, not an author. The planning
conversation settled the questions that shape everything downstream:

- **Which "complex feature"?** → *User-Specific Book Notes*, because it exercises every
  layer: a relational model, authenticated CRUD, per-user authorization, and stateful UI.
  (We also implemented filtering/sorting and search — features #2 and #3 — since they
  fell out naturally from the book list.)
- **Auth strategy** → stateless **JWT** (access + refresh) over session auth, so the React
  SPA and the API stay cleanly decoupled.
- **The key authorization decision** → enforce note privacy by **scoping the queryset to
  the owner** (`get_queryset` → `filter(user=request.user)`) rather than per-object
  permission classes. Simpler, and no code path can accidentally leak another user's data.
- **Database** → SQLite for zero-setup local review, swappable to Postgres via a single
  `DATABASE_URL` env var — no code change.
- **Stack specifics** → Django 5.2 LTS + DRF, React 19 + TypeScript + Vite + Tailwind,
  Poetry for the backend, npm for the frontend.

The output of this stage was a shared understanding of the target architecture and a
phase list (below). I owned every one of these calls the AI's role was to surface
trade-offs quickly (e.g. 404-vs-403 for foreign notes, localStorage-vs-httpOnly-cookie
token storage) so I could decide with the trade-offs in front of me.

To pressure-test the plan before committing to it, I used the **`grill-me` skill** — an
adversarial interview mode where the AI relentlessly questions each design decision until
every branch of the decision tree is resolved. Rather than accepting the first plausible
plan, I had it challenge my choices (Why queryset-scoping over object permissions? What
happens when the access token expires mid-request? How does the seed migration behave when
re-run?). Working through those questions is what hardened the design and directly produced
several of the decisions above — and the iterations in stage 4.

---

## 2. Phases

The work was deliberately sliced into independent, committable phases. Each maps to a
commit in the git history, which keeps the story reviewable.

### Phase 1 — Backend foundation
Django + DRF project, `Book` and `Note` models, serializers, viewsets, JWT auth +
registration + `/me/`, the `BookFilter` (author/title/year-range), the reversible
**data migration** seeding 11 books, a `create_demo_user` command, and a **19-test**
pytest suite pinning the security-critical behaviour (per-user note isolation).

> *Commit: "set up django/drf backend: books api, jwt auth, registration and per-user notes with seed data"*

### Phase 2 — Frontend application
React + TypeScript SPA with Vite and Tailwind: routing (`react-router-dom`), an
`AuthContext`, a shared axios client with the **single-flight JWT-refresh interceptor**,
protected routes, the book list (search + author filter + sort, debounced), the book
detail page, and the `NotesPanel` with inline add/edit/delete.

> *Commit: "build react/typescript frontend with vite, tailwind and the notes ui"*

### Phase 3 — Containerization
`docker-compose.yml` wiring Postgres + Django + the Vite dev server into a one-command
run, with the backend container auto-migrating, seeding, and creating the demo user on
boot. This proved the `DATABASE_URL` swap end-to-end (SQLite locally → Postgres in Docker).

> *Commit: "containerize the stack with docker compose and postgres"*

### Phase 4 — Documentation
A comprehensive `README.md` covering setup for both halves, dependency management, the
seed-data description, and a full write-up of the complex feature's design and challenges.

> *Commit: "write project readme"*

### Phase 5 — Developer-experience polish
Ignoring TypeScript build artifacts, dropping the default Vite README, and adding a dev
`.env` so the backend runs with zero extra setup for a reviewer.

> *Commits: "ignore typescript build artifacts…", "add dev .env so the backend runs without extra setup"*

---

## 3. Implement

Within each phase, AI accelerated the **mechanical, high-volume work** — DRF viewset and
serializer scaffolding, Tailwind-heavy JSX, the pytest skeleton, and README prose. That
freed my attention for the parts that actually matter:

- Deciding **what** each component should do and how the pieces fit together.
- Reviewing every generated block line-by-line before committing it.
- Writing/keeping tests that lock down behaviour I care about — especially that user A
  can't read, edit, or delete user B's notes, and that a client can't spoof the `user`
  field on create.

The rule throughout: **AI drafts, I decide and verify.** Generated code that I couldn't
fully explain didn't survive review.

---

## 4. Iterate

Implementation wasn't one-shot. Each phase went through a review loop where I ran the
code, spotted gaps, and fed specific corrections back to the AI:

- **Concurrency in the auth flow** — the first refresh interceptor could fire multiple
  refreshes when several requests 401 at once. Iterated to a shared in-flight
  `refreshPromise` (single-flight) so the token refreshes exactly once.
- **Migration robustness** — made the seed migration **idempotent** (`update_or_create`
  keyed on ISBN) and **reversible**, so re-running `migrate` never duplicates data and
  `migrate books zero` cleanly unwinds it.
- **UI race conditions** — added `cancelled` guards to the data-fetching effects so a
  fast filter change or an unmount can't apply a stale response.
- **Config over hardcoding** — pushed settings (secret key, hosts, DB URL, CORS origins)
  into environment variables so the same code runs local, Docker, and beyond unchanged.

Each iteration ended by re-running the test suite and the app before committing.

---

## How I'd summarize it in an interview

> AI was a force multiplier for planning and boilerplate. I directed the architecture —
> JWT auth, owner-scoped querysets for note privacy, the env-driven DB swap, the
> single-flight token refresh — and I verified every decision with tests and by reading
> the code. I don't ship code I can't explain.

### What AI did well
- Fast scaffolding of repetitive DRF/React/Tailwind code.
- Surfacing trade-offs during planning so decisions were informed.
- Adversarially stress-testing the plan via the `grill-me` skill before I wrote code.
- Drafting documentation and test skeletons.

### What stayed human
- Every architectural and security decision.
- Line-by-line review before each commit.
- The tests that guarantee the behaviour, and catching what AI got wrong
  (e.g. the refresh-concurrency bug and migration idempotency).

### Known limitations (honest boundaries)
- No frontend tests yet — backend is covered; the frontend would use Vitest +
  React Testing Library next.
- The book list consumes only the first page of DRF's pagination; a production build
  would add a "load more" / pagination control.
