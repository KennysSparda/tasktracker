'use client';
import { useEffect, useState } from 'react';
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { CircleDot } from 'lucide-react';

// The "operational" donut: exact status names + the colors defined in
// Admin, scoped to whichever sector is selected. Complements (not replaces)
// the executive donut, which stays fixed at 4 comparable slices.
export default function StatusBreakdown({ sectorId, year, month }) {
  const [rows, setRows] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!sectorId) {
      setRows(null);
      return;
    }
    setLoading(true);
    fetch(`/api/dashboard/status-breakdown?sector_id=${sectorId}&year=${year}&month=${month}`)
      .then((r) => r.json())
      .then((j) => {
        setRows(j.data.rows);
        setLoading(false);
      });
  }, [sectorId, year, month]);

  const total = rows?.reduce((sum, r) => sum + r.count, 0) || 0;

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-4">
      <div className="flex items-center gap-2 mb-3">
        <CircleDot size={16} className="text-gray-500" />
        <h3 className="font-semibold text-sm">Status Breakdown (this sector's actual columns)</h3>
      </div>

      {!sectorId && (
        <p className="text-sm text-gray-400 h-[280px] flex items-center justify-center">
          Select a sector below to see its individual statuses.
        </p>
      )}

      {sectorId && loading && (
        <p className="text-sm text-gray-400 h-[280px] flex items-center justify-center">Loading...</p>
      )}

      {sectorId && !loading && total === 0 && (
        <p className="text-sm text-gray-400 h-[280px] flex items-center justify-center">No activity in this period.</p>
      )}

      {sectorId && !loading && total > 0 && (
        <ResponsiveContainer width="100%" height={280}>
          <PieChart>
            <Pie data={rows} dataKey="count" nameKey="name" innerRadius={65} outerRadius={100} paddingAngle={2}>
              {rows.map((entry) => (
                <Cell key={entry.name} fill={entry.color} />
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
