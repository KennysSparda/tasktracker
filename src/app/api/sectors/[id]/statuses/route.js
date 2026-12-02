import dbConnect from '@/lib/db';
import Status, { KANBAN_STATES } from '@/models/Status';
import { NextResponse } from 'next/server';

export async function GET(req, { params }) {
  await dbConnect();
  // Sort by `order` (column position) first, falling back to creation order.
  const statuses = await Status.find({ sector_id: params.id }).sort({ order: 1, createdAt: 1 }).lean();
  return NextResponse.json({ data: statuses });
}

// POST /api/sectors/:id/fields  (statuses)
// Body: { name, kanban_state, color?, order? }
export async function POST(req, { params }) {
  await dbConnect();
  const body = await req.json();
  const { name, kanban_state, color, order } = body;

  if (!name || !name.trim()) {
    return NextResponse.json({ error: 'Status name is required' }, { status: 400 });
  }

  if (!KANBAN_STATES.includes(kanban_state)) {
    return NextResponse.json(
      { error: `kanban_state must be one of ${KANBAN_STATES.join(', ')}` },
      { status: 400 }
    );
  }

  try {
    // Auto-assign the next column position if none was provided, so new
    // statuses land at the end of the board instead of all at order=0.
    let resolvedOrder = order;
    if (resolvedOrder === undefined || resolvedOrder === null) {
      const lastStatus = await Status.findOne({ sector_id: params.id }).sort({ order: -1 });
      resolvedOrder = lastStatus ? lastStatus.order + 10 : 10;
    }

    const status = await Status.create({
      name: name.trim(),
      sector_id: params.id,
      kanban_state,
      color,
      order: resolvedOrder,
    });
    return NextResponse.json({ data: status }, { status: 201 });
  } catch (err) {
    if (err.code === 11000) {
      return NextResponse.json(
        { error: 'A status with this name already exists in this sector' },
        { status: 409 }
      );
    }
    return NextResponse.json({ error: 'Failed to create status' }, { status: 500 });
  }
}
