// client/src/components/forms/DateTimePicker.jsx
// Accessible date, time, or datetime-local picker control.

import { useId } from 'react';

export default function DateTimePicker({
  label,
  name,
  type = 'datetime-local',
  value,
  onChange,
  min,
  max,
  required = false,
  disabled = false,
  error,
  hint,
  className = '',
}) {
  const generatedId = useId();
  const inputId = `${name || 'datetime'}-${generatedId}`;
  const hintId = hint ? `${inputId}-hint` : undefined;
  const errorId = error ? `${inputId}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined;

  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      {label && (
        <label
          htmlFor={inputId}
          className="text-xs font-semibold text-gray-700 uppercase tracking-wider"
        >
          {label}
          {required && (
            <span aria-hidden="true" className="text-rose-500 ml-1">
              *
            </span>
          )}
        </label>
      )}

      <input
        id={inputId}
        name={name}
        type={type}
        value={value}
        onChange={onChange}
        min={min}
        max={max}
        required={required}
        disabled={disabled}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={describedBy}
        className={`w-full px-4 py-2.5 min-h-[44px] rounded-xl border bg-white text-gray-900 text-base sm:text-sm transition focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:bg-gray-50 disabled:text-gray-500 ${
          error ? 'border-rose-400 focus:ring-rose-500' : 'border-gray-200'
        }`}
      />

      {hint && (
        <span id={hintId} className="text-xs text-gray-500">
          {hint}
        </span>
      )}
      {error && (
        <span id={errorId} role="alert" className="text-xs font-medium text-rose-600">
          {error}
        </span>
      )}
    </div>
  );
}
