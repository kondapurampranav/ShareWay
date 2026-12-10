// client/src/pages/commutes/RecurringSchedulePage.jsx
// Manage weekly recurring commute schedules and cancel individual date instances.

import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import AppLayout from '../../components/common/AppLayout';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import InputField from '../../components/forms/InputField';
import DateTimePicker from '../../components/forms/DateTimePicker';
import FormError from '../../components/forms/FormError';
import * as commuteService from '../../services/commuteService';
import { VEHICLE_TYPE, VEHICLE_LABELS, WEEKDAYS, COMMUTE_STATUS } from '../../utils/constants';
import {
  formatDate,
  formatClockTime,
  formatCurrency,
  toDateInput,
  getErrorMessage,
} from '../../utils/formatters';

export default function RecurringSchedulePage() {
  const [schedules, setSchedules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    origin: '',
    destination: '',
    departureTime: '08:30',
    vehicleType: VEHICLE_TYPE.CAR,
    totalSeats: '3',
    contributionPerSeat: '50',
    daysOfWeek: [1, 2, 3, 4, 5],
    notes: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState(null);

  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  const loadSchedules = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await commuteService.listRecurring();
      setSchedules(res.data?.data || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load recurring schedules.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSchedules();
  }, [loadSchedules]);

  const toggleDay = (dayValue) => {
    setFormData((prev) => {
      const exists = prev.daysOfWeek.includes(dayValue);
      const daysOfWeek = exists
        ? prev.daysOfWeek.filter((d) => d !== dayValue)
        : [...prev.daysOfWeek, dayValue].sort((a, b) => a - b);
      return { ...prev, daysOfWeek };
    });
    setFormError(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError(null);

    if (!formData.origin.trim() || !formData.destination.trim()) {
      setFormError('Origin and destination are required.');
      return;
    }
    if (!/^([01]\d|2[0-3]):([0-5]\d)$/.test(formData.departureTime)) {
      setFormError('Please select a valid 24-hour departure time.');
      return;
    }
    if (formData.daysOfWeek.length === 0) {
      setFormError('Select at least one weekday for this recurring schedule.');
      return;
    }

    try {
      setSubmitting(true);
      await commuteService.createRecurring({
        origin: formData.origin.trim(),
        destination: formData.destination.trim(),
        departureTime: formData.departureTime,
        vehicleType: formData.vehicleType,
        totalSeats: Number(formData.totalSeats),
        contributionPerSeat: Number(formData.contributionPerSeat),
        daysOfWeek: formData.daysOfWeek,
        notes: formData.notes.trim() || undefined,
      });
      setShowForm(false);
      setFormData((prev) => ({ ...prev, origin: '', destination: '', notes: '' }));
      await loadSchedules();
    } catch (err) {
      setFormError(getErrorMessage(err, 'Failed to create recurring schedule.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelInstance = async (scheduleId, departureTime) => {
    const dateStr = toDateInput(departureTime);
    try {
      setError(null);
      await commuteService.cancelRecurringInstance(scheduleId, dateStr);
      await loadSchedules();
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to cancel scheduled instance.'));
    }
  };

  const handleConfirmCancelSchedule = async () => {
    if (!cancelTarget) return;
    try {
      setCancelling(true);
      await commuteService.cancelRecurring(cancelTarget.id);
      setCancelTarget(null);
      await loadSchedules();
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to cancel recurring schedule.'));
    } finally {
      setCancelling(false);
    }
  };

  const parseDays = (raw) => {
    try {
      const arr = Array.isArray(raw) ? raw : JSON.parse(raw || '[]');
      return arr.map((d) => (d === 0 ? 7 : Number(d)));
    } catch {
      return [];
    }
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 tracking-tight">
              Recurring Commute Schedules
            </h1>
            <p className="text-sm text-gray-500 mt-1">
              Automate weekly campus or office drives for the next 7 days
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <Link
              to="/commutes"
              className="px-4 py-2.5 rounded-xl bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 text-xs font-semibold transition"
            >
              ← My Commutes
            </Link>
            <button
              type="button"
              onClick={() => setShowForm((prev) => !prev)}
              className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition shadow-sm"
            >
              {showForm ? 'Close Form' : '+ New Recurring Schedule'}
            </button>
          </div>
        </div>

        <FormError message={error} />

        {/* Create Recurring Form */}
        {showForm && (
          <section className="bg-white rounded-3xl border border-indigo-100 shadow-sm p-6 sm:p-8">
            <h2 className="text-lg font-bold text-gray-900 mb-4">Create Weekly Schedule</h2>
            <FormError message={formError} className="mb-4" />

            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <InputField
                  label="Origin"
                  name="origin"
                  value={formData.origin}
                  onChange={(e) => setFormData((p) => ({ ...p, origin: e.target.value }))}
                  placeholder="e.g. Indiranagar Metro"
                  required
                />
                <InputField
                  label="Destination"
                  name="destination"
                  value={formData.destination}
                  onChange={(e) => setFormData((p) => ({ ...p, destination: e.target.value }))}
                  placeholder="e.g. DSCE Campus"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <DateTimePicker
                  label="Departure Time"
                  name="departureTime"
                  type="time"
                  value={formData.departureTime}
                  onChange={(e) => setFormData((p) => ({ ...p, departureTime: e.target.value }))}
                  required
                />
                <InputField
                  label="Total Seats"
                  name="totalSeats"
                  type="number"
                  min={1}
                  max={10}
                  value={formData.totalSeats}
                  onChange={(e) => setFormData((p) => ({ ...p, totalSeats: e.target.value }))}
                  required
                />
                <InputField
                  label="Contribution / Seat (₹)"
                  name="contributionPerSeat"
                  type="number"
                  min={0}
                  step="1"
                  value={formData.contributionPerSeat}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, contributionPerSeat: e.target.value }))
                  }
                  required
                />
              </div>

              <fieldset className="border-0 p-0 m-0">
                <legend className="text-xs font-semibold text-gray-700 uppercase tracking-wider mb-2">
                  Vehicle Type
                </legend>
                <div className="grid grid-cols-2 gap-3 max-w-md">
                  {[VEHICLE_TYPE.CAR, VEHICLE_TYPE.BIKE].map((vType) => {
                    const selected = formData.vehicleType === vType;
                    return (
                      <label
                        key={vType}
                        className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border cursor-pointer text-sm font-semibold transition ${
                          selected
                            ? 'bg-indigo-50 border-indigo-500 text-indigo-700'
                            : 'bg-white border-gray-200 text-gray-700'
                        }`}
                      >
                        <input
                          type="radio"
                          name="vehicleType"
                          value={vType}
                          checked={selected}
                          onChange={(e) =>
                            setFormData((p) => ({ ...p, vehicleType: e.target.value }))
                          }
                          className="accent-indigo-600"
                        />
                        <span>{VEHICLE_LABELS[vType]}</span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>

              <fieldset className="border-0 p-0 m-0">
                <legend className="text-xs font-semibold text-gray-700 uppercase tracking-wider mb-2">
                  Repeat On Days <span aria-hidden="true" className="text-rose-500">*</span>
                </legend>
                <div className="flex flex-wrap gap-2">
                  {WEEKDAYS.map((day) => {
                    const checked = formData.daysOfWeek.includes(day.value);
                    return (
                      <label
                        key={day.value}
                        className={`px-3.5 py-2 rounded-xl border text-xs font-semibold cursor-pointer transition select-none flex items-center gap-1.5 ${
                          checked
                            ? 'bg-indigo-600 border-indigo-600 text-white'
                            : 'bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleDay(day.value)}
                          className="sr-only"
                        />
                        <span>{day.short}</span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>

              <InputField
                label="Notes (Optional)"
                name="notes"
                value={formData.notes}
                onChange={(e) => setFormData((p) => ({ ...p, notes: e.target.value }))}
                placeholder="Pickup points or schedule notes..."
              />

              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="px-4 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-semibold transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition disabled:opacity-60"
                >
                  {submitting ? 'Creating...' : 'Create Schedule'}
                </button>
              </div>
            </form>
          </section>
        )}

        {/* Schedules List */}
        {loading ? (
          <LoadingSpinner label="Loading recurring schedules..." />
        ) : schedules.length > 0 ? (
          <div className="space-y-5">
            {schedules.map((sched) => {
              const days = parseDays(sched.daysOfWeek);
              return (
                <article
                  key={sched.id}
                  className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6 space-y-5"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge
                          status={sched.isActive ? 'APPROVED' : 'CANCELLED'}
                          label={sched.isActive ? 'Active' : 'Inactive'}
                        />
                        <Badge status={sched.vehicleType} />
                        <span className="text-xs font-semibold text-gray-600 bg-gray-100 px-2.5 py-0.5 rounded-full">
                          🕒 {formatClockTime(sched.departureTime)}
                        </span>
                      </div>

                      <h2 className="text-lg font-bold text-gray-900">
                        {sched.origin} → {sched.destination}
                      </h2>

                      <div className="flex flex-wrap gap-1.5">
                        {WEEKDAYS.map((day) => {
                          const activeDay = days.includes(day.value);
                          return (
                            <span
                              key={day.value}
                              className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-lg ${
                                activeDay
                                  ? 'bg-indigo-100 text-indigo-700'
                                  : 'bg-gray-50 text-gray-400'
                              }`}
                            >
                              {day.short}
                            </span>
                          );
                        })}
                      </div>
                    </div>

                    <div className="flex flex-col sm:items-end gap-2">
                      <div className="text-sm font-bold text-indigo-700">
                        {formatCurrency(sched.contributionPerSeat)} / seat · {sched.totalSeats} seats
                      </div>
                      {sched.isActive && (
                        <button
                          type="button"
                          onClick={() => setCancelTarget(sched)}
                          className="px-3.5 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold transition"
                        >
                          Cancel Entire Schedule
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Upcoming generated commute instances */}
                  {sched.commutes && sched.commutes.length > 0 && (
                    <div className="pt-4 border-t border-gray-100">
                      <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3">
                        Upcoming Trips ({sched.commutes.length})
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                        {sched.commutes.map((inst) => (
                          <div
                            key={inst.id}
                            className="p-3.5 rounded-2xl bg-gray-50 border border-gray-100 flex items-center justify-between gap-2"
                          >
                            <div className="min-w-0">
                              <Link
                                to={`/commutes/${inst.id}`}
                                className="text-xs font-semibold text-gray-900 hover:text-indigo-600 block truncate"
                              >
                                {formatDate(inst.departureTime)}
                              </Link>
                              <div className="mt-1 flex items-center gap-1.5">
                                <Badge status={inst.status} showIcon={false} />
                                <span className="text-[11px] text-gray-500">
                                  {inst.availableSeats}/{inst.totalSeats} open
                                </span>
                              </div>
                            </div>
                            {inst.status === COMMUTE_STATUS.SCHEDULED && (
                              <button
                                type="button"
                                onClick={() => handleCancelInstance(sched.id, inst.departureTime)}
                                className="px-2.5 py-1 rounded-lg bg-white border border-rose-200 text-rose-600 hover:bg-rose-50 text-[11px] font-semibold transition shrink-0"
                              >
                                Skip Date
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        ) : (
          <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-12 text-center space-y-3">
            <div className="text-4xl" aria-hidden="true">🔁</div>
            <h2 className="text-lg font-bold text-gray-900">No recurring schedules yet</h2>
            <p className="text-sm text-gray-500 max-w-md mx-auto">
              Create a weekly schedule to automatically publish upcoming commutes on your regular days.
            </p>
            <button
              type="button"
              onClick={() => setShowForm(true)}
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition shadow-sm"
            >
              Create Weekly Schedule
            </button>
          </div>
        )}
      </div>

      <Modal
        isOpen={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        title="Cancel Recurring Schedule?"
        footer={
          <>
            <button
              type="button"
              onClick={() => setCancelTarget(null)}
              autoFocus
              className="px-4 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-semibold transition"
            >
              Keep Schedule
            </button>
            <button
              type="button"
              onClick={handleConfirmCancelSchedule}
              disabled={cancelling}
              className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition disabled:opacity-60"
            >
              {cancelling ? 'Cancelling...' : 'Cancel Schedule'}
            </button>
          </>
        }
      >
        <p>
          This will deactivate the weekly schedule for{' '}
          <span className="font-semibold text-gray-900">
            {cancelTarget?.origin} → {cancelTarget?.destination}
          </span>{' '}
          and cancel all upcoming generated commutes and bookings.
        </p>
      </Modal>
    </AppLayout>
  );
}
