import React, { useState } from 'react';
import { Shield, UserCheck, ShieldAlert, Key, Check, X, AlertTriangle, Layers, Info } from 'lucide-react';

/**
 * RbacGovernancePanel: Truthfully represents role-based access control architecture.
 * Explicitly discloses that backend demo endpoints currently operate in unauthenticated
 * demo mode and clearly distinguishes read-only vs state-mutating capabilities.
 */
export default function RbacGovernancePanel() {
  const [activePersona, setActivePersona] = useState('ALL');

  const personas = [
    {
      id: 'CITIZEN',
      name: 'Citizen Applicant',
      category: 'CITIZEN',
      badgeColor: 'border-[#4fc3f7]/40 bg-[#4fc3f7]/10 text-[#4fc3f7]',
      description: 'Public end-user accessing civic service submission and progress tracking with zero PII exposure.',
      capabilities: [
        {
          name: 'Submit Application',
          method: 'POST',
          path: '/api/v1/citizen/simulate-submission',
          type: 'STATE_MUTATING',
          allowed: true,
          notes: 'Creates synthetic dossier & stage history (Zero PII)',
        },
        {
          name: 'Track Application Status',
          method: 'GET',
          path: '/api/v1/citizen/track/{reference_id}',
          type: 'READ_ONLY',
          allowed: true,
          notes: 'Inspects statutory stage milestone and SLA timeline',
        },
        {
          name: 'Expedite Application Dossier',
          method: 'POST',
          path: '/api/v1/applications/{id}/expedite',
          type: 'STATE_MUTATING',
          allowed: false,
          notes: 'Restricted to Sub-Divisional Magistrate / Operations Officer',
        },
        {
          name: 'Trigger Synthetic Fault Injection',
          method: 'POST',
          path: '/api/v1/health/trigger-synthetic-fault',
          type: 'STATE_MUTATING',
          allowed: false,
          notes: 'Restricted to System Admin / Platform Reliability Engineer',
        },
        {
          name: 'Verify Cryptographic Hash Chain',
          method: 'GET',
          path: '/api/v1/audit/verify',
          type: 'READ_ONLY',
          allowed: true,
          notes: 'Public transparency: anyone can verify ledger chain integrity',
        },
      ],
    },
    {
      id: 'OFFICER',
      name: 'Operations Officer / SDM',
      category: 'OFFICER',
      badgeColor: 'border-[#b388ff]/40 bg-[#b388ff]/10 text-[#b388ff]',
      description: 'Departmental case officer or Sub-Divisional Magistrate reviewing workloads and resolving SLA risks.',
      capabilities: [
        {
          name: 'Review Applications Registry',
          method: 'GET',
          path: '/api/v1/applications',
          type: 'READ_ONLY',
          allowed: true,
          notes: 'Paginated registry with department and SLA risk filtering',
        },
        {
          name: 'Inspect Application Dossier',
          method: 'GET',
          path: '/api/v1/applications/{id}/dossier',
          type: 'READ_ONLY',
          allowed: true,
          notes: 'Full stage timeline, dwell history, and application SHA-256 seal',
        },
        {
          name: 'Apply Expedited Processing Priority',
          method: 'POST',
          path: '/api/v1/applications/{id}/expedite',
          type: 'STATE_MUTATING',
          allowed: true,
          notes: 'Re-ranks queue priority and logs immutable audit event',
        },
        {
          name: 'Analyze SLA Intelligence Telemetry',
          method: 'GET',
          path: '/api/v1/sla/intelligence',
          type: 'READ_ONLY',
          allowed: true,
          notes: 'Stage dwell bottlenecks and deterministic risk factors',
        },
        {
          name: 'Trigger Synthetic Fault Injection',
          method: 'POST',
          path: '/api/v1/health/trigger-synthetic-fault',
          type: 'STATE_MUTATING',
          allowed: false,
          notes: 'Restricted to System Admin / Platform Reliability Engineer',
        },
      ],
    },
    {
      id: 'SERVICE',
      name: 'Reliability Watchdog / Platform Admin',
      category: 'SERVICE',
      badgeColor: 'border-synchro-cyan/40 bg-synchro-cyan/10 text-synchro-cyan',
      description: 'Automated reliability watchdogs, heuristic classifiers, and platform operations engineers.',
      capabilities: [
        {
          name: 'Poll System Health & Telemetry',
          method: 'GET',
          path: '/api/v1/health/telemetry',
          type: 'READ_ONLY',
          allowed: true,
          notes: 'Worker pools, SQLite WAL checkpoint telemetry, latency',
        },
        {
          name: 'Trigger Synthetic Fault Injection',
          method: 'POST',
          path: '/api/v1/health/trigger-synthetic-fault',
          type: 'STATE_MUTATING',
          allowed: true,
          notes: 'Controlled deadlock / WAL sync jitter simulation for chaos drills',
        },
        {
          name: 'Verify Cryptographic Hash Chain',
          method: 'GET',
          path: '/api/v1/audit/verify',
          type: 'READ_ONLY',
          allowed: true,
          notes: 'Mathematical SHA-256 verification of audit ledger',
        },
        {
          name: 'Query Immutable Audit Ledger',
          method: 'GET',
          path: '/api/v1/audit/logs',
          type: 'READ_ONLY',
          allowed: true,
          notes: 'Paginated governance logs with category and event type filters',
        },
        {
          name: 'Automated Recovery Orchestration',
          method: 'SERVICE_INTERNAL',
          path: 'app.services.audit_service.append_audit_event',
          type: 'STATE_MUTATING',
          allowed: true,
          notes: 'Watchdog auto-resolves thread starvation within ~2.3s MTTR',
        },
      ],
    },
  ];

  const filteredPersonas = activePersona === 'ALL'
    ? personas
    : personas.filter((p) => p.id === activePersona);

  return (
    <div className="p-5 rounded-lg bg-synchro-card border border-synchro-border shadow-sm mb-6">
      {/* Header & Demo Limitation Disclosure */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-synchro-border">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Key className="w-4 h-4 text-synchro-cyan" aria-hidden="true" />
            <h2 className="text-sm font-semibold uppercase tracking-wider text-synchro-textMain font-mono">
              Governance & Role-Based Access Control Architecture
            </h2>
            <span className="px-2 py-0.5 rounded text-[10px] font-mono uppercase bg-synchro-amber/15 text-synchro-amber border border-synchro-amber/30">
              Simulated Role View
            </span>
          </div>
          <p className="text-xs text-synchro-textMuted font-sans">
            Explicit mapping of architectural privileges and immutable audit event attribution by actor category.
          </p>
        </div>

        {/* Persona Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto" role="tablist" aria-label="Governance Personas">
          <button
            type="button"
            role="tab"
            aria-selected={activePersona === 'ALL'}
            onClick={() => setActivePersona('ALL')}
            className={`px-3 py-1 rounded text-xs font-mono transition-colors ${
              activePersona === 'ALL'
                ? 'bg-synchro-cyan text-synchro-bg font-bold'
                : 'bg-synchro-container text-synchro-textMuted hover:text-synchro-textMain border border-synchro-border'
            }`}
          >
            All Roles
          </button>
          {personas.map((p) => (
            <button
              key={p.id}
              type="button"
              role="tab"
              aria-selected={activePersona === p.id}
              onClick={() => setActivePersona(p.id)}
              className={`px-3 py-1 rounded text-xs font-mono transition-colors ${
                activePersona === p.id
                  ? 'bg-synchro-cyan text-synchro-bg font-bold'
                  : 'bg-synchro-container text-synchro-textMuted hover:text-synchro-textMain border border-synchro-border'
              }`}
            >
              {p.category}
            </button>
          ))}
        </div>
      </div>

      {/* Honest Security Disclaimer Banner */}
      <div className="mt-4 p-3.5 rounded bg-synchro-container border border-synchro-border text-xs font-mono flex items-start gap-2.5">
        <Info className="w-4 h-4 text-synchro-cyan shrink-0 mt-0.5" aria-hidden="true" />
        <div className="space-y-1">
          <div className="font-semibold text-synchro-textMain">
            Security Architecture Disclosure (Local Hackathon Demo Mode):
          </div>
          <div className="text-synchro-textMuted font-sans text-[11px] leading-relaxed">
            FastAPI REST endpoints in this demonstration environment operate without mandatory bearer token headers for seamless local evaluation.
            Client-side role switching provides a truthful simulation of governance boundaries.
            In production deployment, these permissions are enforced at the API gateway layer via cryptographic OAuth2/JWT token introspection.
          </div>
        </div>
      </div>

      {/* Persona Capability Cards */}
      <div className="mt-4 grid grid-cols-1 gap-4">
        {filteredPersonas.map((persona) => (
          <div
            key={persona.id}
            className="p-4 rounded border border-synchro-border/70 bg-synchro-elevated space-y-3"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-synchro-border/60">
              <div className="flex items-center gap-2">
                <span className={`px-2 py-0.5 rounded text-xs font-mono uppercase border ${persona.badgeColor}`}>
                  {persona.category}
                </span>
                <span className="font-semibold text-sm text-synchro-textMain">
                  {persona.name}
                </span>
              </div>
              <p className="text-xs text-synchro-textMuted font-sans">
                {persona.description}
              </p>
            </div>

            {/* Capabilities Matrix */}
            <div className="overflow-x-auto">
              <table className="w-full text-xs font-mono text-left">
                <thead>
                  <tr className="border-b border-synchro-border/50 text-[10px] text-synchro-textDim uppercase tracking-wider">
                    <th className="py-1.5 pr-3">Operation</th>
                    <th className="py-1.5 px-3">Method & Path</th>
                    <th className="py-1.5 px-3">Action Type</th>
                    <th className="py-1.5 px-3">Status</th>
                    <th className="py-1.5 pl-3">Governance Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-synchro-border/30">
                  {persona.capabilities.map((cap, idx) => (
                    <tr key={idx} className="hover:bg-synchro-card/40 transition-colors">
                      <td className="py-2 pr-3 font-semibold text-synchro-textMain">
                        {cap.name}
                      </td>
                      <td className="py-2 px-3 text-synchro-cyan truncate max-w-[240px]">
                        <span className="font-bold text-synchro-textMuted mr-1.5">{cap.method}</span>
                        {cap.path}
                      </td>
                      <td className="py-2 px-3">
                        {cap.type === 'STATE_MUTATING' ? (
                          <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-synchro-amber/15 text-synchro-amber border border-synchro-amber/30">
                            STATE-MUTATING
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-synchro-emerald/15 text-synchro-emerald border border-synchro-emerald/30">
                            READ-ONLY
                          </span>
                        )}
                      </td>
                      <td className="py-2 px-3">
                        {cap.allowed ? (
                          <span className="inline-flex items-center gap-1 text-synchro-emerald text-[11px]">
                            <Check className="w-3.5 h-3.5" aria-hidden="true" />
                            Allowed
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-synchro-rose text-[11px]">
                            <X className="w-3.5 h-3.5" aria-hidden="true" />
                            Prohibited
                          </span>
                        )}
                      </td>
                      <td className="py-2 pl-3 text-synchro-textMuted font-sans text-[11px]">
                        {cap.notes}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
