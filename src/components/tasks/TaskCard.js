'use client';
import { useState } from 'react';
import { ArrowRightCircle, Clock } from 'lucide-react';
import StatusModal from './StatusModal';

const KANBAN_STYLES = {
  TODO: 'bg-slate-100 text-slate-700 border-slate-300',
  IN_PROGRESS: 'bg-blue-100 text-blue-700 border-blue-300',
  BLOCKED: 'bg-red-100 text-red-700 border-red-300',
  DONE: 'bg-green-100 text-green-700 border-green-300',
};

export default function TaskCard({ task, statuses, onUpdated }) {
  const [modalOpen, setModalOpen] = useState(false);

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-4 flex flex-col gap-2">
      <div className="flex items-start justify-between">
        <h3 className="font-medium text-gray-800">{task.title}</h3>
        <span className={`text-xs border rounded-full px-2 py-0.5 whitespace-nowrap ${KANBAN_STYLES[task.current_kanban_state]}`}>
          {task.current_status}
        </span>
      </div>
      {task.description && <p className="text-sm text-gray-500">{task.description}</p>}
      <div className="flex items-center gap-1 text-xs text-gray-400">
        <Clock size={12} /> {task.history?.length || 0} transition(s)
      </div>
      <button
        onClick={() => setModalOpen(true)}
        className="mt-2 flex items-center gap-1 text-sm text-blue-600 hover:underline self-start"
      >
        <ArrowRightCircle size={16} /> Move status
      </button>

      {modalOpen && (
        <StatusModal
          task={task}
          statuses={statuses}
          onClose={() => setModalOpen(false)}
          onUpdated={onUpdated}
        />
      )}
    </div>
  );
}
