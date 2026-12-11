// client/src/components/common/StarRating.jsx
// Supports both read-only display and accessible interactive 1-5 star rating selection.

import { useId } from 'react';

export default function StarRating({
  value = 0,
  onChange,
  readOnly = false,
  size = 'md',
  showValue = false,
  count,
  label = 'Rating',
}) {
  const groupId = useId();
  const numericValue = Number(value) || 0;

  const sizeClass = {
    sm: 'text-sm',
    md: 'text-lg',
    lg: 'text-2xl',
  }[size] || 'text-lg';

  if (readOnly) {
    const rounded = Math.round(numericValue);
    return (
      <div
        className="inline-flex items-center gap-1.5"
        aria-label={
          numericValue > 0
            ? `Rated ${numericValue.toFixed(1)} out of 5 stars${count !== undefined ? ` from ${count} reviews` : ''}`
            : 'No ratings yet'
        }
      >
        <div className={`inline-flex items-center gap-0.5 ${sizeClass}`} aria-hidden="true">
          {[1, 2, 3, 4, 5].map((star) => (
            <span key={star} className={star <= rounded ? 'text-amber-400' : 'text-gray-200'}>
              ★
            </span>
          ))}
        </div>
        {showValue && (
          <span className="text-xs font-semibold text-gray-700">
            {numericValue > 0 ? numericValue.toFixed(1) : 'New'}
            {count !== undefined && <span className="text-gray-400 font-normal ml-1">({count})</span>}
          </span>
        )}
      </div>
    );
  }

  return (
    <fieldset className="border-0 p-0 m-0">
      <legend className="text-xs font-semibold text-gray-700 uppercase tracking-wider mb-2">
        {label}
      </legend>
      <div className="inline-flex items-center gap-1.5">
        {[1, 2, 3, 4, 5].map((star) => {
          const inputId = `${groupId}-star-${star}`;
          const active = star <= numericValue;
          return (
            <label
              key={star}
              htmlFor={inputId}
              className={`cursor-pointer select-none inline-flex items-center justify-center w-11 h-11 rounded-xl border transition ${
                active
                  ? 'bg-amber-50 border-amber-300 text-amber-500'
                  : 'bg-white border-gray-200 text-gray-300 hover:border-amber-200 hover:text-amber-300'
              }`}
            >
              <input
                id={inputId}
                type="radio"
                name={groupId}
                value={star}
                checked={numericValue === star}
                onChange={() => onChange && onChange(star)}
                className="sr-only"
              />
              <span className="text-xl leading-none" aria-hidden="true">★</span>
              <span className="sr-only">{star} {star === 1 ? 'star' : 'stars'}</span>
            </label>
          );
        })}
        {numericValue > 0 && (
          <span className="ml-2 text-xs font-semibold text-gray-600">
            {numericValue} / 5
          </span>
        )}
      </div>
    </fieldset>
  );
}
