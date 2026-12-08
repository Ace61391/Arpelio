'use client';
import { BTN_PRIMARY, BTN_SECONDARY } from './buttons';

// The one interactive bit on the printable sheets. variant: 'primary' (the page's main action) or 'secondary'.
export default function PrintButton({ label = 'Print / Save as PDF', className = '', variant = 'primary' }) {
  return (
    <button type="button" onClick={() => window.print()}
      className={`${variant === 'secondary' ? BTN_SECONDARY : BTN_PRIMARY} ${className}`}>
      {label}
    </button>
  );
}
