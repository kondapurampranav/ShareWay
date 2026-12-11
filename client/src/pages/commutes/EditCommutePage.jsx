// client/src/pages/commutes/EditCommutePage.jsx
// Driver form to update an existing commute.

import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import AppLayout from '../../components/common/AppLayout';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import InputField from '../../components/forms/InputField';
import DateTimePicker from '../../components/forms/DateTimePicker';
import FormError from '../../components/forms/FormError';
import * as commuteService from '../../services/commuteService';
import { VEHICLE_TYPE, VEHICLE_LABELS, COMMUTE_STATUS } from '../../utils/constants';
import { getErrorMessage, toDateTimeLocalInput } from '../../utils/formatters';

export default function EditCommutePage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    origin: '',
    destination: '',
    departureTime: '',
    vehicleType: VEHICLE_TYPE.CAR,
    totalSeats: '1',
    contributionPerSeat: '0',
    notes: '',
  });
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [status, setStatus] = useState(null);

  useEffect(() => {
    setLoading(true);
    commuteService
      .getById(id)
      .then((res) => {
        const c = res.data?.data;
        if (!c) {
          setError('Commute not found.');
          return;
        }
        setStatus(c.status);
        setFormData({
          origin: c.origin || '',
          destination: c.destination || '',
          departureTime: toDateTimeLocalInput(c.departureTime),
          vehicleType: c.vehicleType || VEHICLE_TYPE.CAR,
          totalSeats: String(c.totalSeats ?? 1),
          contributionPerSeat: String(Number(c.contributionPerSeat ?? 0)),
          notes: c.notes || '',
        });
      })
      .catch((err) => setError(getErrorMessage(err, 'Failed to load commute details.')))
      .finally(() => setLoading(false));
  }, [id]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setError(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    const departureDate = new Date(formData.departureTime);
    if (!formData.departureTime || Number.isNaN(departureDate.getTime()) || departureDate <= new Date()) {
      setError('Departure time must be in the future.');
      return;
    }

    const totalSeats = Number(formData.totalSeats);
    if (!Number.isInteger(totalSeats) || totalSeats < 1 || totalSeats > 10) {
      setError('Total seats must be between 1 and 10.');
      return;
    }

    const contribution = Number(formData.contributionPerSeat);
    if (Number.isNaN(contribution) || contribution < 0) {
      setError('Contribution per seat must be non-negative.');
      return;
    }

    try {
      setSubmitting(true);
      await commuteService.update(id, {
        origin: formData.origin.trim(),
        destination: formData.destination.trim(),
        departureTime: departureDate.toISOString(),
        vehicleType: formData.vehicleType,
        totalSeats,
        contributionPerSeat: contribution,
        notes: formData.notes.trim(),
      });
      navigate(`/commutes/${id}`, { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to update commute.'));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <AppLayout maxWidth="max-w-2xl">
        <LoadingSpinner label="Loading commute..." />
      </AppLayout>
    );
  }

  const isLocked = status === COMMUTE_STATUS.COMPLETED || status === COMMUTE_STATUS.CANCELLED;

  return (
    <AppLayout maxWidth="max-w-2xl">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Edit Commute</h1>
          <p className="text-sm text-gray-500 mt-1">Update route, departure time, or seat capacity</p>
        </div>
        <Link
          to={`/commutes/${id}`}
          className="text-xs font-semibold text-gray-600 hover:text-indigo-600"
        >
          ← Back to Details
        </Link>
      </div>

      <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6 sm:p-8">
        <FormError message={error} className="mb-6" />

        {isLocked ? (
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-sm">
            This commute is <span className="font-semibold">{status}</span> and can no longer be edited.
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <InputField
                label="Origin"
                name="origin"
                value={formData.origin}
                onChange={handleChange}
                required
              />
              <InputField
                label="Destination"
                name="destination"
                value={formData.destination}
                onChange={handleChange}
                required
              />
            </div>

            <DateTimePicker
              label="Departure Date & Time"
              name="departureTime"
              value={formData.departureTime}
              onChange={handleChange}
              required
            />

            <fieldset className="border-0 p-0 m-0">
              <legend className="text-xs font-semibold text-gray-700 uppercase tracking-wider mb-2">
                Vehicle Type
              </legend>
              <div className="grid grid-cols-2 gap-3">
                {[VEHICLE_TYPE.CAR, VEHICLE_TYPE.BIKE].map((vType) => {
                  const selected = formData.vehicleType === vType;
                  return (
                    <label
                      key={vType}
                      className={`flex items-center justify-center gap-2 px-4 py-3 min-h-[48px] rounded-xl border cursor-pointer text-sm font-semibold transition ${
                        selected
                          ? 'bg-indigo-50 border-indigo-500 text-indigo-700'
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
                label="Total Seats"
                name="totalSeats"
                type="number"
                min={1}
                max={10}
                value={formData.totalSeats}
                onChange={handleChange}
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
                required
              />
            </div>

            <InputField
              label="Notes"
              name="notes"
              multiline
              rows={3}
              value={formData.notes}
              onChange={handleChange}
            />

            <div className="pt-2 flex items-center justify-end gap-3">
              <Link
                to={`/commutes/${id}`}
                className="px-5 py-2.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 text-sm font-semibold transition"
              >
                Cancel
              </Link>
              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-sm transition disabled:opacity-60"
              >
                {submitting ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        )}
      </div>
    </AppLayout>
  );
}
