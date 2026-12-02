'use client';
import { useState } from 'react';

// Picks black or white text based on the perceived brightness of the
// background hex color, so custom colors stay readable automatically.
function readableTextColor(hex) {
  if (!hex) return '#111827';
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const r = parseInt(full.substring(0, 2), 16);
  const g = parseInt(full.substring(2, 4), 16);
  const b = parseInt(full.substring(4, 6), 16);
  const brightness = (r * 299 + g * 587 + b * 114) / 1000;
  return brightness > 150 ? '#111827' : '#ffffff';
}

// A status badge whose color can be edited inline by clicking the swatch —
// no separate edit screen needed for the common "just tweak the color" case.
export default function StatusBadge({ status, onColorChange }) {
  const [saving, setSaving] = useState(false);

  async function handleColorInput(e) {
    const newColor = e.target.value;
    setSaving(true);
    const res = await fetch(`/api/statuses/${status._id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ color: newColor }),
    });
    const json = await res.json();
    setSaving(false);
    if (res.ok) onColorChange(json.data);
  }

  return (
    <span
      className="inline-flex items-center gap-2 text-xs rounded-full pl-1.5 pr-3 py-1 border border-black/10"
      style={{ backgroundColor: status.color, color: readableTextColor(status.color) }}
    >
      <label className="relative w-4 h-4 rounded-full border border-white/60 cursor-pointer shrink-0" title="Change color">
        <input
          type="color"
          value={status.color}
          onChange={handleColorInput}
          className="absolute inset-0 opacity-0 cursor-pointer w-4 h-4"
        />
      </label>
      <span className={saving ? 'opacity-50' : ''}>
        {status.name} <span className="opacity-70">· {status.kanban_state}</span>
      </span>
    </span>
  );
}
