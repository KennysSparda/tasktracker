'use client';
import { useState } from 'react';
import { Plus } from 'lucide-react';

const KANBAN_OPTIONS = [
  { value: 'TODO', label: 'TODO — Backlog / Not started' },
  { value: 'IN_PROGRESS', label: 'IN_PROGRESS — Working' },
  { value: 'BLOCKED', label: 'BLOCKED — Stuck / Issue (not terminal)' },
  { value: 'DONE', label: 'DONE — Success / Delivered (terminal)' },
];

const DEFAULT_COLORS = {
  TODO: '#94a3b8',
  IN_PROGRESS: '#2563eb',
  BLOCKED: '#dc2626',
  DONE: '#16a34a',
};

export default function StatusForm({ sectorId, onCreated }) {
  const [name, setName] = useState('');
  const [kanbanState, setKanbanState] = useState('IN_PROGRESS');
  const [color, setColor] = useState(DEFAULT_COLORS.IN_PROGRESS);
  const [colorTouched, setColorTouched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  function handleKanbanChange(value) {
    setKanbanState(value);
    // Keep suggesting a sensible default color until the user picks their own.
    if (!colorTouched) setColor(DEFAULT_COLORS[value]);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!name.trim()) return;
    setLoading(true);
    setError('');
    const res = await fetch(`/api/sectors/${sectorId}/statuses`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, kanban_state: kanbanState, color }),
    });
    const json = await res.json();
    setLoading(false);
    if (!res.ok) {
      setError(json.error || 'Failed to create status');
      return;
    }
    setName('');
    setColorTouched(false);
    setColor(DEFAULT_COLORS.IN_PROGRESS);
    onCreated(json.data);
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2 items-start">
      <input
        type="color"
        value={color}
        onChange={(e) => {
          setColor(e.target.value);
          setColorTouched(true);
        }}
        className="w-9 h-9 p-0.5 rounded cursor-pointer border border-gray-300 shrink-0"
        title="Choose the status color"
      />
      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="e.g. In Development"
        className="border border-gray-300 rounded-lg px-3 py-2 text-sm flex-1"
      />
      <select
        value={kanbanState}
        onChange={(e) => handleKanbanChange(e.target.value)}
        className="border border-gray-300 rounded-lg px-3 py-2 text-sm"
      >
        {KANBAN_OPTIONS.map((s) => (
          <option key={s.value} value={s.value}>{s.label}</option>
        ))}
      </select>
      <button
        type="submit"
        disabled={loading}
        className="flex items-center gap-1 bg-blue-600 text-white text-sm px-3 py-2 rounded-lg disabled:opacity-50 whitespace-nowrap"
      >
        <Plus size={16} /> Add Status
      </button>
      {error && <p className="text-red-600 text-xs">{error}</p>}
    </form>
  );
}
