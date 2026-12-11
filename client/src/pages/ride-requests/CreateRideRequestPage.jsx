// client/src/pages/ride-requests/CreateRideRequestPage.jsx
// OWNER: Member 3 — passenger posts a ride request.

import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import Navbar from '../../components/common/Navbar';
import * as rideRequestService from '../../services/rideRequestService';
import { VEHICLE_TYPE } from '../../utils/constants';

const nowLocal = () => {
  const d = new Date(Date.now() + 60 * 60 * 1000);
  d.setSeconds(0, 0);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

export default function CreateRideRequestPage() {
  const navigate = useNavigate();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [form, setForm] = useState({
    origin: '',
    destination: '',
    desiredDeparture: nowLocal(),
    maxContribution: '',
    vehiclePreference: '',
    notes: '',
  });

  const onChange = (e) => setForm((p) => ({ ...p, [e.target.name]: e.target.value }));

  const onSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    if (!form.origin.trim() || !form.destination.trim()) return setError('Origin and destination are required.');
    if (form.maxContribution === '' || Number(form.maxContribution) < 0) return setError('Max contribution is required.');
    setSaving(true);
    try {
      await rideRequestService.create({
        origin: form.origin.trim(),
        destination: form.destination.trim(),
        desiredDeparture: new Date(form.desiredDeparture).toISOString(),
        maxContribution: Number(form.maxContribution),
        vehiclePreference: form.vehiclePreference || undefined,
        notes: form.notes.trim() || undefined,
      });
      navigate('/ride-requests', { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create ride request.');
    } finally {
      setSaving(false);
    }
  };

  const input = 'w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500';
  const label = 'block text-[11px] font-semibold uppercase tracking-wider text-gray-400 mb-1.5';

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <main className="max-w-2xl mx-auto px-4 py-8">
        <Link to="/ride-requests" className="text-xs font-semibold text-gray-500 hover:text-indigo-600">← My ride requests</Link>
        <h1 className="text-2xl font-bold text-gray-900 mt-3">Request a ride</h1>
        <p className="text-sm text-gray-500 mt-1">Let drivers in your community know where you need to go.</p>

        <form onSubmit={onSubmit} className="mt-6 bg-white rounded-3xl border border-gray-100 shadow-sm p-6 space-y-4">
          {error && <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

          <div className="grid sm:grid-cols-2 gap-4">
            <div><label className={label}>From</label><input name="origin" value={form.origin} onChange={onChange} className={input} placeholder="e.g. Banashankari" required /></div>
            <div><label className={label}>To</label><input name="destination" value={form.destination} onChange={onChange} className={input} placeholder="e.g. DSCE Campus" required /></div>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div><label className={label}>Desired departure</label><input type="datetime-local" name="desiredDeparture" value={form.desiredDeparture} onChange={onChange} className={input} required /></div>
            <div><label className={label}>Max contribution (₹)</label><input type="number" min="0" step="0.01" name="maxContribution" value={form.maxContribution} onChange={onChange} className={input} placeholder="60" required /></div>
          </div>
          <div>
            <label className={label}>Vehicle preference (optional)</label>
            <select name="vehiclePreference" value={form.vehiclePreference} onChange={onChange} className={input}>
              <option value="">No preference</option>
              <option value={VEHICLE_TYPE.CAR}>Car</option>
              <option value={VEHICLE_TYPE.BIKE}>Bike</option>
            </select>
          </div>
          <div>
            <label className={label}>Notes (optional)</label>
            <textarea name="notes" value={form.notes} onChange={onChange} rows={3} className={input} placeholder="Any pickup details..." />
          </div>

          <div className="flex gap-3 pt-2">
            <button type="submit" disabled={saving} className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold disabled:opacity-60">
              {saving ? 'Posting…' : 'Post request'}
            </button>
            <Link to="/ride-requests" className="px-5 py-2.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 text-sm font-semibold">Cancel</Link>
          </div>
        </form>
      </main>
    </div>
  );
}
