import mongoose from 'mongoose';

const SectorSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
  },
  { timestamps: true }
);

export default mongoose.models.Sector || mongoose.model('Sector', SectorSchema);
