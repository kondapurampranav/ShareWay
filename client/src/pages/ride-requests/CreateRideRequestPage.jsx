// client/src/pages/ride-requests/CreateRideRequestPage.jsx
// Passenger form to publish a new ride request.

import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import AppLayout from '../../components/common/AppLayout';
import InputField from '../../components/forms/InputField';
import DateTimePicker from '../../components/forms/DateTimePicker';
import FormError from '../../components/forms/FormError';
import * as rideRequestService from '../../services/rideRequestService';
import { VEHICLE_TYPE, VEHICLE_LABELS } from '../../utils/constants';
import { getErrorMessage, toDateTimeLocalInput } from '../../utils/formatters';

export default function CreateRideRequestPage() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    origin: '',
    destination: '',
    desiredDeparture: '',
    maxContribution: '60',
    vehiclePreference: '',
    notes: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const minDateTime = toDateTimeLocalInput(new Date(Date.now() + 5 * 60 * 1000));

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setError(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (!formData.origin.trim() || !formData.destination.trim()) {
      setError('Origin and destination are required.');
      return;
    }

    const departure = new Date(formData.desiredDeparture);
    if (!formData.desiredDeparture || Number.isNaN(departure.getTime()) || departure <= new Date()) {
      setError('Please select a future desired departure date and time.');
      return;
    }

    const maxContrib = Number(formData.maxContribution);
    if (Number.isNaN(maxContrib) || maxContrib < 0) {
      setError('Maximum contribution must be 0 or greater.');
      return;
    }

    try {
      setSubmitting(true);
      const res = await rideRequestService.create({
        origin: formData.origin.trim(),
        destination: formData.destination.trim(),
        desiredDeparture: departure.toISOString(),
        maxContribution: maxContrib,
        vehiclePreference: formData.vehiclePreference || undefined,
        notes: formData.notes.trim() || undefined,
      });
      const created = res.data?.data;
      navigate(created?.id ? `/ride-requests/${created.id}` : '/ride-requests', { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to publish ride request.'));
    } finally {
      setSubmitting(false);
    }
  };

  const vehicleChoices = [
    { value: '', label: '🚘 Any Vehicle' },
    { value: VEHICLE_TYPE.CAR, label: VEHICLE_LABELS.CAR },
    { value: VEHICLE_TYPE.BIKE, label: VEHICLE_LABELS.BIKE },
  ];

  return (
    <AppLayout maxWidth="max-w-2xl">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Request a Ride</h1>
          <p className="text-sm text-gray-500 mt-1">
            Let community drivers know where and when you need a ride
          </p>
        </div>
        <Link
          to="/ride-requests"
          className="text-xs font-semibold text-gray-600 hover:text-indigo-600"
        >
          ← My Ride Requests
        </Link>
      </div>

      <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6 sm:p-8">
        <FormError message={error} className="mb-6" />

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <InputField
              label="Pickup Origin"
              name="origin"
              value={formData.origin}
              onChange={handleChange}
              placeholder="e.g. HSR Layout"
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <DateTimePicker
              label="Desired Departure"
              name="desiredDeparture"
              value={formData.desiredDeparture}
              onChange={handleChange}
              min={minDateTime}
              required
            />
            <InputField
              label="Max Contribution (₹)"
              name="maxContribution"
              type="number"
              min={0}
              step="1"
              value={formData.maxContribution}
              onChange={handleChange}
              hint="Maximum cost share you're comfortable offering"
              required
            />
          </div>

          <fieldset className="border-0 p-0 m-0">
            <legend className="text-xs font-semibold text-gray-700 uppercase tracking-wider mb-2">
              Vehicle Preference (Optional)
            </legend>
            <div className="grid grid-cols-3 gap-3">
              {vehicleChoices.map((choice) => {
                const selected = formData.vehiclePreference === choice.value;
                return (
                  <label
                    key={choice.value || 'any'}
                    className={`flex items-center justify-center gap-1.5 px-3 py-3 min-h-[48px] rounded-xl border cursor-pointer text-xs sm:text-sm font-semibold transition ${
                      selected
                        ? 'bg-indigo-50 border-indigo-500 text-indigo-700'
                        : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    <input
                      type="radio"
                      name="vehiclePreference"
                      value={choice.value}
                      checked={selected}
                      onChange={handleChange}
                      className="accent-indigo-600"
                    />
                    <span>{choice.label}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          <InputField
            label="Notes (Optional)"
            name="notes"
            multiline
            rows={3}
            value={formData.notes}
            onChange={handleChange}
            placeholder="Flexible pickup points, time flexibility, luggage..."
          />

          <div className="pt-2 flex items-center justify-end gap-3">
            <Link
              to="/ride-requests"
              className="px-5 py-2.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 text-sm font-semibold transition"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-sm transition disabled:opacity-60"
            >
              {submitting ? 'Publishing...' : 'Publish Ride Request'}
            </button>
          </div>
        </form>
      </div>
    </AppLayout>
  );
}
