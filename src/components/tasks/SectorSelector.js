'use client';

export default function SectorSelector({ sectors, value, onChange }) {
  return (
    <select
      value={value || ''}
      onChange={(e) => onChange(e.target.value)}
      className="border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white"
    >
      <option value="" disabled>Select a sector...</option>
      {sectors.map((s) => (
        <option key={s._id} value={s._id}>{s.name}</option>
      ))}
    </select>
  );
}
