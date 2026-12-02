# Task Tracker — Internal Task & Executive Metrics (Kanban Edition)

Next.js 14 (App Router) + MongoDB (Mongoose) + Docker. Managers create custom
sectors and status workflows (columns) on demand; every status must be mapped
to one of four **Kanban states** so dashboard metrics stay consistent
regardless of naming:

- `TODO` — Backlog / not started
- `IN_PROGRESS` — Actively being worked
- `BLOCKED` — Stuck / issue (**not terminal** — a task can sit here indefinitely)
- `DONE` — Success / delivered (**the only terminal state** — sets `completed_at`)

Each status also has a **color** (picked in Admin, editable inline) and an
**order** (column position), used to render the dashboard's per-status
breakdown with the exact visual identity a manager chose.

It also supports **fully dynamic per-sector attributes** (Admin → "Dynamic
Attributes"): define any custom field (text/number/select/date/boolean), fill
it in on task creation, and pick it in the Dashboard's "Custom Analysis" panel
to instantly get a chart grouped/compared by that attribute — no code changes.

## Project structure

```
task-tracker/
├── Dockerfile                     # multi-stage build (deps → builder → runner)
├── docker-compose.yml             # injects MONGODB_URI, exposes :3000
├── next.config.js                 # output: 'standalone'
├── scripts/
│   ├── seed.js                     # npm run seed → demo data generator
│   ├── import-csv.js               # example real-world CSV importer
│   └── migrate-to-kanban.js        # npm run migrate:kanban → one-time data migration
└── src/
    ├── lib/db.js                  # cached Mongoose connection
    ├── models/
    │   ├── Sector.js
    │   ├── Status.js               # kanban_state enum, color, order
    │   ├── Task.js                 # history[] + custom_fields (Mixed)
    │   └── CustomField.js          # dynamic per-sector attribute defs
    ├── app/
    │   ├── admin/page.js            # sectors, statuses (+ color picker), dynamic fields UI
    │   ├── tasks/page.js            # operations: create/move tasks
    │   ├── dashboard/page.js        # executive dashboard
    │   └── api/
    │       ├── sectors/route.js
    │       ├── sectors/[id]/statuses/route.js
    │       ├── sectors/[id]/fields/route.js       # dynamic fields CRUD
    │       ├── statuses/[id]/route.js              # PATCH color/order/name
    │       ├── tasks/route.js
    │       ├── tasks/[id]/status/route.js          # transition + history push
    │       ├── dashboard/route.js                  # executive monthly/donut metrics
    │       ├── dashboard/status-breakdown/route.js # colored per-status donut
    │       └── dashboard/pivot/route.js            # dynamic attribute pivot
    └── components/
        ├── admin/ (SectorForm, StatusForm, StatusBadge, CustomFieldForm)
        ├── tasks/ (SectorSelector, TaskForm, TaskCard, StatusModal)
        └── dashboard/ (BarChartMonthly, DonutChart, StatusBreakdown, SummaryCards, DynamicAnalysis)
```

## How the Kanban state mapping works

`Status` documents always carry a `kanban_state` (one of the 4 above), plus a
`color` and `order` used purely for display. When a task transitions
(`PATCH /api/tasks/:id/status`):
1. The **new** status/state is pushed into `task.history[]` along with
   `operator_name` and `moved_at`.
2. `current_status` / `current_kanban_state` are updated.
3. `completed_at` is set **only** if the new state is `DONE` (cleared if the
   task is later reopened into `TODO`/`IN_PROGRESS`/`BLOCKED`).

Dashboard aggregations read from `history[]` (not just `completed_at`), so a
task that is delivered, reopened, and re-delivered is counted correctly in
each month those events actually happened.

## Two levels of dashboard granularity

1. **Executive donut/bar** (`/api/dashboard`) — always the same 4 slices
   (`TODO/IN_PROGRESS/BLOCKED/DONE`), so it's comparable across every sector
   regardless of how many custom statuses each one has.
2. **Status Breakdown** (`/api/dashboard/status-breakdown`) — operational,
   per-sector donut using the *exact* status names and colors defined in
   Admin (e.g. `CARD`, `PRÉVIA`, `PAUSADO`...).
3. **Custom Analysis** (`/api/dashboard/pivot`) — pick any dynamic attribute
   (Admin → Dynamic Attributes) and get an instant breakdown/average by it.

## Running locally (without Docker)

```bash
npm install
cp .env.example .env        # fill in your MongoDB Atlas connection string
npm run seed                 # 3 sectors, statuses, dynamic fields, 120+ tasks
npm run dev                  # http://localhost:3000
```

## Migrating existing data (if you had the old SCENARIO_1/2/3 model)

```bash
mongodump --uri="$MONGODB_URI" --out=./backup-pre-kanban   # safety first
npm run migrate:kanban
```

This is idempotent and safe to re-run. It:
- Renames `Status.macro_scenario` → `Status.kanban_state` (remapping
  `SCENARIO_1→DONE`, `SCENARIO_2→BLOCKED`, `SCENARIO_3→IN_PROGRESS`), and adds
  `color`/`order` if missing.
- Renames `Task.current_macro_scenario` → `Task.current_kanban_state` and
  rewrites every entry inside `Task.history[]` accordingly.
- Clears `completed_at` on tasks currently sitting in `BLOCKED`, since that
  state is no longer terminal.

## Running with Docker (production)

```bash
cp .env.example .env
# edit .env and set MONGODB_URI to your Atlas cluster

docker compose build
docker compose up -d

# optional: seed the database (run once, from your host, with Node installed)
npm install
npm run seed
```

The app will be available at `http://localhost:3000`. The container runs
`node server.js` (Next.js standalone output) as the non-root `nextjs` user.

## Environment variables

| Variable       | Description                                  |
|----------------|-----------------------------------------------|
| `MONGODB_URI`  | MongoDB Atlas connection string               |
