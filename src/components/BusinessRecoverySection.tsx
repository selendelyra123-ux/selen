import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, Loader2, Sparkles } from 'lucide-react';
import { BusinessRecoveryPlan, EdgeAlert, IncidentRecord } from '../types';

interface BusinessRecoverySectionProps {
  companyName: string;
  edgeAlerts: EdgeAlert[];
  incidents: IncidentRecord[];
  recoveryPlans: BusinessRecoveryPlan[];
  onAddPlan: (plan: BusinessRecoveryPlan) => void;
  onToggleChecklist: (incidentId: string, itemId: string) => void;
}

const WORKFLOW_STEPS = [
  { step: '01', title: 'Edge AI Detection', detail: 'Isolation Forest flags unusual OT/IT telemetry' },
  { step: '02', title: 'Security Alert', detail: 'Severity, affected node, and deviation reasons logged' },
  { step: '03', title: 'Business Impact', detail: 'Security Advisor explains downtime & trust exposure' },
  { step: '04', title: 'Containment Steps', detail: 'Incident Response recommends safe authorized actions' },
  { step: '05', title: 'Continuity Plan', detail: 'Business Recovery prepares checklist & turnaround steps' },
  { step: '06', title: 'CEO Strategy', detail: 'Executive guidance preserves customer & capital momentum' },
];

export const BusinessRecoverySection: React.FC<BusinessRecoverySectionProps> = ({
  companyName,
  edgeAlerts,
  incidents,
  recoveryPlans,
  onAddPlan,
  onToggleChecklist,
}) => {
  const [scenario, setScenario] = useState(
    'Recovering customer confidence and recurring revenue after a brief OT/IT security outage.',
  );
  const [linkedAlertId, setLinkedAlertId] = useState(edgeAlerts[0]?.id ?? '');
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scenario.trim()) return;

    setIsGenerating(true);
    setError(null);

    const alertObj = edgeAlerts.find((a) => a.id === linkedAlertId);
    try {
      const response = await fetch('/api/recovery/plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          scenario: scenario.trim(),
          companyName,
          relatedAlert: alertObj
            ? `${alertObj.deviceName} (${alertObj.zone}) — ${alertObj.classification}: ${alertObj.reasons.join('; ')}`
            : '',
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data?.error || 'Could not generate recovery plan.');
        return;
      }

      onAddPlan({
        id: `rp-${Date.now()}`,
        scenario: scenario.trim(),
        diagnosis: String(data.diagnosis || ''),
        immediateActions: Array.isArray(data.immediateActions) ? data.immediateActions : [],
        continuitySteps: Array.isArray(data.continuitySteps) ? data.continuitySteps : [],
        ceoGuidance: String(data.ceoGuidance || ''),
        generatedAt: 'Just now',
        source: 'Live AI',
      });
    } catch {
      setError('Unable to reach recovery planning endpoint.');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <section aria-labelledby="recovery-heading" className="space-y-8">
      <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-6 md:flex-row md:items-end">
        <div>
          <p className="text-xs tracking-[0.14em] text-zinc-400">Business Continuity &amp; Turnaround</p>
          <h1
            id="recovery-heading"
            className="font-display-italic mt-2 font-semibold leading-tight text-white"
            style={{ fontSize: 'clamp(2rem, 3.6vw, 3rem)' }}
          >
            Business recovery linked to cybersecurity
          </h1>
        </div>
        <p className="max-w-md text-xs leading-relaxed text-zinc-400">
          Connects struggling-venture recovery with active OT/IT incident response so entrepreneurs move cleanly from disruption to continuity.
        </p>
      </div>

      {/* 6-Step Integrated Workflow */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
        {WORKFLOW_STEPS.map((item) => (
          <div key={item.step} className="rounded-xl border border-white/12 bg-black/80 p-4">
            <p className="font-mono text-xs text-zinc-500 tabular-nums">{item.step}.</p>
            <p className="mt-1.5 text-xs font-semibold text-white">{item.title}</p>
            <p className="mt-1 text-[11px] leading-relaxed text-zinc-400">{item.detail}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.1fr_1fr]">
        {/* AI Recovery Plan Generator */}
        <form
          onSubmit={handleGenerate}
          className="rounded-xl border border-white/14 bg-black/85 p-6 space-y-4"
        >
          <div className="border-b border-white/10 pb-3">
            <h2 className="font-display-italic text-2xl font-semibold text-white">
              Generate Integrated Recovery Plan
            </h2>
            <p className="text-xs text-zinc-400">
              Coordinates Phoenix (Recovery), Aegis (Incident Response), Veritas (Security Advisor), and Elena Vance (CEO).
            </p>
          </div>

          <div>
            <label htmlFor="rec-alert" className="mb-1 block text-xs text-zinc-400">
              Optional linked Edge AI alert
            </label>
            <select
              id="rec-alert"
              value={linkedAlertId}
              onChange={(e) => setLinkedAlertId(e.target.value)}
              className="w-full rounded-lg border border-white/15 bg-zinc-950 px-3 py-2 text-xs text-white focus:border-white/60 focus:outline-none"
            >
              <option value="">General business setback (no linked alert)</option>
              {edgeAlerts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.deviceName} ({a.zone}) — {a.severity} · {a.classification}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="rec-scenario" className="mb-1 block text-xs text-zinc-400">
              Business or security disruption scenario
            </label>
            <textarea
              id="rec-scenario"
              rows={4}
              value={scenario}
              onChange={(e) => setScenario(e.target.value)}
              placeholder="Describe the business failure, revenue dip, or cyber incident to recover from..."
              className="w-full rounded-lg border border-white/15 bg-zinc-950 p-3 text-xs leading-relaxed text-white placeholder:text-zinc-500 focus:border-white/60 focus:outline-none"
            />
          </div>

          {error && (
            <div role="alert" className="flex items-start gap-2 rounded-lg border border-red-500/35 bg-red-950/25 p-3 text-xs text-red-300">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={isGenerating}
            className="inline-flex items-center gap-2 rounded-lg bg-white px-5 py-2.5 text-xs font-semibold text-black hover:opacity-90 disabled:opacity-60 whitespace-nowrap"
          >
            {isGenerating ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Drafting recovery plan...
              </>
            ) : (
              <>
                <Sparkles className="h-3.5 w-3.5" />
                Generate Continuity Plan
              </>
            )}
          </button>
        </form>

        {/* Active Incident Continuity Checklists */}
        <div className="rounded-xl border border-white/12 bg-black/80 p-6">
          <div className="mb-4 border-b border-white/10 pb-3">
            <h2 className="font-display-italic text-2xl font-semibold text-white">
              Active Incident Checklists
            </h2>
            <p className="text-xs text-zinc-400">Track recovery execution across agents</p>
          </div>
          <div className="space-y-4">
            {incidents.length === 0 ? (
              <p className="py-6 text-center text-xs text-zinc-500">No active incidents requiring recovery checklists.</p>
            ) : (
              incidents.map((inc) => (
                <div key={inc.id} className="rounded-lg border border-white/10 bg-zinc-950/70 p-4">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="text-xs font-semibold text-white">{inc.title}</p>
                    <span className="text-[11px] text-zinc-400">{inc.status}</span>
                  </div>
                  <div className="mt-3 space-y-2">
                    {inc.recoveryChecklist.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onToggleChecklist(inc.id, item.id)}
                        className="flex w-full items-start gap-2.5 text-left text-xs text-zinc-300 hover:text-white"
                      >
                        <CheckCircle2
                          className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                            item.done ? 'text-emerald-400' : 'text-zinc-600'
                          }`}
                        />
                        <span className={item.done ? 'line-through text-zinc-500' : ''}>
                          {item.label}{' '}
                          <span className="text-zinc-500">· {item.owner}</span>
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Saved Continuity Plans */}
      <div className="space-y-4">
        <h2 className="font-display-italic text-2xl font-semibold text-white">
          Recovery Playbooks ({recoveryPlans.length})
        </h2>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {recoveryPlans.map((plan) => (
            <article key={plan.id} className="rounded-xl border border-white/12 bg-black/80 p-5 space-y-4">
              <div className="flex items-baseline justify-between gap-3 border-b border-white/10 pb-3">
                <h3 className="text-sm font-semibold text-white">{plan.scenario}</h3>
                <span className="shrink-0 text-[11px] text-zinc-400">
                  {plan.source} · {plan.generatedAt}
                </span>
              </div>
              <p className="text-xs leading-relaxed text-zinc-300">{plan.diagnosis}</p>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-xs">
                <div>
                  <p className="mb-1.5 font-medium text-zinc-200">Immediate actions</p>
                  <ul className="space-y-1 text-zinc-400 list-disc list-inside">
                    {plan.immediateActions.map((step, i) => (
                      <li key={i}>{step}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="mb-1.5 font-medium text-zinc-200">Continuity steps</p>
                  <ul className="space-y-1 text-zinc-400 list-disc list-inside">
                    {plan.continuitySteps.map((step, i) => (
                      <li key={i}>{step}</li>
                    ))}
                  </ul>
                </div>
              </div>
              <p className="border-t border-white/10 pt-3 text-xs leading-relaxed text-zinc-200">
                CEO Direction: <span className="text-zinc-300">{plan.ceoGuidance}</span>
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
};
