import React from 'react';
import { Loader2 } from 'lucide-react';

/**
 * Button: Unified command-center button primitive with strict accessible focus,
 * semantic styling, and integrated loading indicators.
 */
export default function Button({
  children,
  type = 'button',
  variant = 'primary',
  size = 'md',
  isLoading = false,
  disabled = false,
  icon: Icon,
  className = '',
  onClick,
  ...props
}) {
  const baseClasses =
    'inline-flex items-center justify-center font-sans font-medium transition-all duration-150 rounded cursor-pointer select-none disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-synchro-cyan focus-visible:ring-offset-2 focus-visible:ring-offset-synchro-bg';

  const sizeClasses = {
    sm: 'px-2.5 py-1 text-xs gap-1.5',
    md: 'px-3.5 py-2 text-sm gap-2',
    lg: 'px-5 py-2.5 text-base gap-2.5',
  };

  const variantClasses = {
    primary:
      'bg-synchro-cyan text-synchro-bg font-semibold hover:bg-[#33f3ff] active:bg-[#00d4e2] border border-transparent shadow-sm',
    secondary:
      'bg-synchro-card text-synchro-textMain hover:text-synchro-cyan hover:bg-synchro-elevated border border-synchro-border hover:border-synchro-cyan/60',
    outline:
      'bg-transparent text-synchro-cyan border border-synchro-cyan/40 hover:bg-synchro-cyan/10 hover:border-synchro-cyan',
    danger:
      'bg-synchro-rose/15 text-synchro-rose hover:bg-synchro-rose/25 border border-synchro-rose/40',
    ghost:
      'bg-transparent text-synchro-textMuted hover:text-synchro-textMain hover:bg-synchro-card/60 border border-transparent',
  };

  return (
    <button
      type={type}
      disabled={disabled || isLoading}
      onClick={onClick}
      className={`${baseClasses} ${sizeClasses[size] || sizeClasses.md} ${
        variantClasses[variant] || variantClasses.primary
      } ${className}`}
      {...props}
    >
      {isLoading ? (
        <Loader2 className="w-4 h-4 animate-spin text-current shrink-0" aria-hidden="true" />
      ) : Icon ? (
        <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
      ) : null}
      <span>{children}</span>
    </button>
  );
}
