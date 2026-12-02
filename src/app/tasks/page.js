'use client';
import { useEffect, useState } from 'react';
import SectorSelector from '@/components/tasks/SectorSelector';
import TaskForm from '@/components/tasks/TaskForm';
import TaskCard from '@/components/tasks/TaskCard';

export default function TasksPage() {
  const [sectors, setSectors] = useState([]);
  const [sectorId, setSectorId] = useState('');
  const [statuses, setStatuses] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch('/api/sectors')
      .then((r) => r.json())
      .then((j) => setSectors(j.data));
  }, []);

  useEffect(() => {
    if (!sectorId) return;
    setLoading(true);
    Promise.all([
      fetch(`/api/sectors/${sectorId}/statuses`).then((r) => r.json()),
      fetch(`/api/tasks?sector_id=${sectorId}`).then((r) => r.json()),
    ]).then(([statusJson, taskJson]) => {
      setStatuses(statusJson.data);
      setTasks(taskJson.data);
      setLoading(false);
    });
  }, [sectorId]);

  function handleTaskCreated(task) {
    setTasks((prev) => [task, ...prev]);
  }

  function handleTaskUpdated(updatedTask) {
    setTasks((prev) => prev.map((t) => (t._id === updatedTask._id ? updatedTask : t)));
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold mb-3">Operations</h1>
        <SectorSelector sectors={sectors} value={sectorId} onChange={setSectorId} />
      </div>

      {!sectorId && <p className="text-sm text-gray-400">Select a sector to view and manage tasks.</p>}

      {sectorId && (
        <>
          <TaskForm sectorId={sectorId} onCreated={handleTaskCreated} />

          {loading && <p className="text-sm text-gray-400">Loading tasks...</p>}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {tasks.map((task) => (
              <TaskCard key={task._id} task={task} statuses={statuses} onUpdated={handleTaskUpdated} />
            ))}
          </div>
          {!loading && tasks.length === 0 && (
            <p className="text-sm text-gray-400">No tasks yet for this sector.</p>
          )}
        </>
      )}
    </div>
  );
}
