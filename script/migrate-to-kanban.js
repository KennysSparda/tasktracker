/**
 * ONE-TIME migration: SCENARIO_1/2/3 (macro_scenario) -> TODO/IN_PROGRESS/BLOCKED/DONE (kanban_state)
 *
 * Safe to run against a live database with real data:
 *   - Idempotent: if a document has no `macro_scenario` field left, it's skipped.
 *   - Adds `color` (based on the mapped kanban_state) and `order` (by createdAt)
 *     to existing Status documents that don't have them yet.
 *   - Rewrites Task.current_macro_scenario -> Task.current_kanban_state and
 *     remaps every entry inside Task.history[] (uses an aggregation-pipeline
 *     update so the whole array is rewritten atomically per document).
 *
 * Mapping (matches the business meaning used everywhere else in the app):
 *   SCENARIO_1 (Success/Delivery)        -> DONE
 *   SCENARIO_2 (Blocked/Canceled/Issue)  -> BLOCKED
 *   SCENARIO_3 (In Progress/Working)     -> IN_PROGRESS
 *   (TODO has no old equivalent; it becomes available for new "backlog"-style
 *   statuses managers create going forward.)
 *
 * Run with: node scripts/migrate-to-kanban.js
 * (Take a mongodump backup before running this against production data.)
 */
require('dotenv').config();
const mongoose = require('mongoose');

const MONGODB_URI = process.env.MONGODB_URI;
if (!MONGODB_URI) {
  console.error('Missing MONGODB_URI in .env');
  process.exit(1);
}

const SCENARIO_TO_KANBAN = {
  SCENARIO_1: 'DONE',
  SCENARIO_2: 'BLOCKED',
  SCENARIO_3: 'IN_PROGRESS',
};

const DEFAULT_COLORS = {
  TODO: '#94a3b8',
  IN_PROGRESS: '#2563eb',
  BLOCKED: '#dc2626',
  DONE: '#16a34a',
};

async function migrate() {
  console.log('Connecting to MongoDB...');
  const conn = await mongoose.connect(MONGODB_URI);
  const db = conn.connection.db;

  const statuses = db.collection('statuses');
  const tasks = db.collection('tasks');

  // ---------- 1. Statuses ----------
  console.log('Migrating statuses...');
  const statusDocs = await statuses.find({ macro_scenario: { $exists: true } }).toArray();
  let statusOrderCounter = {}; // per sector_id counter, so columns keep a stable relative order

  for (const doc of statusDocs) {
    const kanbanState = SCENARIO_TO_KANBAN[doc.macro_scenario] || 'TODO';
    const sectorKey = String(doc.sector_id);
    statusOrderCounter[sectorKey] = (statusOrderCounter[sectorKey] || 0) + 1;

    await statuses.updateOne(
      { _id: doc._id },
      {
        $set: {
          kanban_state: kanbanState,
          color: doc.color || DEFAULT_COLORS[kanbanState],
          order: doc.order ?? statusOrderCounter[sectorKey] * 10,
        },
        $unset: { macro_scenario: '' },
      }
    );
  }
  console.log(`  -> ${statusDocs.length} status document(s) migrated.`);

  // ---------- 2. Tasks (current_macro_scenario + history[].macro_scenario) ----------
  console.log('Migrating tasks (this may take a moment on large collections)...');
  const taskCount = await tasks.countDocuments({ current_macro_scenario: { $exists: true } });

  // Aggregation-pipeline update (Mongo 4.2+): rewrite current_macro_scenario and
  // remap every element of history[] in a single atomic operation per document.
  const result = await tasks.updateMany(
    { current_macro_scenario: { $exists: true } },
    [
      {
        $set: {
          current_kanban_state: {
            $switch: {
              branches: [
                { case: { $eq: ['$current_macro_scenario', 'SCENARIO_1'] }, then: 'DONE' },
                { case: { $eq: ['$current_macro_scenario', 'SCENARIO_2'] }, then: 'BLOCKED' },
                { case: { $eq: ['$current_macro_scenario', 'SCENARIO_3'] }, then: 'IN_PROGRESS' },
              ],
              default: 'TODO',
            },
          },
          history: {
            $map: {
              input: '$history',
              as: 'h',
              in: {
                status: '$$h.status',
                moved_at: '$$h.moved_at',
                operator_name: '$$h.operator_name',
                kanban_state: {
                  $switch: {
                    branches: [
                      { case: { $eq: ['$$h.macro_scenario', 'SCENARIO_1'] }, then: 'DONE' },
                      { case: { $eq: ['$$h.macro_scenario', 'SCENARIO_2'] }, then: 'BLOCKED' },
                      { case: { $eq: ['$$h.macro_scenario', 'SCENARIO_3'] }, then: 'IN_PROGRESS' },
                    ],
                    default: 'TODO',
                  },
                },
              },
            },
          },
        },
      },
      { $unset: 'current_macro_scenario' },
    ]
  );
  console.log(`  -> ${result.modifiedCount}/${taskCount} task document(s) migrated.`);

  // ---------- 3. Consistency fix: BLOCKED is no longer terminal ----------
  // Tasks currently sitting in BLOCKED may have completed_at set from the old
  // rule (SCENARIO_2 used to be terminal too). Clear it so "active blocked
  // items" and any future "open work" filters behave correctly going forward.
  console.log('Clearing completed_at for tasks currently in BLOCKED...');
  const blockedFix = await tasks.updateMany(
    { current_kanban_state: 'BLOCKED', completed_at: { $ne: null } },
    { $set: { completed_at: null } }
  );
  console.log(`  -> ${blockedFix.modifiedCount} currently-blocked task(s) had completed_at cleared.`);

  console.log('Migration complete.');
  await mongoose.disconnect();
}

migrate().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
