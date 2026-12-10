// client/src/components/forms/InputField.jsx
// Accessible labeled input or textarea control.

import { useId } from 'react';

export default function InputField({
  label,
  name,
  type = 'text',
  value,
  onChange,
  onBlur,
  placeholder,
  required = false,
  disabled = false,
  error,
  hint,
  multiline = false,
  rows = 3,
  min,
  max,
  step,
  autoComplete,
  inputMode,
  className = '',
}) {
  const generatedId = useId();
  const inputId = `${name || 'field'}-${generatedId}`;
  const hintId = hint ? `${inputId}-hint` : undefined;
  const errorId = error ? `${inputId}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined;

  const baseInputClasses = `w-full px-4 py-2.5 min-h-[44px] rounded-xl border bg-white text-gray-900 placeholder-gray-400 text-base sm:text-sm transition focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:bg-gray-50 disabled:text-gray-500 disabled:cursor-not-allowed ${
    error ? 'border-rose-400 focus:ring-rose-500' : 'border-gray-200'
  }`;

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

      {multiline ? (
        <textarea
          id={inputId}
          name={name}
          value={value}
          onChange={onChange}
          onBlur={onBlur}
          placeholder={placeholder}
          required={required}
          disabled={disabled}
          rows={rows}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={describedBy}
          className={baseInputClasses}
        />
      ) : (
        <input
          id={inputId}
          name={name}
          type={type}
          value={value}
          onChange={onChange}
          onBlur={onBlur}
          placeholder={placeholder}
          required={required}
          disabled={disabled}
          min={min}
          max={max}
          step={step}
          autoComplete={autoComplete}
          inputMode={inputMode}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={describedBy}
          className={baseInputClasses}
        />
      )}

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
