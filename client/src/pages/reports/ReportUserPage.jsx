// client/src/pages/reports/ReportUserPage.jsx
// Submit a safety or conduct report against a user and view past submitted reports.

import { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import AppLayout from '../../components/common/AppLayout';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import Badge from '../../components/common/Badge';
import InputField from '../../components/forms/InputField';
import SelectField from '../../components/forms/SelectField';
import FormError from '../../components/forms/FormError';
import * as authService from '../../services/authService';
import * as reportService from '../../services/reportService';
import { formatDateTime, getErrorMessage } from '../../utils/formatters';

const REASON_PRESETS = [
  { value: 'Unsafe driving or vehicle condition', label: 'Unsafe driving or vehicle condition' },
  { value: 'No-show or sudden cancellation', label: 'No-show or sudden cancellation' },
  { value: 'Inappropriate or disrespectful behavior', label: 'Inappropriate or disrespectful behavior' },
  { value: 'Cost dispute or overcharging', label: 'Cost dispute or overcharging' },
  { value: 'Impersonation or policy violation', label: 'Impersonation or policy violation' },
  { value: 'Other', label: 'Other (specify below)' },
];

export default function ReportUserPage() {
  const { userId } = useParams();

  const [reportedUser, setReportedUser] = useState(null);
  const [myReports, setMyReports] = useState([]);
  const [selectedPreset, setSelectedPreset] = useState(REASON_PRESETS[0].value);
  const [customReason, setCustomReason] = useState('');
  const [description, setDescription] = useState('');

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [userRes, reportsRes] = await Promise.all([
        authService.getUserById(userId).catch(() => null),
        reportService.getMyReports().catch(() => null),
      ]);
      setReportedUser(userRes?.data?.data || null);
      setMyReports(reportsRes?.data?.data || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load report page.'));
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    const finalReason =
      selectedPreset === 'Other' ? customReason.trim() : selectedPreset.trim();

    if (!finalReason) {
      setError('Please provide a reason for your report.');
      return;
    }

    try {
      setSubmitting(true);
      await reportService.submit({
        reportedId: userId,
        reason: finalReason,
        description: description.trim() || undefined,
      });
      setDescription('');
      setCustomReason('');
      setSuccessMsg('Your safety report has been submitted for administrator review.');
      await loadData();
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to submit safety report.'));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <AppLayout maxWidth="max-w-3xl">
        <LoadingSpinner label="Loading..." />
      </AppLayout>
    );
  }

  return (
    <AppLayout maxWidth="max-w-3xl">
      <div className="space-y-6">
        <Link
          to="/bookings"
          className="inline-block text-xs font-semibold text-gray-600 hover:text-indigo-600 transition"
        >
          ← Back to Bookings
        </Link>

        {/* Submit Report Card */}
        <section className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6 sm:p-8 space-y-5">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 tracking-tight">
              Submit Safety Report
            </h1>
            <p className="text-sm text-gray-500 mt-1">
              Reports are confidentially reviewed by your community administrators.
            </p>
          </div>

          {reportedUser && (
            <div className="p-4 rounded-2xl bg-rose-50/60 border border-rose-100 flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-700 font-bold flex items-center justify-center">
                {reportedUser.name?.charAt(0)?.toUpperCase() || 'U'}
              </div>
              <div>
                <div className="text-sm font-bold text-gray-900">{reportedUser.name}</div>
                <div className="text-xs text-gray-500">User being reported</div>
              </div>
            </div>
          )}

          <FormError message={error} />

          {successMsg && (
            <div
              role="status"
              aria-live="polite"
              className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-medium"
            >
              ✓ {successMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <SelectField
              label="Reason"
              name="reasonPreset"
              value={selectedPreset}
              onChange={(e) => setSelectedPreset(e.target.value)}
              options={REASON_PRESETS}
              required
            />

            {selectedPreset === 'Other' && (
              <InputField
                label="Specify Reason"
                name="customReason"
                value={customReason}
                onChange={(e) => setCustomReason(e.target.value)}
                placeholder="Brief summary of the issue"
                required
              />
            )}

            <InputField
              label="Details (Optional)"
              name="description"
              multiline
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Include relevant dates, trip context, or any helpful details..."
            />

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold shadow-sm transition disabled:opacity-60"
              >
                {submitting ? 'Submitting...' : 'Submit Report'}
              </button>
            </div>
          </form>
        </section>

        {/* My Past Reports */}
        <section className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-gray-100">
            <h2 className="text-base font-bold text-gray-900">
              Your Submitted Reports ({myReports.length})
            </h2>
          </div>

          {myReports.length > 0 ? (
            <div className="divide-y divide-gray-100">
              {myReports.map((r) => (
                <div key={r.id} className="p-5 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Badge status={r.status} />
                      <span className="text-sm font-bold text-gray-900">{r.reason}</span>
                    </div>
                    <span className="text-xs text-gray-400">{formatDateTime(r.createdAt)}</span>
                  </div>
                  <p className="text-xs text-gray-500">
                    Reported user: <span className="font-semibold text-gray-700">{r.reported?.name || r.reportedId}</span>
                  </p>
                  {r.description && <p className="text-xs text-gray-600">{r.description}</p>}
                  {r.adminNotes && (
                    <div className="p-3 rounded-xl bg-gray-50 border border-gray-100 text-xs text-gray-700">
                      <span className="font-semibold text-gray-900">Admin Note: </span>
                      {r.adminNotes}
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="p-8 text-center text-sm text-gray-400">
              You have not submitted any safety reports.
            </div>
          )}
        </section>
      </div>
    </AppLayout>
  );
}
