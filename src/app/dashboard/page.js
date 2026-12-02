'use client';
import { useEffect, useState } from 'react';
import BarChartMonthly from '@/components/dashboard/BarChartMonthly';
import DonutChart from '@/components/dashboard/DonutChart';
import SummaryCards from '@/components/dashboard/SummaryCards';
import StatusBreakdown from '@/components/dashboard/StatusBreakdown';
import DynamicAnalysis from '@/components/dashboard/DynamicAnalysis';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export default function DashboardPage() {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sectors, setSectors] = useState([]);
  // Shared by StatusBreakdown + DynamicAnalysis, since both are sector-scoped
  // (status names/colors and custom fields are defined per sector).
  const [sectorId, setSectorId] = useState('');

  const availableYears = Array.from({ length: 5 }, (_, i) => now.getFullYear() - i);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/dashboard?year=${year}&month=${month}`)
      .then((r) => r.json())
      .then((j) => {
        setData(j.data);
        setLoading(false);
      });
  }, [year, month]);

  useEffect(() => {
    fetch('/api/sectors')
      .then((r) => r.json())
      .then((j) => setSectors(j.data));
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="text-xl font-bold">Executive Dashboard</h1>
        <div className="flex gap-2">
          <select
            value={year}
            onChange={(e) => setYear(parseInt(e.target.value, 10))}
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white"
          >
            {availableYears.map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
          <select
            value={month}
            onChange={(e) => setMonth(parseInt(e.target.value, 10))}
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white"
          >
            {MONTHS.map((m, idx) => <option key={m} value={idx + 1}>{m}</option>)}
          </select>
        </div>
      </div>

      {loading || !data ? (
        <p className="text-sm text-gray-400">Loading metrics...</p>
      ) : (
        <>
          <SummaryCards summary={data.summary} />
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <BarChartMonthly data={data.barData} />
            <DonutChart data={data.donutData} />
          </div>

          <div className="border-t border-gray-200 pt-6 space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-3">
              <div>
                <h2 className="font-semibold">Sector Drill-down</h2>
                <p className="text-xs text-gray-500">
                  Pick a sector to see its exact status columns (with the colors defined in Admin)
                  and to compare any custom attribute you've created for it.
                </p>
              </div>
              <select
                value={sectorId}
                onChange={(e) => setSectorId(e.target.value)}
                className="border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white"
              >
                <option value="">Select sector...</option>
                {sectors.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
              </select>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <StatusBreakdown sectorId={sectorId} year={year} month={month} />
              <DynamicAnalysis sectorId={sectorId} />
            </div>
          </div>
        </>
      )}
    </div>
  );
}
