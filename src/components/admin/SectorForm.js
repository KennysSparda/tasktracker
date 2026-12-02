'use client';
import { useState } from 'react';
import { Plus } from 'lucide-react';

export default function SectorForm({ onCreated }) {
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    if (!name.trim()) return;
    setLoading(true);
    setError('');
    const res = await fetch('/api/sectors', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name }),
    });
    const json = await res.json();
    setLoading(false);
    if (!res.ok) {
      setError(json.error || 'Failed to create sector');
      return;
    }
    setName('');
    onCreated(json.data);
  }

  return (
    <form onSubmit={handleSubmit} className="flex gap-2 items-start">
      <div className="flex-1">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Customer Support"
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
        />
        {error && <p className="text-red-600 text-xs mt-1">{error}</p>}
      </div>
      <button
        type="submit"
        disabled={loading}
        className="flex items-center gap-1 bg-gray-900 text-white text-sm px-3 py-2 rounded-lg disabled:opacity-50"
      >
        <Plus size={16} /> Add Sector
      </button>
    </form>
  );
}
