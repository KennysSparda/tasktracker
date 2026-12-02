import mongoose from 'mongoose';

// Renamed from MACRO_SCENARIOS: same purpose (many custom status names roll up
// into a fixed, comparable set of buckets), now expressed in Kanban semantics
// and expanded to 4 buckets so "not started yet" (TODO) has a home distinct
// from "actively being worked" (IN_PROGRESS).
export const KANBAN_STATES = ['TODO', 'IN_PROGRESS', 'BLOCKED', 'DONE'];

const DEFAULT_COLORS = {
  TODO: '#94a3b8',
  IN_PROGRESS: '#2563eb',
  BLOCKED: '#dc2626',
  DONE: '#16a34a',
};

const StatusSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    sector_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Sector', required: true },
    kanban_state: { type: String, enum: KANBAN_STATES, required: true },
    // Visual identity for this status/column, editable in Admin.
    color: { type: String, trim: true },
    // Column position within the sector's board (ascending). Lets a manager
    // reorder columns without changing kanban_state classification.
    order: { type: Number, default: 0 },
  },
  { timestamps: true }
);

StatusSchema.pre('validate', function setDefaultColor(next) {
  if (!this.color) {
    this.color = DEFAULT_COLORS[this.kanban_state] || '#3b82f6';
  }
  next();
});

// A status name must be unique within a given sector
StatusSchema.index({ sector_id: 1, name: 1 }, { unique: true });

export default mongoose.models.Status || mongoose.model('Status', StatusSchema);
