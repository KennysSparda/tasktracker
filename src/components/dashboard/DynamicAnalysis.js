'use client';
import { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer, CartesianGrid } from 'recharts';
import { SlidersHorizontal } from 'lucide-react';

// This is the piece that answers "can dashboards be built dynamically by
// picking which attribute to compare?" — yes: the sector's CustomField
// definitions drive a <select>, and the chosen field is sent to
// /api/dashboard/pivot, which builds the aggregation pipeline at runtime.
//
// `sectorId` is now controlled by the parent Dashboard page (shared with
// StatusBreakdown) so the user picks a sector once, not per-panel.
export default function DynamicAnalysis({ sectorId }) {
  const [fields, setFields] = useState([]);
  const [fieldKey, setFieldKey] = useState('');
  const [pivot, setPivot] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setFields([]);
    setFieldKey('');
    setPivot(null);
    if (!sectorId) return;
    fetch(`/api/sectors/${sectorId}/fields`)
      .then((r) => r.json())
      .then((j) => setFields(j.data));
  }, [sectorId]);

  useEffect(() => {
    if (!sectorId || !fieldKey) return;
    setLoading(true);
    fetch(`/api/dashboard/pivot?sector_id=${sectorId}&field_key=${fieldKey}`)
      .then((r) => r.json())
      .then((j) => {
        setPivot(j.data);
        setLoading(false);
      });
  }, [sectorId, fieldKey]);

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-4">
      <div className="flex items-center gap-2 mb-3">
        <SlidersHorizontal size={16} className="text-purple-600" />
        <h3 className="font-semibold text-sm">Custom Analysis — pick any attribute to compare</h3>
      </div>

      {!sectorId && (
        <p className="text-sm text-gray-400 h-[100px] flex items-center justify-center">
          Select a sector above to choose a dynamic attribute to compare.
        </p>
      )}

      {sectorId && (
        <div className="flex flex-wrap gap-2 mb-4">
          <select
            value={fieldKey}
            onChange={(e) => setFieldKey(e.target.value)}
            disabled={fields.length === 0}
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm disabled:opacity-50"
          >
            <option value="">
              {fields.length === 0 ? 'No dynamic attributes for this sector' : 'Select attribute...'}
            </option>
            {fields.map((f) => <option key={f._id} value={f.key}>{f.label}</option>)}
          </select>
        </div>
      )}

      {loading && <p className="text-sm text-gray-400">Loading...</p>}

      {pivot && pivot.fieldType === 'number' && (
        <ResponsiveContainer width="100%" height={280}>
          <BarChart data={pivot.rows}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="state" fontSize={12} />
            <YAxis fontSize={12} />
            <Tooltip />
            <Legend />
            <Bar dataKey="avg" name={`Avg. ${pivot.field.label}`} fill="#7c3aed" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      )}

      {pivot && pivot.fieldType !== 'number' && (
        <ResponsiveContainer width="100%" height={280}>
          <BarChart data={pivot.rows}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="value" fontSize={12} />
            <YAxis fontSize={12} allowDecimals={false} />
            <Tooltip />
            <Legend />
            <Bar dataKey="TODO" name="To Do" stackId="a" fill="#94a3b8" />
            <Bar dataKey="IN_PROGRESS" name="In Progress" stackId="a" fill="#2563eb" />
            <Bar dataKey="BLOCKED" name="Blocked" stackId="a" fill="#dc2626" />
            <Bar dataKey="DONE" name="Done" stackId="a" fill="#16a34a" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
