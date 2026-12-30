import React, { useState } from 'react';
import { CheckCircle2, Download, Plus, RotateCcw } from 'lucide-react';
import {
  EdgeAlert,
  IncidentRecord,
  NetworkDevice,
  QuarantineItem,
  RiskQuestion,
  StartupMilestone,
  UserRole,
  WorkspaceState,
} from '../types';

/* ---------------- Startup Milestones Strip (for Startup Intelligence) ---------------- */

interface StartupMilestonesProps {
  milestones: StartupMilestone[];
  onToggleMilestone: (id: string) => void;
  onAddMilestone: (phase: StartupMilestone['phase'], title: string) => void;
}

export const StartupMilestonesPanel: React.FC<StartupMilestonesProps> = ({
  milestones,
  onToggleMilestone,
  onAddMilestone,
}) => {
  const [title, setTitle] = useState('');
  const [phase, setPhase] = useState<StartupMilestone['phase']>('Build');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onAddMilestone(phase, title.trim());
    setTitle('');
  };

  const completed = milestones.filter((m) => m.done).length;

  return (
    <div className="mb-10 rounded-xl border border-white/14 bg-black/85 p-5">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2 border-b border-white/10 pb-3">
        <div>
          <h2 className="font-display-italic text-2xl font-semibold text-white">Startup Planning Roadmap</h2>
          <p className="text-xs text-zinc-400 tabular-nums">
            {completed} of {milestones.length} milestones complete
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
        {milestones.map((ms) => (
          <button
            key={ms.id}
            type="button"
            onClick={() => onToggleMilestone(ms.id)}
            className="flex items-start gap-3 rounded-lg border border-white/10 bg-zinc-950/70 p-3 text-left text-xs transition-colors hover:border-white/30"
          >
            <CheckCircle2 className={`mt-0.5 h-4 w-4 shrink-0 ${ms.done ? 'text-emerald-400' : 'text-zinc-600'}`} />
            <div>
              <p className={ms.done ? 'line-through text-zinc-500' : 'text-zinc-100'}>{ms.title}</p>
              <p className="mt-0.5 text-[11px] text-zinc-500">
                {ms.phase} · {ms.owner}
              </p>
            </div>
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-2 sm:flex-row">
        <select
          value={phase}
          onChange={(e) => setPhase(e.target.value as StartupMilestone['phase'])}
          className="rounded-lg border border-white/15 bg-zinc-950 px-3 py-2 text-xs text-zinc-200 focus:border-white/50 focus:outline-none sm:w-36"
        >
          <option value="Validation">Validation</option>
          <option value="Build">Build</option>
          <option value="Launch">Launch</option>
          <option value="Scale">Scale</option>
        </select>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Add startup planning milestone..."
          className="flex-1 rounded-lg border border-white/15 bg-zinc-950 px-3 py-2 text-xs text-white placeholder:text-zinc-500 focus:border-white/50 focus:outline-none"
        />
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-white px-4 py-2 text-xs font-semibold text-black hover:opacity-90 whitespace-nowrap"
        >
          <Plus className="h-3.5 w-3.5" />
          Add
        </button>
      </form>
    </div>
  );
};

/* ---------------- Unified Business & Security Report Export ---------------- */

interface SecurityReportBannerProps {
  companyName: string;
  devices: NetworkDevice[];
  edgeAlerts: EdgeAlert[];
  incidents: IncidentRecord[];
  quarantine: QuarantineItem[];
  riskQuestions: RiskQuestion[];
  simulationMode: boolean;
}

export const SecurityReportPanel: React.FC<SecurityReportBannerProps> = ({
  companyName,
  devices,
  edgeAlerts,
  incidents,
  quarantine,
  riskQuestions,
  simulationMode,
}) => {
  const totalWeight = riskQuestions.reduce((s, q) => s + q.weight, 0);
  const scoredWeight = riskQuestions.reduce(
    (s, q) => s + (q.answer === 'yes' ? q.weight : q.answer === 'partial' ? q.weight * 0.5 : 0),
    0,
  );
  const readiness = Math.round((scoredWeight / Math.max(1, totalWeight)) * 100);
  const openAlerts = edgeAlerts.filter((a) => a.status === 'Open').length;

  const handleDownloadJson = () => {
    const report = {
      platform: 'AI Business Intelligence & Secure Edge AI Ecosystem (Cadence)',
      companyName,
      generatedAt: new Date().toISOString(),
      monitoringMode: simulationMode ? 'Simulated OT/IT Telemetry' : 'Live Mode',
      disclaimer:
        'Includes demonstration/simulated industrial telemetry where physical hardware is unavailable. Does not constitute formal industrial security certification.',
      summary: {
        registeredDevices: devices.length,
        isolatedDevices: devices.filter((d) => d.status === 'Isolated').length,
        openEdgeAlerts: openAlerts,
        activeIncidents: incidents.filter((i) => i.status !== 'Resolved').length,
        quarantinedPayloads: quarantine.filter((q) => q.status === 'Quarantined').length,
        questionnaireReadinessPct: readiness,
      },
      devices,
      edgeAlerts,
      incidents,
      quarantine,
    };
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${companyName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-security-business-report.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mb-10 rounded-xl border border-white/14 bg-black/85 p-6">
      <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-4 md:flex-row md:items-center">
        <div>
          <h2 className="font-display-italic text-2xl font-semibold text-white">
            Unified Business &amp; Security Report
          </h2>
          <p className="mt-0.5 text-xs text-zinc-400">
            Export live network activity, detected anomalies, device inventory, alerts, and questionnaire assessment as structured JSON.
          </p>
        </div>
        <button
          type="button"
          onClick={handleDownloadJson}
          className="inline-flex items-center gap-1.5 rounded-lg bg-white px-4 py-2 text-xs font-semibold text-black hover:opacity-90 whitespace-nowrap"
        >
          <Download className="h-3.5 w-3.5" />
          Download Report
        </button>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-4 text-xs">
        <div>
          <p className="text-zinc-400">Devices covered</p>
          <p className="font-mono mt-1 text-lg text-white tabular-nums">{devices.length}</p>
        </div>
        <div>
          <p className="text-zinc-400">Edge alerts open</p>
          <p className="font-mono mt-1 text-lg text-white tabular-nums">{openAlerts}</p>
        </div>
        <div>
          <p className="text-zinc-400">Quarantined records</p>
          <p className="font-mono mt-1 text-lg text-white tabular-nums">
            {quarantine.filter((q) => q.status === 'Quarantined').length}
          </p>
        </div>
        <div>
          <p className="text-zinc-400">Risk questionnaire</p>
          <p className="font-mono mt-1 text-lg text-white tabular-nums">{readiness}%</p>
        </div>
      </div>
    </div>
  );
};

/* ---------------- Settings, Role Permissions & Architecture Documentation ---------------- */

interface SettingsSectionProps {
  state: WorkspaceState;
  onUpdateProfile: (companyName: string, businessSummary: string) => void;
  onChangeRole: (role: UserRole) => void;
  onToggleSimulation: () => void;
  onResetDemo: () => void;
}

export const SettingsSection: React.FC<SettingsSectionProps> = ({
  state,
  onUpdateProfile,
  onChangeRole,
  onToggleSimulation,
  onResetDemo,
}) => {
  const [name, setName] = useState(state.companyName);
  const [summary, setSummary] = useState(state.businessSummary);
  const [saved, setSaved] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateProfile(name.trim() || state.companyName, summary.trim() || state.businessSummary);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <section aria-labelledby="settings-heading" className="space-y-8">
      <div className="border-b border-white/10 pb-6">
        <p className="text-xs tracking-[0.14em] text-zinc-400">Workspace Governance</p>
        <h1
          id="settings-heading"
          className="font-display-italic mt-2 font-semibold leading-tight text-white"
          style={{ fontSize: 'clamp(2rem, 3.6vw, 3rem)' }}
        >
          Settings, roles &amp; Edge AI bridge
        </h1>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Business Profile */}
        <form onSubmit={handleSave} className="rounded-xl border border-white/14 bg-black/85 p-6 space-y-4">
          <h2 className="font-display-italic text-2xl font-semibold text-white">Business Profile</h2>
          <div>
            <label htmlFor="cfg-name" className="mb-1 block text-xs text-zinc-400">
              Company / venture name
            </label>
            <input
              id="cfg-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg border border-white/15 bg-zinc-950 px-3 py-2 text-sm text-white focus:border-white/60 focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="cfg-summary" className="mb-1 block text-xs text-zinc-400">
              Shared business context (read by AI Agents)
            </label>
            <textarea
              id="cfg-summary"
              rows={3}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              className="w-full rounded-lg border border-white/15 bg-zinc-950 p-3 text-xs leading-relaxed text-white focus:border-white/60 focus:outline-none"
            />
          </div>
          <div className="flex items-center gap-3">
            <button
              type="submit"
              className="rounded-lg bg-white px-4 py-2 text-xs font-semibold text-black hover:opacity-90"
            >
              Save Profile
            </button>
            {saved && <span className="text-xs text-emerald-400">Saved</span>}
          </div>
        </form>

        {/* Role-Based Access Demonstration & Mode */}
        <div className="rounded-xl border border-white/14 bg-black/85 p-6 space-y-5">
          <div>
            <h2 className="font-display-italic text-2xl font-semibold text-white">Access Role (RBAC Preview)</h2>
            <p className="mt-1 text-xs text-zinc-400">
              Demonstrates permission gating on Device Isolation, Alert Resolution, and shared Agent context.
            </p>
            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
              {(['Owner / Admin', 'Security Operator', 'Analyst / Viewer'] as UserRole[]).map((role) => (
                <button
                  key={role}
                  type="button"
                  onClick={() => onChangeRole(role)}
                  className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                    state.userRole === role
                      ? 'border-white bg-white text-black'
                      : 'border-white/15 bg-zinc-950 text-zinc-300 hover:border-white/40'
                  }`}
                >
                  {role}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-white/10 pt-4">
            <div>
              <p className="text-sm font-medium text-white">Simulated OT/IT monitoring mode</p>
              <p className="text-xs text-zinc-400">Clearly labels synthetic telemetry when hardware is detached.</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={state.simulationMode}
              onClick={onToggleSimulation}
              className={`relative h-6 w-11 shrink-0 rounded-full border transition-colors ${
                state.simulationMode ? 'border-white bg-white' : 'border-white/25 bg-zinc-900'
              }`}
            >
              <span
                className={`block h-4 w-4 rounded-full transition-transform ${
                  state.simulationMode ? 'translate-x-5 bg-black' : 'translate-x-1 bg-zinc-400'
                }`}
              />
            </button>
          </div>

          <div className="flex items-center justify-between border-t border-white/10 pt-4">
            <div>
              <p className="text-sm font-medium text-zinc-200">Reset demo workspace</p>
              <p className="text-xs text-zinc-500">Restores starter data in local browser storage.</p>
            </div>
            <button
              type="button"
              onClick={onResetDemo}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 px-3 py-1.5 text-xs text-zinc-300 hover:border-white hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          </div>
        </div>
      </div>

      {/* Honest Disclaimer & Edge AI Deployment Notes */}
      <div className="rounded-xl border border-white/12 bg-black/80 p-6 text-xs leading-relaxed text-zinc-400 space-y-2">
        <p className="font-medium text-zinc-200">Security Scope &amp; Local Edge AI Gateway</p>
        <p>
          This platform includes a containerized Python FastAPI + Scikit-learn Isolation Forest engine in <code className="font-mono text-zinc-300">/edge-ai</code>. When no external <code className="font-mono text-zinc-300">EDGE_AI_URL</code> is configured, the backend executes its built-in server-side TypeScript Isolation Forest detector so all anomaly checks remain mathematically real and inspectable.
        </p>
        <p>
          When physical industrial OT hardware is unavailable, monitoring screens display explicitly labeled simulated telemetry. Device isolation operates as a safe, approval-gated demonstration. This platform does not claim formal industrial cybersecurity certification (e.g., IEC 62443).
        </p>
      </div>
    </section>
  );
};
