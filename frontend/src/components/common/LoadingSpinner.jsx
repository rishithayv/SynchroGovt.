import React from 'react';
import { Loader2 } from 'lucide-react';

export default function LoadingSpinner({ label = 'Querying telemetry node...', size = 'md', className = '' }) {
  const sizeMap = {
    sm: 'w-4 h-4 text-xs',
    md: 'w-6 h-6 text-sm',
    lg: 'w-8 h-8 text-base',
  };

  return (
    <div
      className={`flex flex-col items-center justify-center p-6 text-synchro-cyan/80 gap-3 ${className}`}
      role="status"
      aria-live="polite"
    >
      <Loader2 className={`animate-spin text-synchro-cyan ${sizeMap[size] || sizeMap.md}`} />
      {label && <p className="font-mono text-xs tracking-wider uppercase text-synchro-textMuted">{label}</p>}
    </div>
  );
}
