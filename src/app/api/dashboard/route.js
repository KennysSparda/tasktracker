import dbConnect from '@/lib/db';
import Task from '@/models/Task';
import { KANBAN_STATES } from '@/models/Status';
import mongoose from 'mongoose';
import { NextResponse } from 'next/server';

const MONTH_LABELS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

// GET /api/dashboard?year=2026&month=8&sector_id=optional
//
// We aggregate over history[] rather than just completed_at, because a task
// can move in/out of DONE/BLOCKED more than once (e.g. Done -> reopened ->
// Done again, or Blocked -> resumed). Every historical transition is a real
// business event and counts towards the month it happened in.
export async function GET(req) {
  await dbConnect();
  const { searchParams } = new URL(req.url);

  const year = parseInt(searchParams.get('year'), 10) || new Date().getFullYear();
  const month = parseInt(searchParams.get('month'), 10) || new Date().getMonth() + 1; // 1-12
  const sectorId = searchParams.get('sector_id');

  const baseMatch = sectorId ? { sector_id: new mongoose.Types.ObjectId(sectorId) } : {};

  // ---------- 1. BAR CHART: DONE vs BLOCKED per month, for the selected year ----------
  const barPipeline = [
    { $match: baseMatch },
    { $unwind: '$history' },
    {
      $match: {
        'history.kanban_state': { $in: ['DONE', 'BLOCKED'] },
        $expr: { $eq: [{ $year: '$history.moved_at' }, year] },
      },
    },
    {
      $group: {
        _id: {
          month: { $month: '$history.moved_at' },
          state: '$history.kanban_state',
        },
        count: { $sum: 1 },
      },
    },
  ];

  const barRaw = await Task.aggregate(barPipeline);

  const barData = MONTH_LABELS.map((label, idx) => {
    const monthNum = idx + 1;
    const done = barRaw.find((r) => r._id.month === monthNum && r._id.state === 'DONE');
    const blocked = barRaw.find((r) => r._id.month === monthNum && r._id.state === 'BLOCKED');
    return {
      month: label,
      DONE: done ? done.count : 0,
      BLOCKED: blocked ? blocked.count : 0,
    };
  });

  // ---------- 2. DONUT CHART: kanban state distribution of events within selected month ----------
  const donutPipeline = [
    { $match: baseMatch },
    { $unwind: '$history' },
    {
      $match: {
        $expr: {
          $and: [
            { $eq: [{ $year: '$history.moved_at' }, year] },
            { $eq: [{ $month: '$history.moved_at' }, month] },
          ],
        },
      },
    },
    {
      $group: {
        _id: '$history.kanban_state',
        count: { $sum: 1 },
      },
    },
  ];

  const donutRaw = await Task.aggregate(donutPipeline);
  const donutData = KANBAN_STATES.map((state) => ({
    state,
    count: donutRaw.find((r) => r._id === state)?.count || 0,
  }));

  // ---------- 3. SUMMARY CARDS ----------
  const delivered = donutData.find((d) => d.state === 'DONE').count;
  const blockedInMonth = donutData.find((d) => d.state === 'BLOCKED').count;
  const completionRate =
    delivered + blockedInMonth > 0
      ? Math.round((delivered / (delivered + blockedInMonth)) * 1000) / 10
      : 0;

  // "Active blocked items" = tasks whose CURRENT state right now is BLOCKED.
  // Since BLOCKED is no longer terminal, this is a genuinely live indicator
  // of stuck work, independent of the month/year filters.
  const activeBlockedCount = await Task.countDocuments({
    ...baseMatch,
    current_kanban_state: 'BLOCKED',
  });

  const totalDeliveredYear = barData.reduce((sum, m) => sum + m.DONE, 0);

  return NextResponse.json({
    data: {
      year,
      month,
      barData,
      donutData,
      summary: {
        totalDeliveredMonth: delivered,
        totalDeliveredYear,
        completionRate,
        activeBlockedCount,
      },
    },
  });
}
