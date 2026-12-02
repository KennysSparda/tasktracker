import dbConnect from '@/lib/db';
import Task from '@/models/Task';
import Status from '@/models/Status';
import { NextResponse } from 'next/server';

// PATCH /api/tasks/:id/status
// Body: { status_id: string, operator_name: string }
//
// Core transition endpoint:
// 1. Pushes the NEW state into task.history[] with operator_name + moved_at.
// 2. Updates current_status / current_kanban_state to the new status.
// 3. completed_at is set ONLY when the new state is DONE (the sole terminal
//    state). BLOCKED is treated as "open, stuck" — it does NOT set
//    completed_at, so blocked tasks keep showing up as active work until
//    they're actually resolved into DONE (or reopened into TODO/IN_PROGRESS).
export async function PATCH(req, { params }) {
  await dbConnect();
  const body = await req.json();
  const { status_id, operator_name } = body;

  if (!status_id || !operator_name || !operator_name.trim()) {
    return NextResponse.json(
      { error: 'status_id and operator_name are required' },
      { status: 400 }
    );
  }

  const task = await Task.findById(params.id);
  if (!task) {
    return NextResponse.json({ error: 'Task not found' }, { status: 404 });
  }

  const newStatus = await Status.findOne({ _id: status_id, sector_id: task.sector_id });
  if (!newStatus) {
    return NextResponse.json(
      { error: 'Status not found for this task sector' },
      { status: 400 }
    );
  }

  const now = new Date();
  const isTerminal = newStatus.kanban_state === 'DONE';

  task.current_status = newStatus.name;
  task.current_kanban_state = newStatus.kanban_state;
  task.completed_at = isTerminal ? now : null;
  task.history.push({
    status: newStatus.name,
    kanban_state: newStatus.kanban_state,
    moved_at: now,
    operator_name: operator_name.trim(),
  });

  await task.save();

  return NextResponse.json({ data: task });
}
