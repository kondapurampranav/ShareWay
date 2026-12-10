// client/src/components/common/LoadingSpinner.jsx
// Accessible loading indicator.

export default function LoadingSpinner({ label = 'Loading...', size = 'md', fullScreen = false }) {
  const sizeClasses = {
    sm: 'h-4 w-4 border-2',
    md: 'h-7 w-7 border-2',
    lg: 'h-10 w-10 border-[3px]',
  };

  const spinner = (
    <div
      role="status"
      aria-live="polite"
      className="inline-flex flex-col items-center justify-center gap-2.5 text-gray-500"
    >
      <span
        aria-hidden="true"
        className={`rounded-full border-indigo-200 border-t-indigo-600 animate-spin ${sizeClasses[size] || sizeClasses.md}`}
      />
      {label && <span className="text-xs font-medium text-gray-500">{label}</span>}
    </div>
  );

  if (fullScreen) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
        {spinner}
      </div>
    );
  }

  return (
    <div className="py-10 flex items-center justify-center">
      {spinner}
    </div>
  );
}
