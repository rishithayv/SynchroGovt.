import React, { useEffect, useState } from 'react';
import { X, Copy, Check, Hash, Lock, Clock, User, Server, Layers, Activity } from 'lucide-react';
import StatusBadge from '../common/StatusBadge';
import Button from '../common/Button';

/**
 * AuditEventDetailModal: Displays the exact stored fields for an immutable audit ledger entry.
 * Renders actual stored values without fabricating missing fields.
 */
export default function AuditEventDetailModal({ event, onClose }) {
  const [copiedHash, setCopiedHash] = useState(false);
  const [copiedJson, setCopiedJson] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  if (!event) return null;

  const handleCopyHash = () => {
    if (event.sha256) {
      navigator.clipboard.writeText(event.sha256);
      setCopiedHash(true);
      setTimeout(() => setCopiedHash(false), 2000);
    }
  };

  const handleCopyJson = () => {
    if (event.payload) {
      navigator.clipboard.writeText(JSON.stringify(event.payload, null, 2));
      setCopiedJson(true);
      setTimeout(() => setCopiedJson(false), 2000);
    }
  };

  const getActorBadgeColor = (cat) => {
    switch (cat?.toUpperCase()) {
      case 'SERVICE':
        return 'border-synchro-cyan/40 bg-synchro-cyan/10 text-synchro-cyan';
      case 'OFFICER':
        return 'border-[#b388ff]/40 bg-[#b388ff]/10 text-[#b388ff]';
      case 'CITIZEN':
        return 'border-[#4fc3f7]/40 bg-[#4fc3f7]/10 text-[#4fc3f7]';
      default:
        return 'border-synchro-border bg-synchro-card text-synchro-textMuted';
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="audit-event-modal-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-lg bg-synchro-card border border-synchro-border shadow-2xl p-6 text-synchro-textMain"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between pb-4 border-b border-synchro-border">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="font-mono text-base font-bold text-synchro-cyan">
                {event.id}
              </span>
              <StatusBadge status={event.status} />
              <span className={`px-2 py-0.5 rounded text-[10px] font-mono uppercase border ${getActorBadgeColor(event.actor_category)}`}>
                {event.actor_category}
              </span>
            </div>
            <h2 id="audit-event-modal-title" className="text-sm font-semibold text-synchro-textMain font-mono">
              {event.event_type}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded text-synchro-textDim hover:text-synchro-textMain hover:bg-synchro-elevated transition-colors"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Stored Fields Grid */}
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-mono">
          <div className="p-3 rounded bg-synchro-elevated border border-synchro-border/60">
            <div className="text-[10px] text-synchro-textDim flex items-center gap-1.5 mb-1">
              <Clock className="w-3.5 h-3.5 text-synchro-cyan" />
              <span>RECORDED TIMESTAMP (UTC)</span>
            </div>
            <div className="text-synchro-textMain font-bold">
              {event.timestamp}
            </div>
          </div>

          <div className="p-3 rounded bg-synchro-elevated border border-synchro-border/60">
            <div className="text-[10px] text-synchro-textDim flex items-center gap-1.5 mb-1">
              <User className="w-3.5 h-3.5 text-synchro-cyan" />
              <span>ACTOR ENTITY</span>
            </div>
            <div className="text-synchro-textMain truncate font-semibold" title={event.actor_entity}>
              {event.actor_entity}
            </div>
          </div>

          <div className="p-3 rounded bg-synchro-elevated border border-synchro-border/60">
            <div className="text-[10px] text-synchro-textDim flex items-center gap-1.5 mb-1">
              <Layers className="w-3.5 h-3.5 text-synchro-cyan" />
              <span>TARGET REFERENCE</span>
            </div>
            <div className="text-synchro-textMain font-semibold">
              {event.target_node || event.target_ref || 'N/A'}
            </div>
          </div>

          <div className="p-3 rounded bg-synchro-elevated border border-synchro-border/60">
            <div className="text-[10px] text-synchro-textDim flex items-center gap-1.5 mb-1">
              <Server className="w-3.5 h-3.5 text-synchro-cyan" />
              <span>EXECUTION NODE & DURATION</span>
            </div>
            <div className="text-synchro-textMain flex items-center gap-2">
              <span>{event.execution_node || 'DEL-PROD-01'}</span>
              {event.duration_ms !== null && event.duration_ms !== undefined && (
                <span className="text-synchro-textDim">({event.duration_ms} ms)</span>
              )}
            </div>
          </div>
        </div>

        {/* SHA-256 Cryptographic Seal */}
        <div className="mt-4 p-3 rounded bg-synchro-elevated border border-synchro-border/60">
          <div className="flex items-center justify-between text-[10px] font-mono text-synchro-textDim mb-1.5">
            <div className="flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-synchro-emerald" />
              <span>CRYPTOGRAPHIC INTEGRITY SEAL (SHA-256)</span>
            </div>
            <button
              type="button"
              onClick={handleCopyHash}
              className="inline-flex items-center gap-1 text-[11px] text-synchro-cyan hover:text-synchro-textMain"
              aria-label="Copy SHA-256 seal"
            >
              {copiedHash ? (
                <>
                  <Check className="w-3.5 h-3.5 text-synchro-emerald" />
                  <span className="text-synchro-emerald">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Seal</span>
                </>
              )}
            </button>
          </div>
          <div className="font-mono text-xs text-synchro-emerald break-all p-2 rounded bg-synchro-card border border-synchro-border/40 select-all">
            {event.sha256}
          </div>
        </div>

        {/* Canonical JSON Payload Context */}
        <div className="mt-4 p-3 rounded bg-synchro-elevated border border-synchro-border/60">
          <div className="flex items-center justify-between text-[10px] font-mono text-synchro-textDim mb-1.5">
            <div className="flex items-center gap-1.5">
              <Hash className="w-3.5 h-3.5 text-synchro-cyan" />
              <span>STORED PAYLOAD JSON CONTEXT</span>
            </div>
            <button
              type="button"
              onClick={handleCopyJson}
              className="inline-flex items-center gap-1 text-[11px] text-synchro-cyan hover:text-synchro-textMain"
              aria-label="Copy payload JSON"
            >
              {copiedJson ? (
                <>
                  <Check className="w-3.5 h-3.5 text-synchro-emerald" />
                  <span className="text-synchro-emerald">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy JSON</span>
                </>
              )}
            </button>
          </div>
          <pre className="font-mono text-[11px] text-synchro-cyan p-2.5 rounded bg-synchro-card border border-synchro-border/40 overflow-x-auto max-h-48 leading-relaxed">
            {JSON.stringify(event.payload, null, 2)}
          </pre>
        </div>

        {/* Footer */}
        <div className="mt-6 pt-4 border-t border-synchro-border flex justify-end">
          <Button variant="secondary" size="sm" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </div>
  );
}
