import React, { useMemo, useState } from 'react';
import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowRight,
  Compass,
  Lock,
  ShieldAlert,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import {
  ActivityEvent,
  AgentId,
  AgentProfile,
  AgentTask,
  EdgeAlert,
  IncidentRecord,
  NavSectionId,
  NetworkDevice,
  RiskQuestion,
  SecurityAgentId,
  StartupMilestone,
} from '../types';
import { CommandCoreSymbol, DepartmentSymbol, SecuritySymbol } from './AgentSymbols';

const CEO_PORTRAIT = '/src/assets/images/ai_ceo_portrait_1798521587914.jpg';
const COO_PORTRAIT = '/src/assets/images/ai_coo_portrait_1798521593083.jpg';

interface OverviewDashboardProps {
  companyName: string;
  businessSummary: string;
  businessGoals: string[];
  simulationMode: boolean;
  agents: AgentProfile[];
  tasks: AgentTask[];
  devices: NetworkDevice[];
  edgeAlerts: EdgeAlert[];
  incidents: IncidentRecord[];
  riskQuestions: RiskQuestion[];
  milestones: StartupMilestone[];
  activity: ActivityEvent[];
  onNavigate: (nav: NavSectionId) => void;
  onOpenBriefing: () => void;
}

type ChartView = 'unified' | 'stream' | 'zones' | 'nodes';

const TOOLTIP_STYLE: React.CSSProperties = {
  backgroundColor: 'rgba(5, 7, 14, 0.94)',
  border: '1px solid rgba(255,255,255,0.28)',
  borderRadius: '10px',
  color: '#ffffff',
  fontSize: '12px',
  padding: '10px 12px',
  boxShadow: '0 0 24px rgba(0,0,0,0.85)',
};

const STARTUP_AGENT_IDS: AgentId[] = ['strategy', 'product', 'research', 'webdev'];
const ENTREPRENEUR_AGENT_IDS: AgentId[] = ['sales', 'marketing', 'finance', 'operations', 'support'];

const SECURITY_AGENTS_META: { id: SecurityAgentId; name: string; role: string; target: NavSectionId }[] = [
  { id: 'sentinel', name: 'Sentinel', role: 'Fake & Malicious Data Shield', target: 'threat-detection' },
  { id: 'cipher', name: 'Cipher', role: 'Edge AI Isolation Forest', target: 'edge-ai' },
  { id: 'aegis', name: 'Aegis', role: 'Incident Containment', target: 'incidents' },
  { id: 'veritas', name: 'Veritas', role: 'Industrial Data Audit', target: 'risk-assessment' },
];

export const OverviewDashboard: React.FC<OverviewDashboardProps> = ({
  companyName,
  simulationMode,
  agents,
  tasks,
  devices,
  edgeAlerts,
  incidents,
  riskQuestions,
  milestones,
  activity,
  onNavigate,
  onOpenBriefing,
}) => {
  const [chartView, setChartView] = useState<ChartView>('unified');
  const [ceoImgFailed, setCeoImgFailed] = useState(false);
  const [cooImgFailed, setCooImgFailed] = useState(false);

  const completedMilestones = milestones.filter((m) => m.done).length;
  const startupProgress = Math.round((completedMilestones / Math.max(1, milestones.length)) * 100);
  const openTasks = tasks.filter((t) => t.status !== 'Completed').length;
  const openAlerts = edgeAlerts.filter((a) => a.status === 'Open').length;
  const isolatedDevices = devices.filter((d) => d.status === 'Isolated').length;
  const openIncidents = incidents.filter((i) => i.status !== 'Resolved').length;

  const answeredWeight = riskQuestions.reduce((sum, q) => sum + q.weight, 0);
  const scoredWeight = riskQuestions.reduce(
    (sum, q) => sum + (q.answer === 'yes' ? q.weight : q.answer === 'partial' ? q.weight * 0.5 : 0),
    0,
  );
  const postureScore = Math.round((scoredWeight / Math.max(1, answeredWeight)) * 100);

  const avgAnomaly = useMemo(() => {
    if (!devices.length) return 0;
    return Math.round(devices.reduce((acc, d) => acc + d.anomalyScore, 0) / devices.length);
  }, [devices]);

  const highRiskNodes = devices.filter((d) => d.anomalyScore >= 70).length;

  const startupAgents = STARTUP_AGENT_IDS.map((id) => agents.find((a) => a.id === id)).filter(
    (a): a is AgentProfile => Boolean(a),
  );
  const entrepreneurAgents = ENTREPRENEUR_AGENT_IDS.map((id) => agents.find((a) => a.id === id)).filter(
    (a): a is AgentProfile => Boolean(a),
  );

  // Powerhouse Unified dataset combining Security + Finance + Marketing/Sales + Anomalies
  const unifiedData = useMemo(() => {
    const mktVelocity = agents.find((a) => a.id === 'marketing')?.velocityScore ?? 84;
    const salesScore = agents.find((a) => a.id === 'sales')?.capabilityScore ?? 87;
    const finCap = agents.find((a) => a.id === 'finance')?.capabilityScore ?? 92;
    const secNow = Math.max(58, Math.round(postureScore * 0.6 + (100 - avgAnomaly) * 0.4));
    const mktNow = Math.min(98, Math.round((mktVelocity + salesScore) / 2));
    const finNow = Math.min(97, Math.round(finCap));
    return [
      { period: 'W1', security: 78, marketing: 56, finance: 69, anomalies: 24 },
      { period: 'W2', security: 82, marketing: 63, finance: 72, anomalies: 21 },
      { period: 'W3', security: 75, marketing: 68, finance: 75, anomalies: 37 + Math.min(18, openAlerts * 4) },
      { period: 'W4', security: 85, marketing: 74, finance: 79, anomalies: 29 + Math.min(14, openAlerts * 3) },
      { period: 'W5', security: 88, marketing: 82, finance: 84, anomalies: 22 + Math.min(12, openAlerts * 2) },
      {
        period: 'Now',
        security: secNow,
        marketing: mktNow,
        finance: finNow,
        anomalies: Math.min(95, Math.max(12, avgAnomaly + openAlerts * 5)),
      },
    ];
  }, [agents, postureScore, avgAnomaly, openAlerts]);

  // Powerful multi-series Threat Stream dataset driven by live device & alert state
  const streamData = useMemo(() => {
    const spikeFactor = Math.max(1, openAlerts);
    return [
      { time: '00:00', verified: 88, anomalies: 12, confidence: 94 },
      { time: '04:00', verified: 92, anomalies: 8, confidence: 96 },
      { time: '08:00', verified: 81, anomalies: 24 + Math.min(22, spikeFactor * 4), confidence: 91 },
      { time: '12:00', verified: 76, anomalies: 36 + Math.min(34, spikeFactor * 6), confidence: 89 },
      { time: '16:00', verified: 84, anomalies: 28 + Math.min(26, spikeFactor * 5), confidence: 93 },
      { time: '20:00', verified: 90, anomalies: 18 + Math.min(18, spikeFactor * 3), confidence: 95 },
      {
        time: 'Now',
        verified: Math.max(45, 100 - Math.round(avgAnomaly * 0.45)),
        anomalies: Math.min(95, Math.max(14, avgAnomaly + openAlerts * 6)),
        confidence: Math.max(82, 98 - highRiskNodes * 3),
      },
    ];
  }, [openAlerts, avgAnomaly, highRiskNodes]);

  const zoneData = useMemo(() => {
    const zones: Array<'OT' | 'IT' | 'DMZ'> = ['OT', 'IT', 'DMZ'];
    return zones.map((zone) => {
      const zDevices = devices.filter((d) => d.zone === zone);
      const zAlerts = edgeAlerts.filter((a) => a.zone === zone && a.status === 'Open').length;
      const risk = zDevices.length
        ? Math.round(zDevices.reduce((s, d) => s + d.anomalyScore, 0) / zDevices.length)
        : 0;
      return {
        zone: `${zone} Zone`,
        risk,
        alerts: zAlerts * 18 + (zAlerts > 0 ? 12 : 4),
        integrity: Math.max(25, 100 - risk),
      };
    });
  }, [devices, edgeAlerts]);

  const nodeRiskData = useMemo(
    () =>
      devices
        .slice()
        .sort((a, b) => b.anomalyScore - a.anomalyScore)
        .map((d) => ({
          name: d.name.split(' ').slice(0, 2).join(' '),
          zone: d.zone,
          score: d.anomalyScore,
        })),
    [devices],
  );

  return (
    <div className="space-y-8">
      {/* Compact Bold Header Row */}
      <div className="flex flex-col justify-between gap-4 border-b border-white/15 pb-5 md:flex-row md:items-end">
        <div>
          <p className="text-xs font-semibold tracking-[0.14em] text-zinc-300">
            Startups · Entrepreneurs · Industry Cybersecurity
          </p>
          <h1
            className="font-display-italic text-crystal-shine mt-1.5 leading-tight"
            style={{ fontSize: 'clamp(2.1rem, 3.8vw, 3.15rem)' }}
          >
            {companyName} Command Center
          </h1>
          <p className="mt-1.5 max-w-2xl text-xs leading-relaxed text-zinc-300 sm:text-sm">
            Three core pillars commanded by your AI CEO &amp; AI COO with employee-style AI agents — guiding startups, running business data &amp; sales, and securing industrial data.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onOpenBriefing}
            className="inline-flex items-center gap-1.5 rounded-lg bg-white px-4 py-2 text-xs font-bold text-black transition-opacity hover:opacity-90 whitespace-nowrap"
          >
            Meet AI Board
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onNavigate('edge-ai')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-sky-300/45 bg-black/80 px-4 py-2 text-xs font-semibold text-sky-200 transition-colors hover:border-sky-200 hover:bg-sky-400/15 whitespace-nowrap"
          >
            <ShieldAlert className="h-3.5 w-3.5" />
            Scan Industrial Data
          </button>
        </div>
      </div>

      {/* THREE POWERFUL STARTING COLUMNS */}
      <section aria-label="Three Core Ecosystem Pillars" className="grid grid-cols-1 gap-5 lg:grid-cols-3 items-stretch">
        {/* COLUMN 1: STARTUPS — Proper Direction & Real-Life Builder (AI CEO Elena Vance) */}
        <article className="flex flex-col justify-between overflow-hidden rounded-2xl border border-white/25 bg-black/80 backdrop-blur-md">
          <div>
            {/* Compact Cinematic CEO Header */}
            <div className="relative h-48 w-full overflow-hidden bg-zinc-950">
              {!ceoImgFailed ? (
                <img
                  src={CEO_PORTRAIT}
                  alt="Elena Vance, AI Chief Executive Officer"
                  referrerPolicy="no-referrer"
                  onError={() => setCeoImgFailed(true)}
                  className="h-full w-full object-cover object-top"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-gradient-to-b from-zinc-900 to-black">
                  <span className="font-display-italic text-3xl text-white">Elena Vance</span>
                </div>
              )}
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black via-black/45 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-4">
                <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-zinc-200">
                  <Compass className="h-3.5 w-3.5 text-white" />
                  01 · Startups
                </p>
                <h2 className="font-display-italic text-crystal-shine text-2xl leading-tight">
                  Start with Direction
                </h2>
                <p className="text-[11px] font-semibold text-zinc-200">Led by Elena Vance · AI CEO</p>
              </div>
            </div>

            <div className="p-4 space-y-3">
              <p className="text-xs leading-relaxed text-zinc-300">
                Turns raw ideas into clear step-by-step direction — what to build, how to launch, and what every founding step requires.
              </p>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-lg border border-white/15 bg-black/70 p-2.5">
                  <p className="text-[10px] text-zinc-400">Roadmap Done</p>
                  <p className="font-mono mt-0.5 text-lg font-bold text-white tabular-nums">{startupProgress}%</p>
                </div>
                <div className="rounded-lg border border-white/15 bg-black/70 p-2.5">
                  <p className="text-[10px] text-zinc-400">Milestones</p>
                  <p className="font-mono mt-0.5 text-lg font-bold text-white tabular-nums">
                    {completedMilestones}/{milestones.length}
                  </p>
                </div>
              </div>

              <div className="border-t border-white/12 pt-3">
                <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.12em] text-zinc-400">
                  Startup Employee Agents
                </p>
                <div className="grid grid-cols-2 gap-1.5">
                  {startupAgents.map((agent) => (
                    <button
                      key={agent.id}
                      type="button"
                      onClick={() => onNavigate('startup-intelligence')}
                      className="flex items-center gap-2 rounded-lg border border-white/12 bg-black/65 px-2.5 py-2 text-left transition-colors hover:border-white/45"
                    >
                      <DepartmentSymbol agentId={agent.id} size={26} />
                      <div className="min-w-0">
                        <p className="truncate text-[11px] font-bold text-white">{agent.name}</p>
                        <p className="truncate text-[10px] text-zinc-400">{agent.department.split(' ')[0]}</p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="p-4 pt-0">
            <button
              type="button"
              onClick={() => onNavigate('startup-intelligence')}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-white px-4 py-2.5 text-xs font-bold text-black transition-opacity hover:opacity-90"
            >
              Open Startup Roadmap
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </article>

        {/* COLUMN 2: ENTREPRENEURS & BUSINESS — Handle Data, Sales & Marketing (AI COO Tomas Lind) */}
        <article className="flex flex-col justify-between overflow-hidden rounded-2xl border border-white/25 bg-black/80 backdrop-blur-md">
          <div>
            {/* Compact Cinematic COO Header */}
            <div className="relative h-48 w-full overflow-hidden bg-zinc-950">
              {!cooImgFailed ? (
                <img
                  src={COO_PORTRAIT}
                  alt="Tomas Lind, AI Chief Operating Officer"
                  referrerPolicy="no-referrer"
                  onError={() => setCooImgFailed(true)}
                  className="h-full w-full object-cover object-top"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-gradient-to-b from-zinc-900 to-black">
                  <span className="font-display-italic text-3xl text-white">Tomas Lind</span>
                </div>
              )}
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black via-black/45 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-4">
                <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-emerald-300">
                  <TrendingUp className="h-3.5 w-3.5" />
                  02 · Entrepreneurs &amp; Business
                </p>
                <h2 className="font-display-italic text-crystal-shine text-2xl leading-tight">
                  Handle Data &amp; Growth
                </h2>
                <p className="text-[11px] font-semibold text-zinc-200">Led by Tomas Lind · AI COO</p>
              </div>
            </div>

            <div className="p-4 space-y-3">
              <p className="text-xs leading-relaxed text-zinc-300">
                Real-life employee AI agents control your sales, marketing, finance, operations, and support — showing how to increase revenue.
              </p>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-lg border border-white/15 bg-black/70 p-2.5">
                  <p className="text-[10px] text-zinc-400">Active Tasks</p>
                  <p className="font-mono mt-0.5 text-lg font-bold text-white tabular-nums">{openTasks}</p>
                </div>
                <div className="rounded-lg border border-white/15 bg-black/70 p-2.5">
                  <p className="text-[10px] text-zinc-400">Sales Pipeline</p>
                  <p className="font-mono mt-0.5 text-lg font-bold text-emerald-300 tabular-nums">3.4x</p>
                </div>
              </div>

              <div className="border-t border-white/12 pt-3">
                <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.12em] text-zinc-400">
                  Business Employee Agents
                </p>
                <div className="grid grid-cols-2 gap-1.5">
                  {entrepreneurAgents.slice(0, 4).map((agent) => (
                    <button
                      key={agent.id}
                      type="button"
                      onClick={() => onNavigate('agent-centre')}
                      className="flex items-center gap-2 rounded-lg border border-white/12 bg-black/65 px-2.5 py-2 text-left transition-colors hover:border-emerald-300/50"
                    >
                      <DepartmentSymbol agentId={agent.id} size={26} />
                      <div className="min-w-0">
                        <p className="truncate text-[11px] font-bold text-white">{agent.name}</p>
                        <p className="truncate text-[10px] text-zinc-400">{agent.department}</p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="p-4 pt-0">
            <button
              type="button"
              onClick={() => onNavigate('agent-centre')}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-white/30 bg-white px-4 py-2.5 text-xs font-bold text-black transition-opacity hover:opacity-90"
            >
              Open AI Agent Centre
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </article>

        {/* COLUMN 3: INDUSTRY CYBERSECURITY — Secure Industrial & Company Data */}
        <article
          className="flex flex-col justify-between overflow-hidden rounded-2xl border border-sky-300/40 bg-gradient-to-b from-sky-950/35 via-black/85 to-black/90 backdrop-blur-md"
          style={{
            boxShadow: 'inset 0 1px 0 rgba(186,230,253,0.28), 0 0 36px rgba(14,165,233,0.1)',
          }}
        >
          <div>
            {/* Dedicated Symbolic Security Header (no human portrait — preserves CEO/COO only rule) */}
            <div className="relative flex h-48 w-full flex-col justify-between overflow-hidden border-b border-sky-300/20 bg-gradient-to-br from-sky-950/50 via-black to-black p-4">
              <div className="flex items-start justify-between">
                <SecuritySymbol agentId="sentinel" size={56} />
                <span className="font-mono text-[10px] font-bold text-sky-200 border border-sky-300/35 rounded-md px-2 py-1">
                  {simulationMode ? 'SIMULATED' : 'LIVE'}
                </span>
              </div>
              <div>
                <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-sky-300">
                  <Lock className="h-3.5 w-3.5" />
                  03 · Industry Cybersecurity
                </p>
                <h2 className="font-display-italic text-crystal-shine text-2xl leading-tight">
                  Secure Industrial Data
                </h2>
                <p className="text-[11px] font-semibold text-zinc-200">OT/IT Edge AI &amp; Threat Shield</p>
              </div>
            </div>

            <div className="p-4 space-y-3">
              <p className="text-xs leading-relaxed text-zinc-300">
                Protects company and industrial OT/IT data with Edge AI anomaly detection, fake-data blocking, and safe device containment.
              </p>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-lg border border-white/15 bg-black/70 p-2.5">
                  <p className="text-[10px] text-zinc-400">Protected Nodes</p>
                  <p className="font-mono mt-0.5 text-lg font-bold text-white tabular-nums">{devices.length}</p>
                </div>
                <div className="rounded-lg border border-white/15 bg-black/70 p-2.5">
                  <p className="text-[10px] text-zinc-400">Open Alerts</p>
                  <p className={`font-mono mt-0.5 text-lg font-bold tabular-nums ${openAlerts > 0 ? 'text-amber-300' : 'text-emerald-300'}`}>
                    {openAlerts}
                  </p>
                </div>
              </div>

              <div className="border-t border-white/12 pt-3">
                <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.12em] text-sky-300">
                  Security Defense Agents
                </p>
                <div className="grid grid-cols-2 gap-1.5">
                  {SECURITY_AGENTS_META.map((sec) => (
                    <button
                      key={sec.id}
                      type="button"
                      onClick={() => onNavigate(sec.target)}
                      className="flex items-center gap-2 rounded-lg border border-sky-300/20 bg-black/65 px-2.5 py-2 text-left transition-colors hover:border-sky-300/60"
                    >
                      <SecuritySymbol agentId={sec.id} size={26} />
                      <div className="min-w-0">
                        <p className="truncate text-[11px] font-bold text-white">{sec.name}</p>
                        <p className="truncate text-[10px] text-zinc-400">
                          {sec.id === 'cipher' ? 'Edge AI' : sec.id === 'sentinel' ? 'Data Shield' : sec.id === 'aegis' ? 'Incidents' : 'Audit'}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="flex gap-2 p-4 pt-0">
            <button
              type="button"
              onClick={() => onNavigate('edge-ai')}
              className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-white px-3 py-2.5 text-xs font-bold text-black transition-opacity hover:opacity-90 whitespace-nowrap"
            >
              Edge AI Engine
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('threat-detection')}
              className="inline-flex items-center justify-center rounded-lg border border-sky-300/45 bg-black/75 px-3 py-2.5 text-xs font-semibold text-sky-200 hover:bg-sky-400/15 transition-colors whitespace-nowrap"
              title="Open Threat Shield"
            >
              <ShieldCheck className="h-4 w-4" />
            </button>
          </div>
        </article>
      </section>

      {/* SHORT VISUAL AI AGENTS ROADMAP DIAGRAM */}
      <section
        aria-label="AI Agents Roadmap Diagram"
        className="rounded-2xl border border-white/22 bg-black/80 p-5 sm:p-6 backdrop-blur-md"
      >
        <div className="mb-5 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-zinc-400">
              Visual Architecture
            </p>
            <h2 className="font-display-italic text-crystal-shine text-2xl sm:text-3xl leading-tight">
              AI Agents Roadmap Diagram
            </h2>
          </div>
          <p className="text-xs text-zinc-300">
            AI CEO &amp; COO command employee-style agents across all three stages — click any node to open it.
          </p>
        </div>

        {/* TIER 1: EXECUTIVE COMMAND */}
        <div className="mx-auto max-w-4xl">
          <div className="grid grid-cols-1 items-center gap-3 md:grid-cols-[1fr_auto_1fr]">
            <button
              type="button"
              onClick={() => onNavigate('startup-intelligence')}
              className="flex items-center justify-between rounded-xl border border-white/30 bg-zinc-950/90 px-4 py-3 text-left transition-colors hover:border-white"
            >
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">Executive Lead</p>
                <p className="font-display-italic text-xl text-white">Elena Vance · AI CEO</p>
                <p className="text-[11px] text-zinc-300">Startup Direction &amp; Strategy</p>
              </div>
              <ArrowRight className="h-4 w-4 text-white/75 shrink-0" />
            </button>

            <div className="flex flex-col items-center justify-center px-2">
              <CommandCoreSymbol size={58} />
              <span className="mt-1 font-mono text-[10px] font-bold uppercase tracking-widest text-zinc-300">
                Core Hub
              </span>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('agent-centre')}
              className="flex items-center justify-between rounded-xl border border-white/30 bg-zinc-950/90 px-4 py-3 text-left transition-colors hover:border-white"
            >
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">Operations Lead</p>
                <p className="font-display-italic text-xl text-white">Tomas Lind · AI COO</p>
                <p className="text-[11px] text-zinc-300">Employee Agents &amp; Execution</p>
              </div>
              <ArrowRight className="h-4 w-4 text-white/75 shrink-0" />
            </button>
          </div>

          {/* Animated SVG Connector Fan (Executive → 3 Stages) */}
          <svg
            viewBox="0 0 900 54"
            className="hidden h-[54px] w-full md:block"
            fill="none"
            aria-hidden="true"
          >
            <path d="M450 0V22" stroke="rgba(255,255,255,0.65)" strokeWidth="1.4" />
            <path
              d="M450 22C450 40 145 14 145 54M450 22V54M450 22C450 40 755 14 755 54"
              stroke="rgba(255,255,255,0.55)"
              strokeWidth="1.4"
              strokeDasharray="5 5"
              className="animate-wire-dash"
            />
            <circle cx="450" cy="22" r="4" fill="#ffffff" />
            <circle cx="145" cy="50" r="3" fill="#ffffff" />
            <circle cx="450" cy="50" r="3" fill="#34d399" />
            <circle cx="755" cy="50" r="3" fill="#38bdf8" />
          </svg>
        </div>

        {/* TIER 2: 3 PARALLEL AGENT LANES */}
        <div className="mt-4 grid grid-cols-1 gap-4 md:mt-0 md:grid-cols-3">
          {/* Lane 1: Startups */}
          <div className="rounded-xl border border-white/25 bg-black/75 p-3.5">
            <div className="mb-2.5 flex items-center justify-between border-b border-white/12 pb-2">
              <span className="font-mono text-[10px] font-bold text-white">STAGE 01 · STARTUPS</span>
              <span className="text-[10px] text-zinc-400">Idea → Launch</span>
            </div>
            <div className="space-y-1.5">
              {startupAgents.map((agent) => (
                <button
                  key={agent.id}
                  type="button"
                  onClick={() => onNavigate('startup-intelligence')}
                  className="flex w-full items-center justify-between rounded-lg border border-white/12 bg-zinc-950/70 px-2.5 py-2 text-left text-xs transition-colors hover:border-white/50"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <DepartmentSymbol agentId={agent.id} size={22} />
                    <span className="truncate font-semibold text-white">{agent.name}</span>
                  </span>
                  <span className="text-[10px] text-zinc-300 whitespace-nowrap ml-2">
                    {agent.department.split(' ')[0]}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Lane 2: Entrepreneurs */}
          <div className="rounded-xl border border-emerald-300/30 bg-black/75 p-3.5">
            <div className="mb-2.5 flex items-center justify-between border-b border-white/12 pb-2">
              <span className="font-mono text-[10px] font-bold text-emerald-300">STAGE 02 · ENTREPRENEURS</span>
              <span className="text-[10px] text-zinc-400">Data → Sales</span>
            </div>
            <div className="space-y-1.5">
              {entrepreneurAgents.map((agent) => (
                <button
                  key={agent.id}
                  type="button"
                  onClick={() => onNavigate('agent-centre')}
                  className="flex w-full items-center justify-between rounded-lg border border-white/12 bg-zinc-950/70 px-2.5 py-1.5 text-left text-xs transition-colors hover:border-emerald-300/60"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <DepartmentSymbol agentId={agent.id} size={22} />
                    <span className="truncate font-semibold text-white">{agent.name}</span>
                  </span>
                  <span className="text-[10px] text-zinc-300 whitespace-nowrap ml-2">
                    {agent.department}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Lane 3: Industry Security */}
          <div className="rounded-xl border border-sky-300/35 bg-black/75 p-3.5">
            <div className="mb-2.5 flex items-center justify-between border-b border-white/12 pb-2">
              <span className="font-mono text-[10px] font-bold text-sky-300">STAGE 03 · SECURITY</span>
              <span className="text-[10px] text-zinc-400">Protect Data</span>
            </div>
            <div className="space-y-1.5">
              {SECURITY_AGENTS_META.map((sec) => (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => onNavigate(sec.target)}
                  className="flex w-full items-center justify-between rounded-lg border border-sky-300/18 bg-zinc-950/70 px-2.5 py-2 text-left text-xs transition-colors hover:border-sky-300/65"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <SecuritySymbol agentId={sec.id} size={22} />
                    <span className="truncate font-semibold text-white">{sec.name}</span>
                  </span>
                  <span className="text-[10px] text-sky-200 whitespace-nowrap ml-2">
                    {sec.role.split(' ').slice(0, 2).join(' ')}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Animated SVG Connector Convergence (3 Stages → Real Outcomes) */}
        <svg
          viewBox="0 0 900 32"
          className="hidden h-[32px] w-full md:block"
          fill="none"
          aria-hidden="true"
        >
          <path d="M145 0V32M450 0V32M755 0V32" stroke="rgba(255,255,255,0.4)" strokeWidth="1.2" strokeDasharray="4 4" className="animate-wire-dash" />
          <circle cx="145" cy="28" r="2.5" fill="#ffffff" />
          <circle cx="450" cy="28" r="2.5" fill="#34d399" />
          <circle cx="755" cy="28" r="2.5" fill="#38bdf8" />
        </svg>

        {/* TIER 3: MEASURABLE OUTCOMES */}
        <div className="mt-3 grid grid-cols-1 gap-3 md:mt-0 md:grid-cols-3">
          <div className="rounded-lg border border-white/20 bg-white/[0.04] px-3.5 py-2.5 text-center">
            <p className="font-display-italic text-base text-white">Clear Startup Execution</p>
            <p className="text-[11px] text-zinc-300">{completedMilestones}/{milestones.length} milestones complete</p>
          </div>
          <div className="rounded-lg border border-emerald-300/25 bg-emerald-400/[0.05] px-3.5 py-2.5 text-center">
            <p className="font-display-italic text-base text-white">Higher Sales &amp; Data Control</p>
            <p className="text-[11px] text-zinc-300">{openTasks} active employee tasks</p>
          </div>
          <div className="rounded-lg border border-sky-300/30 bg-sky-400/[0.06] px-3.5 py-2.5 text-center">
            <p className="font-display-italic text-base text-white">Secured Industrial Data</p>
            <p className="text-[11px] text-zinc-300">
              {postureScore}% readiness · {isolatedDevices} isolated · {openIncidents} incidents
            </p>
          </div>
        </div>
      </section>

      {/* POWERFUL UPGRADED CYBERSECURITY OVERVIEW RADAR */}
      <section
        aria-label="Powerful Cybersecurity Telemetry Graph"
        className="rounded-2xl border border-white/22 bg-black/80 p-5 backdrop-blur-md"
      >
        <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-display-italic text-crystal-shine text-2xl sm:text-3xl leading-tight">
              Unified Security, Finance &amp; Marketing Power Graph
            </h2>
            <p className="mt-0.5 text-xs text-zinc-400">
              Combined OT/IT security posture, marketing &amp; sales velocity, finance health, and anomaly spikes · {simulationMode ? 'Simulated Stream' : 'Live Feed'}
            </p>
          </div>
          <div className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-white/20 bg-black/80 p-1 shrink-0">
            {(
              [
                { id: 'unified', label: 'Unified Intel' },
                { id: 'stream', label: 'Threat Stream' },
                { id: 'zones', label: 'OT/IT/DMZ' },
                { id: 'nodes', label: 'Node Risk' },
              ] as { id: ChartView; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setChartView(tab.id)}
                className={`rounded-md px-3 py-1.5 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                  chartView === tab.id ? 'bg-white text-black' : 'text-zinc-300 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mb-4 grid grid-cols-2 gap-3 border-y border-white/12 py-2.5 text-xs sm:grid-cols-4">
          <div>
            <span className="text-zinc-400">Security Posture</span>
            <p className="font-mono font-bold text-sky-300 tabular-nums">{postureScore}%</p>
          </div>
          <div>
            <span className="text-zinc-400">Marketing &amp; Sales</span>
            <p className="font-mono font-bold text-emerald-300 tabular-nums">
              {Math.min(
                98,
                Math.round(
                  ((agents.find((a) => a.id === 'marketing')?.velocityScore ?? 84) +
                    (agents.find((a) => a.id === 'sales')?.capabilityScore ?? 87)) /
                    2,
                ),
              )}%
            </p>
          </div>
          <div>
            <span className="text-zinc-400">Finance Health</span>
            <p className="font-mono font-bold text-amber-300 tabular-nums">
              {agents.find((a) => a.id === 'finance')?.capabilityScore ?? 92}%
            </p>
          </div>
          <div>
            <span className="text-zinc-400">Avg Anomaly Index</span>
            <p className={`font-mono font-bold tabular-nums ${avgAnomaly >= 60 ? 'text-rose-300' : 'text-emerald-300'}`}>
              {avgAnomaly} / 100
            </p>
          </div>
        </div>

        <div className="h-[320px] w-full">
          {chartView === 'unified' && (
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={unifiedData} margin={{ top: 14, right: 16, bottom: 4, left: -12 }}>
                <defs>
                  <linearGradient id="uniSecGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#38bdf8" stopOpacity={0.42} />
                    <stop offset="100%" stopColor="#38bdf8" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="uniAnomGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#fb7185" stopOpacity={0.85} />
                    <stop offset="100%" stopColor="#e11d48" stopOpacity={0.35} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="rgba(255,255,255,0.1)" strokeDasharray="3 4" vertical={false} />
                <XAxis dataKey="period" tick={{ fill: '#dce4f0', fontSize: 11 }} axisLine={{ stroke: 'rgba(255,255,255,0.2)' }} />
                <YAxis domain={[0, 105]} tick={{ fill: '#dce4f0', fontSize: 11 }} axisLine={{ stroke: 'rgba(255,255,255,0.2)' }} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Legend wrapperStyle={{ fontSize: '11px', color: '#f4f7fc', paddingTop: '8px' }} />
                <ReferenceLine
                  y={70}
                  stroke="#fb7185"
                  strokeDasharray="5 5"
                  label={{ value: 'Alert Threshold 70', position: 'insideTopRight', fill: '#fda4af', fontSize: 10 }}
                />
                <Area
                  type="monotone"
                  dataKey="security"
                  name="Security Posture %"
                  stroke="#38bdf8"
                  strokeWidth={2.5}
                  fill="url(#uniSecGrad)"
                />
                <Bar
                  dataKey="anomalies"
                  name="Anomaly Pressure"
                  fill="url(#uniAnomGrad)"
                  barSize={24}
                  radius={[4, 4, 0, 0]}
                />
                <Line
                  type="monotone"
                  dataKey="marketing"
                  name="Marketing & Sales %"
                  stroke="#34d399"
                  strokeWidth={2.6}
                  dot={{ r: 3.5, fill: '#34d399', stroke: '#000', strokeWidth: 1.5 }}
                  activeDot={{ r: 6, fill: '#ffffff', stroke: '#34d399', strokeWidth: 2 }}
                />
                <Line
                  type="monotone"
                  dataKey="finance"
                  name="Finance Health %"
                  stroke="#fbbf24"
                  strokeWidth={2.6}
                  dot={{ r: 3.5, fill: '#fbbf24', stroke: '#000', strokeWidth: 1.5 }}
                  activeDot={{ r: 6, fill: '#ffffff', stroke: '#fbbf24', strokeWidth: 2 }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          )}

          {chartView === 'stream' && (
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={streamData} margin={{ top: 12, right: 14, bottom: 4, left: -14 }}>
                <defs>
                  <linearGradient id="cyberVerifiedGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#38bdf8" stopOpacity={0.48} />
                    <stop offset="100%" stopColor="#38bdf8" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="cyberAnomalyBar" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#f59e0b" stopOpacity={0.94} />
                    <stop offset="100%" stopColor="#e11d48" stopOpacity={0.55} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="rgba(255,255,255,0.1)" strokeDasharray="3 4" vertical={false} />
                <XAxis dataKey="time" tick={{ fill: '#dce4f0', fontSize: 11 }} axisLine={{ stroke: 'rgba(255,255,255,0.2)' }} />
                <YAxis domain={[0, 105]} tick={{ fill: '#dce4f0', fontSize: 11 }} axisLine={{ stroke: 'rgba(255,255,255,0.2)' }} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Legend wrapperStyle={{ fontSize: '11px', color: '#f4f7fc', paddingTop: '8px' }} />
                <ReferenceLine
                  y={70}
                  stroke="#fb7185"
                  strokeDasharray="5 5"
                  label={{ value: 'Risk Threshold 70', position: 'insideTopRight', fill: '#fda4af', fontSize: 10 }}
                />
                <Area
                  type="monotone"
                  dataKey="verified"
                  name="Verified Industrial Traffic"
                  stroke="#38bdf8"
                  strokeWidth={2.4}
                  fill="url(#cyberVerifiedGrad)"
                />
                <Bar
                  dataKey="anomalies"
                  name="Flagged Anomalies / Fake Data"
                  fill="url(#cyberAnomalyBar)"
                  barSize={26}
                  radius={[4, 4, 0, 0]}
                />
                <Line
                  type="monotone"
                  dataKey="confidence"
                  name="Edge AI Confidence %"
                  stroke="#34d399"
                  strokeWidth={2.6}
                  dot={{ r: 3.5, fill: '#34d399', stroke: '#000', strokeWidth: 1.5 }}
                  activeDot={{ r: 6, fill: '#ffffff', stroke: '#34d399', strokeWidth: 2 }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          )}

          {chartView === 'zones' && (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={zoneData} margin={{ top: 12, right: 14, bottom: 4, left: -14 }}>
                <CartesianGrid stroke="rgba(255,255,255,0.1)" strokeDasharray="3 4" vertical={false} />
                <XAxis dataKey="zone" tick={{ fill: '#dce4f0', fontSize: 11 }} axisLine={{ stroke: 'rgba(255,255,255,0.2)' }} />
                <YAxis domain={[0, 100]} tick={{ fill: '#dce4f0', fontSize: 11 }} axisLine={{ stroke: 'rgba(255,255,255,0.2)' }} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Legend wrapperStyle={{ fontSize: '11px', color: '#f4f7fc', paddingTop: '8px' }} />
                <ReferenceLine y={70} stroke="#fb7185" strokeDasharray="5 5" />
                <Bar dataKey="integrity" name="Data Integrity %" fill="#34d399" radius={[4, 4, 0, 0]} />
                <Bar dataKey="risk" name="Avg Anomaly Risk" fill="#38bdf8" radius={[4, 4, 0, 0]} />
                <Bar dataKey="alerts" name="Alert Pressure" fill="#f59e0b" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}

          {chartView === 'nodes' && (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={nodeRiskData} margin={{ top: 12, right: 14, bottom: 20, left: -14 }}>
                <CartesianGrid stroke="rgba(255,255,255,0.1)" strokeDasharray="3 4" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fill: '#dce4f0', fontSize: 10 }}
                  axisLine={{ stroke: 'rgba(255,255,255,0.2)' }}
                  angle={-16}
                  textAnchor="end"
                  height={46}
                />
                <YAxis domain={[0, 100]} tick={{ fill: '#dce4f0', fontSize: 11 }} axisLine={{ stroke: 'rgba(255,255,255,0.2)' }} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <ReferenceLine
                  y={70}
                  stroke="#fb7185"
                  strokeDasharray="5 5"
                  label={{ value: 'Isolate Review ≥70', position: 'insideTopRight', fill: '#fda4af', fontSize: 10 }}
                />
                <Bar dataKey="score" name="Anomaly Risk Score" radius={[5, 5, 0, 0]}>
                  {nodeRiskData.map((entry, idx) => (
                    <Cell
                      key={`${entry.name}-${idx}`}
                      fill={
                        entry.score >= 70
                          ? '#fb7185'
                          : entry.score >= 40
                          ? '#fbbf24'
                          : '#34d399'
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </section>

      {/* Compact Recent Activity Strip */}
      <section aria-label="Recent Activity" className="rounded-xl border border-white/15 bg-black/75 p-4">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="font-display-italic text-lg text-white">Latest Activity</h3>
          <button
            type="button"
            onClick={() => onNavigate('notifications')}
            className="text-xs font-semibold text-zinc-300 hover:text-white transition-colors"
          >
            View all activity
          </button>
        </div>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {activity.slice(0, 3).map((ev) => (
            <div key={ev.id} className="rounded-lg border border-white/10 bg-black/60 px-3.5 py-2.5 text-xs">
              <p className="truncate font-semibold text-white">{ev.title}</p>
              <p className="mt-0.5 text-[11px] text-zinc-400">
                {ev.actor} · {ev.timestamp}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
