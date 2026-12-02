import dbConnect from '@/lib/db';
import Task from '@/models/Task';
import CustomField from '@/models/CustomField';
import { KANBAN_STATES } from '@/models/Status';
import mongoose from 'mongoose';
import { NextResponse } from 'next/server';

// GET /api/dashboard/pivot?sector_id=xxx&field_key=priority&year=2026&month=8
//
// Dynamic dashboard endpoint: the CALLER chooses which attribute to
// group/compare by (any CustomField defined for the sector). The pipeline is
// built at runtime based on the field's type:
//   - text / select / boolean / date -> COUNT of tasks per distinct value,
//     broken down by kanban_state (stacked bar friendly).
//   - number -> AVG / MIN / MAX / COUNT per kanban_state (numeric summary).
export async function GET(req) {
  await dbConnect();
  const { searchParams } = new URL(req.url);

  const sectorId = searchParams.get('sector_id');
  const fieldKey = searchParams.get('field_key');
  const year = searchParams.get('year') ? parseInt(searchParams.get('year'), 10) : null;
  const month = searchParams.get('month') ? parseInt(searchParams.get('month'), 10) : null;

  if (!sectorId || !fieldKey) {
    return NextResponse.json({ error: 'sector_id and field_key are required' }, { status: 400 });
  }

  const fieldDef = await CustomField.findOne({ sector_id: sectorId, key: fieldKey }).lean();
  if (!fieldDef) {
    return NextResponse.json({ error: 'Unknown field for this sector' }, { status: 404 });
  }

  const match = { sector_id: new mongoose.Types.ObjectId(sectorId) };
  if (year) {
    match.$expr = {
      $and: [
        { $eq: [{ $year: '$created_at' }, year] },
        ...(month ? [{ $eq: [{ $month: '$created_at' }, month] }] : []),
      ],
    };
  }

  const fieldPath = `$custom_fields.${fieldKey}`;

  if (fieldDef.type === 'number') {
    const pipeline = [
      { $match: match },
      {
        $group: {
          _id: '$current_kanban_state',
          avg: { $avg: fieldPath },
          min: { $min: fieldPath },
          max: { $max: fieldPath },
          count: { $sum: 1 },
        },
      },
    ];
    const raw = await Task.aggregate(pipeline);
    const data = KANBAN_STATES.map((state) => {
      const row = raw.find((r) => r._id === state);
      return {
        state,
        avg: row ? Math.round(row.avg * 100) / 100 : 0,
        min: row ? row.min : 0,
        max: row ? row.max : 0,
        count: row ? row.count : 0,
      };
    });
    return NextResponse.json({ data: { fieldType: 'number', field: fieldDef, rows: data } });
  }

  // text / select / boolean / date -> count per distinct value, split by kanban_state
  const pipeline = [
    { $match: match },
    {
      $group: {
        _id: { value: fieldPath, state: '$current_kanban_state' },
        count: { $sum: 1 },
      },
    },
  ];
  const raw = await Task.aggregate(pipeline);

  const values = [...new Set(raw.map((r) => String(r._id.value ?? 'N/A')))];
  const rows = values.map((value) => {
    const row = { value };
    for (const state of KANBAN_STATES) {
      const match = raw.find((r) => String(r._id.value ?? 'N/A') === value && r._id.state === state);
      row[state] = match ? match.count : 0;
    }
    return row;
  });

  return NextResponse.json({ data: { fieldType: fieldDef.type, field: fieldDef, rows } });
}
