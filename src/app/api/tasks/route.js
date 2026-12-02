import dbConnect from '@/lib/db';
import Task from '@/models/Task';
import Status from '@/models/Status';
import { NextResponse } from 'next/server';

// GET /api/tasks?sector_id=xxx  -> list tasks for a sector (newest first)
export async function GET(req) {
  await dbConnect();
  const { searchParams } = new URL(req.url);
  const sectorId = searchParams.get('sector_id');

  if (!sectorId) {
    return NextResponse.json({ error: 'sector_id query param is required' }, { status: 400 });
  }

  const tasks = await Task.find({ sector_id: sectorId }).sort({ created_at: -1 }).lean();
  return NextResponse.json({ data: tasks });
}

// POST /api/tasks -> create a new task.
// The task is initialized in the sector's first configured status
// (or a client-provided initial_status_id).
export async function POST(req) {
  await dbConnect();
  const body = await req.json();
  const { title, description, sector_id, initial_status_id, custom_fields } = body;

  if (!title || !title.trim() || !sector_id) {
    return NextResponse.json({ error: 'title and sector_id are required' }, { status: 400 });
  }

  let initialStatus;
  if (initial_status_id) {
    initialStatus = await Status.findOne({ _id: initial_status_id, sector_id });
  } else {
    initialStatus = await Status.findOne({ sector_id }).sort({ order: 1, createdAt: 1 });
  }

  if (!initialStatus) {
    return NextResponse.json(
      { error: 'No status configured for this sector yet. Create one in Admin first.' },
      { status: 400 }
    );
  }

  const now = new Date();
  const task = await Task.create({
    title: title.trim(),
    description: description?.trim() || '',
    sector_id,
    current_status: initialStatus.name,
    current_kanban_state: initialStatus.kanban_state,
    custom_fields: custom_fields && typeof custom_fields === 'object' ? custom_fields : {},
    created_at: now,
    // Only DONE is terminal now — BLOCKED is an "open, stuck" state, not a
    // finished one, so it should never set completed_at.
    completed_at: initialStatus.kanban_state === 'DONE' ? now : null,
    history: [
      {
        status: initialStatus.name,
        kanban_state: initialStatus.kanban_state,
        moved_at: now,
        operator_name: 'system',
      },
    ],
  });

  return NextResponse.json({ data: task }, { status: 201 });
}
