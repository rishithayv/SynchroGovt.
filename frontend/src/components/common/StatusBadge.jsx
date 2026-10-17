import React from 'react';

/**
 * StatusBadge: Calibrated accessible status pill for SLAs, stages, and health states.
 * Conforms to WCAG AAA contrast over dark background (#051424).
 */
export default function StatusBadge({ status, label, className = '' }) {
  const norm = (status || '').toLowerCase().replace(/[\s-]/g, '_');

  let bg = 'bg-synchro-card text-synchro-textMuted border-synchro-border';
  let dotColor = 'bg-synchro-textDim';

  if (norm.includes('breached') || norm.includes('critical') || norm.includes('failed') || norm.includes('error')) {
    bg = 'bg-synchro-rose/15 text-synchro-rose border-synchro-rose/30';
    dotColor = 'bg-synchro-rose';
  } else if (norm.includes('at_risk') || norm.includes('warning') || norm.includes('elevated') || norm.includes('lag')) {
    bg = 'bg-synchro-amber/15 text-synchro-amber border-synchro-amber/30';
    dotColor = 'bg-synchro-amber';
  } else if (norm.includes('nominal') || norm.includes('healthy') || norm.includes('completed') || norm.includes('success')) {
    bg = 'bg-synchro-emerald/15 text-synchro-emerald border-synchro-emerald/30';
    dotColor = 'bg-synchro-emerald';
  } else if (norm.includes('progress') || norm.includes('current') || norm.includes('submitted')) {
    bg = 'bg-synchro-cyan/15 text-synchro-cyan border-synchro-cyan/30';
    dotColor = 'bg-synchro-cyan';
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-mono font-medium border tracking-wide uppercase ${bg} ${className}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${dotColor}`} aria-hidden="true" />
      {label || status}
    </span>
  );
}
