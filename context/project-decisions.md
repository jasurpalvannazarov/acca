# Project Decisions — ACCA quiz and test app

Developer-owned decision sheet. Every open choice for this project is listed once, with
options and a recommendation. Fill each `Answer:` line (or tick a box). When a section is
decided, its answers are copied into the context file named in its heading, and this sheet
keeps a dated record of what was chosen.

Status of each item: `open` → `decided`. Agents never build from an `open` item.

Design reference: the canvas "FBA Academy Student Portal Designs" (Asosiy, Darslarim,
Quiz, Kirish, Ro'yxatdan o'tish, Parolni tiklash).

---

## 1. Product → `project-overview.md`

### D-01 What we are building — open

Proposed: a student portal for an ACCA training centre. Students sign in, follow the
lessons of their group, and practise with quizzes and timed tests built from the
centre's own question bank, so they can see their weak topics before the real exam.

Answer:

### D-02 Who uses it (roles) — open

| Role | Can do | Include now? |
| --- | --- | --- |
| Student | sign in, see lessons, take quizzes and tests, see own results | [x] recommended |
| Teacher | add lessons and questions, see group results | [ ] later |
| Admin | manage groups, users, access to paid groups | [ ] later |

Recommendation: Student only in milestone 1; questions are loaded from files in the repo.

Answer:

### D-03 ACCA papers in milestone 1 — open

- [ ] FA Financial Accounting (recommended first)
- [ ] MA Management Accounting
- [ ] BT · LW · PM · TX · FR · AA · FM · SBL · SBR (later)

Answer:

### D-04 Interface language — open

- [ ] Uzbek (Latin) only — matches the designs (recommended)
- [ ] Uzbek + English
- [ ] Uzbek + Russian + English

Questions themselves stay in English (ACCA exams are in English). Answer:

---

## 2. Scope → `project-overview.md` In scope / Out of scope, then `features/`

### D-05 Screens and features in milestone 1 — open

| # | Feature | Screens (canvas) | Recommended |
| --- | --- | --- | --- |
| FEAT-01 | Authentication: login, register with group code, forgot password by SMS code, logout | Kirish, Ro'yxatdan o'tish, Parolni tiklash | yes |
| FEAT-02 | App shell: sidebar (Asosiy, Darslarim), profile in sidebar footer, header with notifications and Chiqish | all inner screens | yes |
| FEAT-03 | Dashboard: progress, average score, last results, current lesson | Asosiy | yes |
| FEAT-04 | Lessons: group tabs, locked group state, lesson list with status and score | Darslarim | yes |
| FEAT-05 | Quiz engine: practice mode (instant feedback + explanation) and timed test mode (score at end) | Quiz | yes |
| FEAT-06 | Review wrong answers after a test | Quiz result | yes |
| FEAT-07 | Notifications list (bell) | — (needs a design) | later |
| FEAT-08 | Rating, payments, vacancies, help pages (in the old sidebar) | — | out of scope |

Answer (keep / remove rows):

### D-06 Question types — open

- [x] Multiple choice, one answer (recommended)
- [x] Multiple response, choose two (recommended)
- [x] Number entry (recommended)
- [x] True / false (recommended)
- [ ] Case-based: one scenario, several questions (later)
- [ ] Written answers with a model answer (later)

Answer:

### D-07 Test rules — open

| Rule | Proposal |
| --- | --- |
| Questions per lesson test | 20 |
| Time in test mode | 1.2 minutes per mark (ACCA FA/MA pace: 2 hours for 100 marks), so a 2-mark question gets 2.4 minutes |
| Pass mark | 50% (ACCA pass mark) |
| Retakes | unlimited; dashboard shows best and last score |
| Shuffle | questions and options shuffled each attempt |
| Next lesson unlocks when | the previous lesson's test is passed (≥ 50%) — or TBD by teacher |

Answer:

---

## 3. Question data → `database.md` + a seed folder

### D-08 How you give me the questions — open

- [ ] PDF or Word files (I extract and convert them; you check a sample)
- [ ] Excel / CSV sheet using the columns below (recommended: easiest to check)
- [ ] JSON files

Answer:

### D-09 Question record format — open

One record per question:

| Field | Example | Notes |
| --- | --- | --- |
| `paper` | `FA` | ACCA paper code |
| `lesson` | `7` | lesson number the question belongs to |
| `topic` | `Depreciation` | used for the weak-topic report |
| `type` | `mcq` · `multi` · `number` · `truefalse` | |
| `question` | `A machine costs $20,000 …` | |
| `options` | `$5,000 | $4,500 | $4,000 | $3,500` | empty for `number` |
| `answer` | `B` · `A,C` · `4500` | letter(s) or the number |
| `explanation` | `($20,000 − $2,000) ÷ 4 = $4,500` | shown after answering |

Answer:

---

## 4. Stack → `architecture.md`

### D-10 Application type — open

- [ ] Web app, Next.js (App Router) + TypeScript + Tailwind — one codebase for pages and API (recommended)
- [ ] Static web app (HTML + JavaScript, questions in JSON, progress in the browser only) — fastest, but no real login
- [ ] React (Vite) front end + separate API (NestJS or Express)

Answer:

### D-11 Database and auth — open

| Item | Recommendation | Alternative |
| --- | --- | --- |
| Database | PostgreSQL | SQLite for a local demo |
| ORM | Prisma | Drizzle |
| Login | phone number + password, session cookie | phone + SMS code only |
| SMS for password reset | TBD provider (e.g. Eskiz, Play Mobile) — needs an account and key | email reset instead |
| Group code on register | given by the centre (e.g. `FA 936`), checked against the groups table | open registration |

Answer:

### D-12 Hosting — open

- [ ] Vercel + managed Postgres (recommended for Next.js)
- [ ] Own VPS
- [ ] Not decided yet (TBD)

Answer:

---

## 5. Design direction → `design.md` §1 and `ui-context.md` tokens

The canvas follows your screenshot (dark-green sidebar, white cards, green accent). Some
of it breaks the kit's banned patterns in `design.md` §2, so each needs a yes or no:

| Item on the canvas | Kit rule | Options |
| --- | --- | --- |
| Inter font | "default fonts nobody chose" is banned | keep Inter on purpose · switch to e.g. `Manrope` / `Onest` (both support Uzbek letters) |
| Pill buttons and tabs | pills everywhere are banned | pills for tabs only, 10 px radius for buttons (recommended) · keep pills |
| 4 number cards on Asosiy | KPI-card dashboard banned unless asked | keep (you asked for progress) · replace with one progress panel |
| "Xush kelibsiz, Jasur" greeting | "Welcome back!" copy banned | keep · replace with group and exam countdown only |

### D-13 Direction lines — open

- Product feel: calm, exact, encouraging
- References: your current portal (sidebar and colours)
- Fonts: TBD (see table)
- Colour: neutral `#f2f5f3` base, sidebar `#0f3b2e`, accent `#1e7a55` for primary action, active nav, focus and progress only
- Density: comfortable, 8 px rhythm
- Radius: 8 / 12 / 16 (inputs and buttons 10–12, cards 16)
- Shadow: borders only, no shadows on app screens
- Icons: Lucide, 2 px stroke, no emoji
- Motion: progress bars and answer feedback only, 150–250 ms, off under reduced motion
- Imagery: none inside the app; one illustration on auth screens
- Gradients / glass: never
- Theme: light only in milestone 1 (dark later)

Answer (agree / change lines):

---

## 6. Repository housekeeping (found while checking the repo)

- `CLAUDE.md`, `AGENTS.md` and the setup skill run `.claude/skills/build/scripts/kit_check.py`,
  but there is no `.claude/skills/build/` folder in the repo, so the build skill and the
  consistency check are missing. Add them from the kit, or remove the references.
- `origin/main` and `origin/master` hold the same commit. Keep one default branch (recommended: `main`).

---

## Decided

Dated record, newest first. Each line: `D-NN — answer — copied to <file> — date`.

- _(none yet)_
