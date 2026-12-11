// client/src/pages/commutes/CreateCommutePage.jsx
// Driver form to publish a new one-off commute.

import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import AppLayout from '../../components/common/AppLayout';
import InputField from '../../components/forms/InputField';
import DateTimePicker from '../../components/forms/DateTimePicker';
import FormError from '../../components/forms/FormError';
import * as commuteService from '../../services/commuteService';
import { VEHICLE_TYPE, VEHICLE_LABELS } from '../../utils/constants';
import { getErrorMessage, toDateTimeLocalInput } from '../../utils/formatters';

export default function CreateCommutePage() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    origin: '',
    destination: '',
    departureTime: '',
    vehicleType: VEHICLE_TYPE.CAR,
    totalSeats: '3',
    contributionPerSeat: '50',
    notes: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const minDateTime = toDateTimeLocalInput(new Date(Date.now() + 5 * 60 * 1000));

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => {
      const next = { ...prev, [name]: value };
      if (name === 'vehicleType' && value === VEHICLE_TYPE.BIKE && Number(prev.totalSeats) > 1) {
        next.totalSeats = '1';
      }
      return next;
    });
    setError(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (!formData.origin.trim() || !formData.destination.trim()) {
      setError('Origin and destination are required.');
      return;
    }

    const departureDate = new Date(formData.departureTime);
    if (!formData.departureTime || Number.isNaN(departureDate.getTime()) || departureDate <= new Date()) {
      setError('Please select a future departure date and time.');
      return;
    }

    const totalSeats = Number(formData.totalSeats);
    if (!Number.isInteger(totalSeats) || totalSeats < 1 || totalSeats > 10) {
      setError('Total seats must be a whole number between 1 and 10.');
      return;
    }

    const contribution = Number(formData.contributionPerSeat);
    if (Number.isNaN(contribution) || contribution < 0) {
      setError('Contribution per seat must be 0 or greater.');
      return;
    }

    try {
      setSubmitting(true);
      const res = await commuteService.create({
        origin: formData.origin.trim(),
        destination: formData.destination.trim(),
        departureTime: departureDate.toISOString(),
        vehicleType: formData.vehicleType,
        totalSeats,
        contributionPerSeat: contribution,
        notes: formData.notes.trim() || undefined,
      });
      const created = res.data?.data;
      navigate(created?.id ? `/commutes/${created.id}` : '/commutes', { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to publish commute.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppLayout maxWidth="max-w-2xl">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Post a Commute</h1>
          <p className="text-sm text-gray-500 mt-1">
            Share your upcoming drive with verified community members
          </p>
        </div>
        <Link to="/commutes" className="text-xs font-semibold text-gray-600 hover:text-indigo-600">
          ← Back to My Commutes
        </Link>
      </div>

      <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6 sm:p-8">
        <FormError message={error} className="mb-6" />

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <InputField
              label="Origin"
              name="origin"
              value={formData.origin}
              onChange={handleChange}
              placeholder="e.g. Koramangala 4th Block"
              required
            />
            <InputField
              label="Destination"
              name="destination"
              value={formData.destination}
              onChange={handleChange}
              placeholder="e.g. DSCE Campus"
              required
            />
          </div>

          <DateTimePicker
            label="Departure Date & Time"
            name="departureTime"
            value={formData.departureTime}
            onChange={handleChange}
            min={minDateTime}
            required
          />

          {/* Vehicle Type Radio Group */}
          <fieldset className="border-0 p-0 m-0">
            <legend className="text-xs font-semibold text-gray-700 uppercase tracking-wider mb-2">
              Vehicle Type <span aria-hidden="true" className="text-rose-500">*</span>
            </legend>
            <div className="grid grid-cols-2 gap-3">
              {[VEHICLE_TYPE.CAR, VEHICLE_TYPE.BIKE].map((vType) => {
                const selected = formData.vehicleType === vType;
                return (
                  <label
                    key={vType}
                    className={`flex items-center justify-center gap-2 px-4 py-3 min-h-[48px] rounded-xl border cursor-pointer text-sm font-semibold transition ${
                      selected
                        ? 'bg-indigo-50 border-indigo-500 text-indigo-700 shadow-sm'
                        : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    <input
                      type="radio"
                      name="vehicleType"
                      value={vType}
                      checked={selected}
                      onChange={handleChange}
                      className="accent-indigo-600"
                    />
                    <span>{VEHICLE_LABELS[vType]}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <InputField
              label="Available Seats"
              name="totalSeats"
              type="number"
              min={1}
              max={10}
              value={formData.totalSeats}
              onChange={handleChange}
              hint="Between 1 and 10 seats"
              required
            />
            <InputField
              label="Contribution Per Seat (₹)"
              name="contributionPerSeat"
              type="number"
              min={0}
              step="1"
              value={formData.contributionPerSeat}
              onChange={handleChange}
              hint="Shared fuel/travel cost per passenger"
              required
            />
          </div>

          <InputField
            label="Trip Notes (Optional)"
            name="notes"
            multiline
            rows={3}
            value={formData.notes}
            onChange={handleChange}
            placeholder="Pickup landmarks, helmet/luggage details, or route preferences..."
          />

          <div className="pt-2 flex items-center justify-end gap-3">
            <Link
              to="/commutes"
              className="px-5 py-2.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 text-sm font-semibold transition"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-sm transition disabled:opacity-60"
            >
              {submitting ? 'Publishing...' : 'Publish Commute'}
            </button>
          </div>
        </form>
      </div>
    </AppLayout>
  );
}
