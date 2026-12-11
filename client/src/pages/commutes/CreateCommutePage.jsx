// client/src/pages/commutes/CreateCommutePage.jsx
// OWNER: Member 2 — create a commute (driver offers a ride).

import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import Navbar from '../../components/common/Navbar';
import * as commuteService from '../../services/commuteService';
import { VEHICLE_TYPE } from '../../utils/constants';

const nowLocal = () => {
  const d = new Date(Date.now() + 60 * 60 * 1000);
  d.setSeconds(0, 0);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

export default function CreateCommutePage() {
  const navigate = useNavigate();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [form, setForm] = useState({
    origin: '',
    destination: '',
    departureTime: nowLocal(),
    vehicleType: VEHICLE_TYPE.CAR,
    totalSeats: 3,
    contributionPerSeat: '',
    notes: '',
  });

  const onChange = (e) => setForm((p) => ({ ...p, [e.target.name]: e.target.value }));

  const onSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    if (!form.origin.trim() || !form.destination.trim()) {
      setError('Origin and destination are required.');
      return;
    }
    if (!form.contributionPerSeat && form.contributionPerSeat !== 0) {
      setError('Contribution per seat is required.');
      return;
    }
    setSaving(true);
    try {
      await commuteService.create({
        origin: form.origin.trim(),
        destination: form.destination.trim(),
        departureTime: new Date(form.departureTime).toISOString(),
        vehicleType: form.vehicleType,
        totalSeats: Number(form.totalSeats),
        contributionPerSeat: Number(form.contributionPerSeat),
        notes: form.notes.trim() || undefined,
      });
      navigate('/commutes', { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create commute.');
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
        <Link to="/commutes" className="text-xs font-semibold text-gray-500 hover:text-indigo-600">← My commutes</Link>
        <h1 className="text-2xl font-bold text-gray-900 mt-3">Offer a ride</h1>
        <p className="text-sm text-gray-500 mt-1">Publish a planned commute so passengers can request a seat.</p>

        <form onSubmit={onSubmit} className="mt-6 bg-white rounded-3xl border border-gray-100 shadow-sm p-6 space-y-4">
          {error && <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

          <div className="grid sm:grid-cols-2 gap-4">
            <div><label className={label}>From</label><input name="origin" value={form.origin} onChange={onChange} className={input} placeholder="e.g. Kumaraswamy Layout" required /></div>
            <div><label className={label}>To</label><input name="destination" value={form.destination} onChange={onChange} className={input} placeholder="e.g. DSCE Campus" required /></div>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div><label className={label}>Departure time</label><input type="datetime-local" name="departureTime" value={form.departureTime} onChange={onChange} className={input} required /></div>
            <div>
              <label className={label}>Vehicle</label>
              <select name="vehicleType" value={form.vehicleType} onChange={onChange} className={input}>
                <option value={VEHICLE_TYPE.CAR}>Car</option>
                <option value={VEHICLE_TYPE.BIKE}>Bike</option>
              </select>
            </div>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div><label className={label}>Total seats</label><input type="number" min="1" max="10" name="totalSeats" value={form.totalSeats} onChange={onChange} className={input} required /></div>
            <div><label className={label}>Contribution per seat (₹)</label><input type="number" min="0" step="0.01" name="contributionPerSeat" value={form.contributionPerSeat} onChange={onChange} className={input} placeholder="50" required /></div>
          </div>
          <div>
            <label className={label}>Notes (optional)</label>
            <textarea name="notes" value={form.notes} onChange={onChange} rows={3} className={input} placeholder="Pickup point, timing notes..." />
          </div>

          <div className="flex gap-3 pt-2">
            <button type="submit" disabled={saving} className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold disabled:opacity-60">
              {saving ? 'Publishing…' : 'Publish commute'}
            </button>
            <Link to="/commutes" className="px-5 py-2.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 text-sm font-semibold">Cancel</Link>
          </div>
        </form>
      </main>
    </div>
  );
}
