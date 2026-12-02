'use client';
import { CheckCircle2, TrendingUp, AlertTriangle } from 'lucide-react';

export default function SummaryCards({ summary }) {
  const cards = [
    {
      label: 'Delivered this month',
      value: summary.totalDeliveredMonth,
      icon: CheckCircle2,
      color: 'text-green-600 bg-green-50',
    },
    {
      label: 'Completion rate (month)',
      value: `${summary.completionRate}%`,
      icon: TrendingUp,
      color: 'text-blue-600 bg-blue-50',
    },
    {
      label: 'Active blocked items',
      value: summary.activeBlockedCount,
      icon: AlertTriangle,
      color: 'text-red-600 bg-red-50',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
      {cards.map((c) => (
        <div key={c.label} className="bg-white border border-gray-200 rounded-xl p-4 flex items-center gap-3">
          <div className={`p-2 rounded-lg ${c.color}`}>
            <c.icon size={20} />
          </div>
          <div>
            <p className="text-xs text-gray-500">{c.label}</p>
            <p className="text-lg font-bold">{c.value}</p>
          </div>
        </div>
      ))}
    </div>
  );
}
