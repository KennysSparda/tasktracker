'use client';
import { useState } from 'react';
import { Plus } from 'lucide-react';

const TYPES = [
  { value: 'text', label: 'Text' },
  { value: 'number', label: 'Number' },
  { value: 'select', label: 'Select (fixed options)' },
  { value: 'date', label: 'Date' },
  { value: 'boolean', label: 'Yes/No' },
];

export default function CustomFieldForm({ sectorId, onCreated }) {
  const [label, setLabel] = useState('');
  const [type, setType] = useState('text');
  const [optionsText, setOptionsText] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!label.trim()) return;
    setLoading(true);
    setError('');

    const options = optionsText.split(',').map((o) => o.trim()).filter(Boolean);

    const res = await fetch(`/api/sectors/${sectorId}/fields`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ label, type, options }),
    });
    const json = await res.json();
    setLoading(false);
    if (!res.ok) {
      setError(json.error || 'Failed to create field');
      return;
    }
    setLabel('');
    setOptionsText('');
    onCreated(json.data);
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2 items-start">
      <input
        value={label}
        onChange={(e) => setLabel(e.target.value)}
        placeholder="e.g. Priority, Client, Estimated Value"
        className="border border-gray-300 rounded-lg px-3 py-2 text-sm flex-1"
      />
      <select
        value={type}
        onChange={(e) => setType(e.target.value)}
        className="border border-gray-300 rounded-lg px-3 py-2 text-sm"
      >
        {TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
      </select>
      {type === 'select' && (
        <input
          value={optionsText}
          onChange={(e) => setOptionsText(e.target.value)}
          placeholder="Options, comma-separated"
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm flex-1"
        />
      )}
      <button
        type="submit"
        disabled={loading}
        className="flex items-center gap-1 bg-purple-600 text-white text-sm px-3 py-2 rounded-lg disabled:opacity-50 whitespace-nowrap"
      >
        <Plus size={16} /> Add Field
      </button>
      {error && <p className="text-red-600 text-xs">{error}</p>}
    </form>
  );
}
