'use client';

// The one interactive bit on the printable sheets.
export default function PrintButton({ label = 'Print / Save as PDF', className = '' }) {
  return (
    <button type="button" onClick={() => window.print()}
      className={`bg-accent hover:bg-accent-hover text-white text-sm font-bold px-5 py-2.5 rounded-lg transition-colors ${className}`}>
      {label}
    </button>
  );
}
