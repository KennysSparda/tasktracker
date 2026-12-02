import dbConnect from '@/lib/db';
import Status, { KANBAN_STATES } from '@/models/Status';
import { NextResponse } from 'next/server';

// PATCH /api/statuses/:id
// Body: any subset of { name, kanban_state, color, order }
// Used by Admin for lightweight edits (color swatch, reordering columns)
// without needing to recreate the status.
export async function PATCH(req, { params }) {
  await dbConnect();
  const body = await req.json();
  const updates = {};

  if (body.name !== undefined) {
    if (!body.name.trim()) {
      return NextResponse.json({ error: 'name cannot be empty' }, { status: 400 });
    }
    updates.name = body.name.trim();
  }
  if (body.kanban_state !== undefined) {
    if (!KANBAN_STATES.includes(body.kanban_state)) {
      return NextResponse.json(
        { error: `kanban_state must be one of ${KANBAN_STATES.join(', ')}` },
        { status: 400 }
      );
    }
    updates.kanban_state = body.kanban_state;
  }
  if (body.color !== undefined) {
    if (!/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(body.color)) {
      return NextResponse.json({ error: 'color must be a valid hex code' }, { status: 400 });
    }
    updates.color = body.color;
  }
  if (body.order !== undefined) {
    updates.order = Number(body.order);
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json({ error: 'No valid fields to update' }, { status: 400 });
  }

  try {
    const status = await Status.findByIdAndUpdate(params.id, updates, { new: true, runValidators: true });
    if (!status) {
      return NextResponse.json({ error: 'Status not found' }, { status: 404 });
    }
    return NextResponse.json({ data: status });
  } catch (err) {
    if (err.code === 11000) {
      return NextResponse.json({ error: 'A status with this name already exists in this sector' }, { status: 409 });
    }
    return NextResponse.json({ error: 'Failed to update status' }, { status: 500 });
  }
}
