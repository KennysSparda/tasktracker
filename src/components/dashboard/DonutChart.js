'use client';
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const COLORS = {
  TODO: '#94a3b8',
  IN_PROGRESS: '#2563eb',
  BLOCKED: '#dc2626',
  DONE: '#16a34a',
};

const LABELS = {
  TODO: 'To Do',
  IN_PROGRESS: 'In Progress',
  BLOCKED: 'Blocked',
  DONE: 'Done',
};

// Executive, high-level view: always the same 4 slices regardless of how
// many custom statuses a sector has, so it stays comparable across sectors.
// For a granular, per-status breakdown (with the colors defined in Admin),
// see the "Status Breakdown" panel below this one.
export default function DonutChart({ data }) {
  const chartData = data.map((d) => ({ name: LABELS[d.state], value: d.count, state: d.state }));
  const total = chartData.reduce((sum, d) => sum + d.value, 0);

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-4">
      <h3 className="font-semibold text-sm mb-3">Kanban State Distribution (selected month)</h3>
      {total === 0 ? (
        <p className="text-sm text-gray-400 h-[300px] flex items-center justify-center">No events in this period.</p>
      ) : (
        <ResponsiveContainer width="100%" height={300}>
          <PieChart>
            <Pie
              data={chartData}
              dataKey="value"
              nameKey="name"
              innerRadius={70}
              outerRadius={110}
              paddingAngle={2}
            >
              {chartData.map((entry) => (
                <Cell key={entry.state} fill={COLORS[entry.state]} />
              ))}
            </Pie>
            <Tooltip />
            <Legend />
          </PieChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
