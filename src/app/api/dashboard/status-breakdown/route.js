import dbConnect from '@/lib/db';
import Task from '@/models/Task';
import Status from '@/models/Status';
import mongoose from 'mongoose';
import { NextResponse } from 'next/server';

// GET /api/dashboard/status-breakdown?sector_id=xxx&year=2026&month=8
//
// Granular, operational view: instead of the fixed 4-slice executive donut,
// this breaks tasks down by their EXACT current status name (CARD, PRÉVIA,
// PAUSADO...), using the color each manager picked for that status in Admin.
// Scoped to a single sector, since status names/colors are sector-specific.
export async function GET(req) {
  await dbConnect();
  const { searchParams } = new URL(req.url);

  const sectorId = searchParams.get('sector_id');
  const year = searchParams.get('year') ? parseInt(searchParams.get('year'), 10) : null;
  const month = searchParams.get('month') ? parseInt(searchParams.get('month'), 10) : null;

  if (!sectorId) {
    return NextResponse.json({ error: 'sector_id is required' }, { status: 400 });
  }

  const match = { sector_id: new mongoose.Types.ObjectId(sectorId) };

  let pipeline;
  if (year) {
    // Count events (history entries) that happened in the selected period —
    // consistent with how the executive donut/bar chart count activity.
    pipeline = [
      { $match: match },
      { $unwind: '$history' },
      {
        $match: {
          $expr: {
            $and: [
              { $eq: [{ $year: '$history.moved_at' }, year] },
              ...(month ? [{ $eq: [{ $month: '$history.moved_at' }, month] }] : []),
            ],
          },
        },
      },
      { $group: { _id: '$history.status', count: { $sum: 1 } } },
    ];
  } else {
    // No period filter -> snapshot of where tasks currently sit right now.
    pipeline = [
      { $match: match },
      { $group: { _id: '$current_status', count: { $sum: 1 } } },
    ];
  }

  const raw = await Task.aggregate(pipeline);

  // Join with Status definitions to get color + column order for each name.
  const statuses = await Status.find({ sector_id: sectorId }).sort({ order: 1 }).lean();
  const statusMap = new Map(statuses.map((s) => [s.name, s]));

  const rows = raw
    .map((r) => {
      const def = statusMap.get(r._id);
      return {
        name: r._id || 'Unknown',
        count: r.count,
        color: def?.color || '#94a3b8',
        order: def?.order ?? 999,
      };
    })
    .sort((a, b) => a.order - b.order);

  return NextResponse.json({ data: { rows } });
}
