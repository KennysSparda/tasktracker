'use client';
import { useEffect, useState } from 'react';
import SectorForm from '@/components/admin/SectorForm';
import StatusForm from '@/components/admin/StatusForm';
import CustomFieldForm from '@/components/admin/CustomFieldForm';
import StatusBadge from '@/components/admin/StatusBadge';

export default function AdminPage() {
  const [sectors, setSectors] = useState([]);
  const [statusesBySector, setStatusesBySector] = useState({});
  const [fieldsBySector, setFieldsBySector] = useState({});
  const [loading, setLoading] = useState(true);

  async function loadSectors() {
    setLoading(true);
    const res = await fetch('/api/sectors');
    const json = await res.json();
    setSectors(json.data);
    setLoading(false);

    // load statuses + dynamic custom fields for each sector
    const statusEntries = await Promise.all(
      json.data.map(async (s) => {
        const r = await fetch(`/api/sectors/${s._id}/statuses`);
        const j = await r.json();
        return [s._id, j.data];
      })
    );
    setStatusesBySector(Object.fromEntries(statusEntries));

    const fieldEntries = await Promise.all(
      json.data.map(async (s) => {
        const r = await fetch(`/api/sectors/${s._id}/fields`);
        const j = await r.json();
        return [s._id, j.data];
      })
    );
    setFieldsBySector(Object.fromEntries(fieldEntries));
  }

  useEffect(() => {
    loadSectors();
  }, []);

  function handleSectorCreated(sector) {
    setSectors((prev) => [...prev, sector]);
    setStatusesBySector((prev) => ({ ...prev, [sector._id]: [] }));
    setFieldsBySector((prev) => ({ ...prev, [sector._id]: [] }));
  }

  function handleStatusCreated(sectorId, status) {
    setStatusesBySector((prev) => ({
      ...prev,
      [sectorId]: [...(prev[sectorId] || []), status],
    }));
  }

  function handleFieldCreated(sectorId, field) {
    setFieldsBySector((prev) => ({
      ...prev,
      [sectorId]: [...(prev[sectorId] || []), field],
    }));
  }

  function handleStatusUpdated(sectorId, updatedStatus) {
    setStatusesBySector((prev) => ({
      ...prev,
      [sectorId]: (prev[sectorId] || []).map((s) => (s._id === updatedStatus._id ? updatedStatus : s)),
    }));
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-xl font-bold mb-1">Admin — Sectors & Workflows</h1>
        <p className="text-sm text-gray-500 mb-4">
          Create sectors and define their custom status workflow. Every status must map to a
          Kanban state (TODO / IN_PROGRESS / BLOCKED / DONE) so dashboard metrics stay
          consistent across all sectors.
        </p>
        <div className="bg-white border border-gray-200 rounded-xl p-4">
          <SectorForm onCreated={handleSectorCreated} />
        </div>
      </div>

      {loading && <p className="text-sm text-gray-400">Loading sectors...</p>}

      <div className="space-y-6">
        {sectors.map((sector) => (
          <div key={sector._id} className="bg-white border border-gray-200 rounded-xl p-4">
            <h2 className="font-semibold text-gray-800 mb-1">{sector.name}</h2>
            <p className="text-xs text-gray-400 mb-3">slug: {sector.slug}</p>

            <div className="flex flex-wrap gap-2 mb-4">
              {(statusesBySector[sector._id] || []).map((status) => (
                <StatusBadge
                  key={status._id}
                  status={status}
                  onColorChange={(updated) => handleStatusUpdated(sector._id, updated)}
                />
              ))}
              {(statusesBySector[sector._id] || []).length === 0 && (
                <span className="text-xs text-gray-400">No statuses yet — add one below.</span>
              )}
            </div>

            <StatusForm
              sectorId={sector._id}
              onCreated={(status) => handleStatusCreated(sector._id, status)}
            />

            <hr className="my-4 border-gray-100" />

            <h3 className="text-xs font-semibold text-gray-500 uppercase mb-2">
              Dynamic Attributes (drive the Dashboard&apos;s custom analysis)
            </h3>
            <div className="flex flex-wrap gap-2 mb-3">
              {(fieldsBySector[sector._id] || []).map((field) => (
                <span
                  key={field._id}
                  className="text-xs border border-purple-300 bg-purple-50 text-purple-700 rounded-full px-3 py-1"
                >
                  {field.label} <span className="opacity-60">· {field.type}</span>
                </span>
              ))}
              {(fieldsBySector[sector._id] || []).length === 0 && (
                <span className="text-xs text-gray-400">
                  No dynamic attributes yet — add one to unlock custom dashboard breakdowns.
                </span>
              )}
            </div>
            <CustomFieldForm
              sectorId={sector._id}
              onCreated={(field) => handleFieldCreated(sector._id, field)}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
