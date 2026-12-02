import mongoose from 'mongoose';

export const FIELD_TYPES = ['text', 'number', 'select', 'date', 'boolean'];

const CustomFieldSchema = new mongoose.Schema(
  {
    sector_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Sector', required: true },
    key: { type: String, required: true, trim: true }, // machine key, e.g. "priority"
    label: { type: String, required: true, trim: true }, // display label, e.g. "Priority"
    type: { type: String, enum: FIELD_TYPES, required: true },
    options: { type: [String], default: [] }, // used when type === 'select'
    required: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// key must be unique within a sector (used to build custom_fields.<key>)
CustomFieldSchema.index({ sector_id: 1, key: 1 }, { unique: true });

export default mongoose.models.CustomField || mongoose.model('CustomField', CustomFieldSchema);
