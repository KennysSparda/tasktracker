'use client';
import { useState } from 'react';
import { X } from 'lucide-react';

export default function StatusModal({ task, statuses, onClose, onUpdated }) {
  const [statusId, setStatusId] = useState('');
  const [operatorName, setOperatorName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    if (!statusId || !operatorName.trim()) {
      setError('Select a status and enter the operator name.');
      return;
    }
    setLoading(true);
    setError('');
    const res = await fetch(`/api/tasks/${task._id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status_id: statusId, operator_name: operatorName }),
    });
    const json = await res.json();
    setLoading(false);
    if (!res.ok) {
      setError(json.error || 'Failed to update status');
      return;
    }
    onUpdated(json.data);
    onClose();
  }

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl p-5 w-full max-w-sm">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-semibold">Move: {task.title}</h3>
          <button onClick={onClose}><X size={18} /></button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="text-xs text-gray-500">New status</label>
            <select
              value={statusId}
              onChange={(e) => setStatusId(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm mt-1"
            >
              <option value="" disabled>Select...</option>
              {statuses.map((s) => (
                <option key={s._id} value={s._id}>{s.name} ({s.kanban_state})</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs text-gray-500">Operator name</label>
            <input
              value={operatorName}
              onChange={(e) => setOperatorName(e.target.value)}
              placeholder="Who is making this change?"
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm mt-1"
            />
          </div>
          {error && <p className="text-red-600 text-xs">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-gray-900 text-white text-sm px-3 py-2 rounded-lg disabled:opacity-50"
          >
            Confirm Transition
          </button>
        </form>
      </div>
    </div>
  );
}
