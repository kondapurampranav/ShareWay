// client/src/components/forms/FormError.jsx
// Accessible error banner for forms and async actions.

export default function FormError({ message, className = '' }) {
  if (!message) return null;

  return (
    <div
      role="alert"
      aria-live="polite"
      className={`p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm flex items-start gap-2.5 ${className}`}
    >
      <span aria-hidden="true" className="font-bold shrink-0">
        ⚠️
      </span>
      <span className="flex-1">{message}</span>
    </div>
  );
}
