import mongoose from 'mongoose';
import { KANBAN_STATES } from './Status';

const HistoryEntrySchema = new mongoose.Schema(
  {
    status: { type: String, required: true },
    kanban_state: { type: String, enum: KANBAN_STATES, required: true },
    moved_at: { type: Date, required: true, default: Date.now },
    operator_name: { type: String, required: true },
  },
  { _id: false }
);

const TaskSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  description: { type: String, default: '' },
  sector_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Sector', required: true },
  current_status: { type: String, required: true },
  current_kanban_state: { type: String, enum: KANBAN_STATES, required: true },
  created_at: { type: Date, default: Date.now },
  completed_at: { type: Date, default: null },
  history: { type: [HistoryEntrySchema], default: [] },
  // Schemaless bag for per-sector dynamic attributes defined via CustomField
  // (e.g. { priority: "High", client: "Acme", value: 1200 }).
  custom_fields: { type: mongoose.Schema.Types.Mixed, default: {} },
});

TaskSchema.index({ sector_id: 1, current_kanban_state: 1 });
TaskSchema.index({ 'history.moved_at': 1 });

export default mongoose.models.Task || mongoose.model('Task', TaskSchema);
