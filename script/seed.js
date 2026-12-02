/**
 * Seed script — populates MongoDB Atlas with realistic demo data:
 *   - 3 sectors
 *   - 9 statuses (3 per sector, mapped to kanban states)
 *   - 100+ tasks with backdated, multi-step transition histories
 *     spread over the last 12 months, so the dashboard has
 *     something meaningful to chart immediately.
 *
 * Run with: npm run seed
 */
require('dotenv').config();
const mongoose = require('mongoose');

const MONGODB_URI = process.env.MONGODB_URI;
if (!MONGODB_URI) {
  console.error('Missing MONGODB_URI in .env');
  process.exit(1);
}

// ---- Inline schemas (kept independent from src/ so this script has no Next.js/alias deps) ----
const KANBAN_STATES = ['TODO', 'IN_PROGRESS', 'BLOCKED', 'DONE'];

const SectorSchema = new mongoose.Schema({
  name: String,
  slug: String,
}, { timestamps: true });

const StatusSchema = new mongoose.Schema({
  name: String,
  sector_id: mongoose.Schema.Types.ObjectId,
  kanban_state: { type: String, enum: KANBAN_STATES },
}, { timestamps: true });

const HistoryEntrySchema = new mongoose.Schema({
  status: String,
  kanban_state: { type: String, enum: KANBAN_STATES },
  moved_at: Date,
  operator_name: String,
}, { _id: false });

const TaskSchema = new mongoose.Schema({
  title: String,
  description: String,
  sector_id: mongoose.Schema.Types.ObjectId,
  current_status: String,
  current_kanban_state: { type: String, enum: KANBAN_STATES },
  created_at: Date,
  completed_at: Date,
  history: [HistoryEntrySchema],
});

const CustomFieldSchema = new mongoose.Schema({
  sector_id: mongoose.Schema.Types.ObjectId,
  key: String,
  label: String,
  type: { type: String, enum: ['text', 'number', 'select', 'date', 'boolean'] },
  options: [String],
  required: Boolean,
}, { timestamps: true });

const Sector = mongoose.model('Sector', SectorSchema);
const Status = mongoose.model('Status', StatusSchema);
const Task = mongoose.model('Task', TaskSchema);
const CustomField = mongoose.model('CustomField', CustomFieldSchema);

// ---- Demo data definitions ----
const SECTORS = [
  {
    name: 'Customer Support',
    statuses: [
      { name: 'Triaging', kanban_state: 'IN_PROGRESS' },
      { name: 'Resolved', kanban_state: 'DONE' },
      { name: 'Escalated - Unresolved', kanban_state: 'BLOCKED' },
    ],
    fields: [
      { key: 'priority', label: 'Priority', type: 'select', options: ['Low', 'Medium', 'High', 'Urgent'] },
      { key: 'client', label: 'Client', type: 'select', options: ['Acme', 'Globex', 'Initech', 'Umbrella'] },
    ],
    taskWords: ['Login issue', 'Billing question', 'Password reset', 'Feature request', 'Bug report',
      'Refund request', 'Account locked', 'Integration failure', 'Slow performance', 'Data export request'],
  },
  {
    name: 'Software Development',
    statuses: [
      { name: 'In Development', kanban_state: 'IN_PROGRESS' },
      { name: 'Deployed', kanban_state: 'DONE' },
      { name: 'Cancelled', kanban_state: 'BLOCKED' },
    ],
    fields: [
      { key: 'squad', label: 'Squad', type: 'select', options: ['Platform', 'Growth', 'Mobile', 'Data'] },
      { key: 'story_points', label: 'Story Points', type: 'number' },
    ],
    taskWords: ['API endpoint', 'Auth module', 'Dashboard redesign', 'Payment gateway', 'Mobile app fix',
      'Database migration', 'CI/CD pipeline', 'Search feature', 'Notification system', 'Cache optimization'],
  },
  {
    name: 'Marketing',
    statuses: [
      { name: 'Review', kanban_state: 'IN_PROGRESS' },
      { name: 'Approved', kanban_state: 'DONE' },
      { name: 'Rejected', kanban_state: 'BLOCKED' },
    ],
    fields: [
      { key: 'channel', label: 'Channel', type: 'select', options: ['Email', 'Social', 'Paid Ads', 'SEO'] },
      { key: 'budget', label: 'Budget (USD)', type: 'number' },
    ],
    taskWords: ['Q3 campaign', 'Social media post', 'Email newsletter', 'Landing page', 'Brand guideline',
      'Press release', 'Influencer partnership', 'SEO audit', 'Ad creative', 'Webinar promo'],
  },
];

const OPERATORS = ['Ana Silva', 'Bruno Costa', 'Carla Souza', 'Diego Lima', 'Elisa Rocha', 'Felipe Alves'];

function randomFrom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randomDateInLastMonths(months) {
  const now = new Date();
  const past = new Date();
  past.setMonth(now.getMonth() - months);
  const timestamp = past.getTime() + Math.random() * (now.getTime() - past.getTime());
  return new Date(timestamp);
}

function addDays(date, days) {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

async function seed() {
  console.log('Connecting to MongoDB...');
  await mongoose.connect(MONGODB_URI);

  console.log('Cleaning existing data...');
  await Promise.all([
    Sector.deleteMany({}),
    Status.deleteMany({}),
    Task.deleteMany({}),
    CustomField.deleteMany({}),
  ]);

  console.log('Creating sectors and statuses...');
  const sectorDocs = [];
  for (const sectorDef of SECTORS) {
    const slug = sectorDef.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    const sector = await Sector.create({ name: sectorDef.name, slug });

    const statusDocs = [];
    for (const statusDef of sectorDef.statuses) {
      const status = await Status.create({
        name: statusDef.name,
        sector_id: sector._id,
        kanban_state: statusDef.kanban_state,
      });
      statusDocs.push(status);
    }

    const fieldDocs = [];
    for (const fieldDef of sectorDef.fields || []) {
      const field = await CustomField.create({
        sector_id: sector._id,
        key: fieldDef.key,
        label: fieldDef.label,
        type: fieldDef.type,
        options: fieldDef.options || [],
        required: false,
      });
      fieldDocs.push(field);
    }

    sectorDocs.push({ sector, statuses: statusDocs, fields: fieldDocs, taskWords: sectorDef.taskWords });
  }

  console.log('Creating tasks with backdated histories...');
  const tasksToInsert = [];
  const TOTAL_TASKS = 120;

  for (let i = 0; i < TOTAL_TASKS; i++) {
    const sectorGroup = randomFrom(sectorDocs);
    const inProgressStatus = sectorGroup.statuses.find((s) => s.kanban_state === 'IN_PROGRESS');
    const successStatus = sectorGroup.statuses.find((s) => s.kanban_state === 'DONE');
    const blockedStatus = sectorGroup.statuses.find((s) => s.kanban_state === 'BLOCKED');

    const createdAt = randomDateInLastMonths(12);
    const history = [
      {
        status: inProgressStatus.name,
        kanban_state: inProgressStatus.kanban_state,
        moved_at: createdAt,
        operator_name: randomFrom(OPERATORS),
      },
    ];

    // Simulate realistic lifecycle: ~70% delivered, ~20% blocked/cancelled, ~10% still in progress
    const outcomeRoll = Math.random();
    let currentStatus = inProgressStatus;
    let completedAt = null;

    if (outcomeRoll < 0.7) {
      const finishDate = addDays(createdAt, Math.ceil(Math.random() * 20) + 1);
      history.push({
        status: successStatus.name,
        kanban_state: successStatus.kanban_state,
        moved_at: finishDate,
        operator_name: randomFrom(OPERATORS),
      });
      currentStatus = successStatus;
      completedAt = finishDate;
    } else if (outcomeRoll < 0.9) {
      const finishDate = addDays(createdAt, Math.ceil(Math.random() * 15) + 1);
      history.push({
        status: blockedStatus.name,
        kanban_state: blockedStatus.kanban_state,
        moved_at: finishDate,
        operator_name: randomFrom(OPERATORS),
      });
      currentStatus = blockedStatus;
      // BLOCKED is not terminal anymore — completed_at stays null while stuck.
      completedAt = null;

      // ~30% chance a blocked item gets reopened and eventually delivered later
      if (Math.random() < 0.3) {
        const reopenDate = addDays(finishDate, Math.ceil(Math.random() * 10) + 1);
        history.push({
          status: inProgressStatus.name,
          kanban_state: inProgressStatus.kanban_state,
          moved_at: reopenDate,
          operator_name: randomFrom(OPERATORS),
        });
        const redeliverDate = addDays(reopenDate, Math.ceil(Math.random() * 10) + 1);
        history.push({
          status: successStatus.name,
          kanban_state: successStatus.kanban_state,
          moved_at: redeliverDate,
          operator_name: randomFrom(OPERATORS),
        });
        currentStatus = successStatus;
        completedAt = redeliverDate;
      }
    }
    // else: remains in progress (IN_PROGRESS), no completed_at

    // Dynamically fill custom_fields based on this sector's field definitions —
    // demonstrates how the same seeding logic scales to whatever attributes
    // a manager creates in Admin, with no hardcoded field names here.
    const customFields = {};
    for (const field of sectorGroup.fields) {
      if (field.type === 'select') {
        customFields[field.key] = randomFrom(field.options);
      } else if (field.type === 'number') {
        customFields[field.key] = Math.floor(Math.random() * 20) + 1;
      }
    }

    tasksToInsert.push({
      title: `${randomFrom(sectorGroup.taskWords)} #${i + 1}`,
      description: 'Auto-generated seed task for demo/testing purposes.',
      sector_id: sectorGroup.sector._id,
      current_status: currentStatus.name,
      current_kanban_state: currentStatus.kanban_state,
      custom_fields: customFields,
      created_at: createdAt,
      completed_at: completedAt,
      history,
    });
  }

  await Task.insertMany(tasksToInsert);

  console.log(
    `Seed complete: ${sectorDocs.length} sectors, ` +
    `${sectorDocs.reduce((s, g) => s + g.statuses.length, 0)} statuses, ` +
    `${sectorDocs.reduce((s, g) => s + g.fields.length, 0)} dynamic fields, ` +
    `${tasksToInsert.length} tasks.`
  );
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
