'use client';
import { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';

// Renders one input per dynamic CustomField definition. The form doesn't
// know in advance which attributes exist for a sector — it fetches the
// sector's field definitions and builds itself at runtime.
function DynamicFieldInput({ field, value, onChange }) {
  if (field.type === 'select') {
    return (
      <select
        value={value ?? ''}
        onChange={(e) => onChange(field.key, e.target.value)}
        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
      >
        <option value="" disabled>Select {field.label}...</option>
        {field.options.map((opt) => <option key={opt} value={opt}>{opt}</option>)}
      </select>
    );
  }
  if (field.type === 'boolean') {
    return (
      <select
        value={value ?? ''}
        onChange={(e) => onChange(field.key, e.target.value === 'true')}
        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
      >
        <option value="" disabled>Select {field.label}...</option>
        <option value="true">Yes</option>
        <option value="false">No</option>
      </select>
    );
  }
  return (
    <input
      type={field.type === 'number' ? 'number' : field.type === 'date' ? 'date' : 'text'}
      value={value ?? ''}
      onChange={(e) => onChange(field.key, field.type === 'number' ? Number(e.target.value) : e.target.value)}
      placeholder={field.label}
      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
    />
  );
}

export default function TaskForm({ sectorId, onCreated }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [fields, setFields] = useState([]);
  const [customValues, setCustomValues] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setCustomValues({});
    if (!sectorId) return;
    fetch(`/api/sectors/${sectorId}/fields`)
      .then((r) => r.json())
      .then((j) => setFields(j.data));
  }, [sectorId]);

  function handleFieldChange(key, value) {
    setCustomValues((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!title.trim()) return;
    setLoading(true);
    setError('');
    const res = await fetch('/api/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title,
        description,
        sector_id: sectorId,
        custom_fields: customValues,
      }),
    });
    const json = await res.json();
    setLoading(false);
    if (!res.ok) {
      setError(json.error || 'Failed to create task');
      return;
    }
    setTitle('');
    setDescription('');
    setCustomValues({});
    onCreated(json.data);
  }

  return (
    <form onSubmit={handleSubmit} className="bg-white border border-gray-200 rounded-xl p-4 space-y-3">
      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Task title"
        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
      />
      <textarea
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        placeholder="Description (optional)"
        rows={2}
        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
      />

      {fields.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-gray-100">
          {fields.map((field) => (
            <div key={field._id}>
              <label className="text-xs text-gray-500">{field.label}</label>
              <div className="mt-1">
                <DynamicFieldInput
                  field={field}
                  value={customValues[field.key]}
                  onChange={handleFieldChange}
                />
              </div>
            </div>
          ))}
        </div>
      )}

      {error && <p className="text-red-600 text-xs">{error}</p>}
      <button
        type="submit"
        disabled={loading}
        className="flex items-center gap-1 bg-gray-900 text-white text-sm px-3 py-2 rounded-lg disabled:opacity-50"
      >
        <Plus size={16} /> Register Task
      </button>
    </form>
  );
}
