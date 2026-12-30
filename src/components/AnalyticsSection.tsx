import React from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  LineChart,
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  Treemap,
  XAxis,
  YAxis,
  ZAxis,
} from 'recharts';
import { FUNNEL_DATA, SIGNAL_CURVE_DATA, STEP_CADENCE_DATA } from '../data/seed';
import { AgentProfile, QuarantineItem } from '../types';

interface AnalyticsSectionProps {
  agents: AgentProfile[];
  quarantine: QuarantineItem[];
  totalCompletedTasks: number;
}

const DARK_TOOLTIP_STYLE: React.CSSProperties = {
  backgroundColor: '#09090b',
  border: '1px solid rgba(255,255,255,0.18)',
  borderRadius: '8px',
  color: '#f4f4f5',
  fontSize: '12px',
  padding: '8px 10px',
};

interface TreemapContentProps {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  name?: string;
  size?: number;
  index?: number;
}

const CustomTreemapCell: React.FC<TreemapContentProps> = ({
  x = 0,
  y = 0,
  width = 0,
  height = 0,
  name = '',
  size = 0,
  index = 0,
}) => {
  const fills = ['#18181b', '#27272a', '#3f3f46', '#1f232b', '#2e333d', '#14161a'];
  const fill = fills[index % fills.length];
  if (width < 28 || height < 24) return null;
  return (
    <g>
      <rect
        x={x + 1}
        y={y + 1}
        width={Math.max(0, width - 2)}
        height={Math.max(0, height - 2)}
        rx={4}
        fill={fill}
        stroke="rgba(255,255,255,0.22)"
        strokeWidth={1}
      />
      {width > 64 && height > 38 && (
        <>
          <text x={x + 10} y={y + 20} fill="#ffffff" fontSize={11} fontWeight={500}>
            {name}
          </text>
          <text x={x + 10} y={y + 36} fill="#a1a1aa" fontSize={10}>
            {size} runs
          </text>
        </>
      )}
    </g>
  );
};

export const AnalyticsSection: React.FC<AnalyticsSectionProps> = ({
  agents,
  quarantine,
  totalCompletedTasks,
}) => {
  const scatterData = agents.map((a) => ({
    name: a.department.replace(' Management', '').replace(' Development', ''),
    x: a.velocityScore,
    y: a.capabilityScore,
    z: a.tasksCompleted,
  }));

  const radarData = agents.slice(0, 6).map((a) => ({
    subject: a.department.replace(' Management', '').replace(' Development', '').replace(' Research', ''),
    capability: a.capabilityScore,
    velocity: a.velocityScore,
  }));

  const treemapData = agents.map((a) => ({
    name: a.department.replace(' Management', '').replace(' Development', ''),
    size: a.tasksCompleted,
  }));

  const avgIntegrity = Math.round(
    agents.reduce((acc, a) => acc + a.capabilityScore, 0) / Math.max(1, agents.length),
  );
  const blockedCount = quarantine.filter((q) => q.status === 'Quarantined').length;
  const arcPct = Math.max(0, Math.min(100, avgIntegrity - blockedCount * 2));
  const arcRadius = 74;
  const arcCirc = Math.PI * arcRadius;
  const arcDash = (arcPct / 100) * arcCirc;

  return (
    <section aria-labelledby="analytics-heading" className="relative">
      <div className="mb-10 flex flex-col justify-between gap-4 border-b border-white/10 pb-6 md:flex-row md:items-end">
        <div>
          <p className="text-xs tracking-[0.14em] text-zinc-400">04. Starlit Observatory</p>
          <h2
            id="analytics-heading"
            className="font-display-italic mt-2 font-semibold leading-tight text-white"
            style={{ fontSize: 'clamp(2rem, 3.6vw, 3rem)' }}
          >
            Nine instruments of company clarity
          </h2>
        </div>
        <p className="max-w-md text-sm leading-relaxed text-zinc-400">
          Every chart is built as a distinct visual instrument—funnel, star map, treemap, radar web, bullet bars, step line, lollipop tracks, lunar arc gauge, and signal curve.
        </p>
      </div>

      {/* Observatory 3×3 / Responsive Grid */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
        {/* 1. Venture Progression Funnel */}
        <div className="rounded-xl border border-white/12 bg-black/80 p-5">
          <div className="mb-4 flex items-baseline justify-between">
            <h3 className="font-display-italic text-xl font-semibold text-white">Venture Funnel</h3>
            <span className="text-[11px] text-zinc-400">Signal to shipped</span>
          </div>
          <div className="flex flex-col gap-2.5 pt-2">
            {FUNNEL_DATA.map((step) => (
              <div key={step.stage}>
                <div className="mb-1 flex items-center justify-between text-xs">
                  <span className="text-zinc-300">{step.stage}</span>
                  <span className="font-mono text-zinc-100 tabular-nums">{step.value}</span>
                </div>
                <div className="h-3 w-full overflow-hidden rounded-sm bg-zinc-950">
                  <div
                    className="mx-auto h-full rounded-sm bg-gradient-to-r from-zinc-600 via-white to-zinc-600 transition-all duration-300"
                    style={{ width: `${Math.max(12, step.pct)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 2. Agent Constellation Star Map (ScatterChart) */}
        <div className="rounded-xl border border-white/12 bg-black/80 p-5">
          <div className="mb-4 flex items-baseline justify-between">
            <h3 className="font-display-italic text-xl font-semibold text-white">Constellation Star Map</h3>
            <span className="text-[11px] text-zinc-400">Velocity vs capability</span>
          </div>
          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 10, right: 12, bottom: 8, left: -16 }}>
                <CartesianGrid stroke="rgba(255,255,255,0.08)" strokeDasharray="3 3" />
                <XAxis
                  type="number"
                  dataKey="x"
                  domain={[70, 100]}
                  tick={{ fill: '#a1a1aa', fontSize: 10 }}
                  axisLine={{ stroke: 'rgba(255,255,255,0.12)' }}
                />
                <YAxis
                  type="number"
                  dataKey="y"
                  domain={[82, 100]}
                  tick={{ fill: '#a1a1aa', fontSize: 10 }}
                  axisLine={{ stroke: 'rgba(255,255,255,0.12)' }}
                />
                <ZAxis type="number" dataKey="z" range={[60, 260]} />
                <Tooltip
                  cursor={{ stroke: 'rgba(255,255,255,0.22)' }}
                  contentStyle={DARK_TOOLTIP_STYLE}
                  formatter={(value: unknown, key: unknown) => [String(value), key === 'x' ? 'Velocity' : key === 'y' ? 'Capability' : 'Runs']}
                />
                <Scatter data={scatterData} fill="#ffffff" fillOpacity={0.86} />
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 3. Department Capability Treemap */}
        <div className="rounded-xl border border-white/12 bg-black/80 p-5">
          <div className="mb-4 flex items-baseline justify-between">
            <h3 className="font-display-italic text-xl font-semibold text-white">Capability Treemap</h3>
            <span className="text-[11px] text-zinc-400">Output share</span>
          </div>
          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <Treemap
                data={treemapData}
                dataKey="size"
                aspectRatio={4 / 3}
                stroke="rgba(255,255,255,0.14)"
                content={<CustomTreemapCell />}
              />
            </ResponsiveContainer>
          </div>
        </div>

        {/* 4. Polar Star Web Radar */}
        <div className="rounded-xl border border-white/12 bg-black/80 p-5">
          <div className="mb-4 flex items-baseline justify-between">
            <h3 className="font-display-italic text-xl font-semibold text-white">Polar Star Web</h3>
            <span className="text-[11px] text-zinc-400">Balance index</span>
          </div>
          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData}>
                <PolarGrid stroke="rgba(255,255,255,0.14)" />
                <PolarAngleAxis dataKey="subject" tick={{ fill: '#d4d4d8', fontSize: 10 }} />
                <Tooltip contentStyle={DARK_TOOLTIP_STYLE} />
                <Radar
                  name="Capability"
                  dataKey="capability"
                  stroke="#ffffff"
                  fill="#ffffff"
                  fillOpacity={0.2}
                />
                <Radar
                  name="Velocity"
                  dataKey="velocity"
                  stroke="#a1a1aa"
                  fill="#a1a1aa"
                  fillOpacity={0.12}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 5. Horizontal Bullet Bar Strength Spectrum */}
        <div className="rounded-xl border border-white/12 bg-black/80 p-5">
          <div className="mb-4 flex items-baseline justify-between">
            <h3 className="font-display-italic text-xl font-semibold text-white">Strength Spectrum</h3>
            <span className="text-[11px] text-zinc-400">Target vs actual</span>
          </div>
          <div className="flex flex-col gap-3 pt-1">
            {agents.slice(0, 6).map((agent) => (
              <div key={agent.id}>
                <div className="mb-1 flex items-center justify-between text-xs">
                  <span className="truncate text-zinc-300">{agent.department}</span>
                  <span className="font-mono text-zinc-100 tabular-nums">{agent.capabilityScore}%</span>
                </div>
                <div className="relative h-2.5 w-full rounded-sm bg-zinc-900">
                  <div className="absolute inset-y-0 left-0 w-[85%] rounded-sm bg-zinc-800/80" />
                  <div
                    className="absolute inset-y-0.5 left-0 rounded-sm bg-white"
                    style={{ width: `${agent.capabilityScore}%` }}
                  />
                  <span
                    className="absolute -top-0.5 bottom-[-2px] w-[2px] bg-zinc-400"
                    style={{ left: '90%' }}
                    aria-hidden="true"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 6. Step Line Execution Cadence */}
        <div className="rounded-xl border border-white/12 bg-black/80 p-5">
          <div className="mb-4 flex items-baseline justify-between">
            <h3 className="font-display-italic text-xl font-semibold text-white">Step Cadence</h3>
            <span className="text-[11px] text-zinc-400">Weekly throughput</span>
          </div>
          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={STEP_CADENCE_DATA} margin={{ top: 10, right: 8, bottom: 8, left: -18 }}>
                <CartesianGrid stroke="rgba(255,255,255,0.08)" vertical={false} />
                <XAxis dataKey="week" tick={{ fill: '#a1a1aa', fontSize: 10 }} axisLine={{ stroke: 'rgba(255,255,255,0.12)' }} />
                <YAxis tick={{ fill: '#a1a1aa', fontSize: 10 }} axisLine={{ stroke: 'rgba(255,255,255,0.12)' }} />
                <Tooltip contentStyle={DARK_TOOLTIP_STYLE} />
                <Line type="stepAfter" dataKey="executed" name="Executed" stroke="#ffffff" strokeWidth={2} dot={{ r: 2.5, fill: '#fff' }} />
                <Line type="stepAfter" dataKey="protected" name="Audited" stroke="#71717a" strokeWidth={1.6} dot={{ r: 2, fill: '#a1a1aa' }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 7. Lollipop Star-Tip Tracks */}
        <div className="rounded-xl border border-white/12 bg-black/80 p-5">
          <div className="mb-4 flex items-baseline justify-between">
            <h3 className="font-display-italic text-xl font-semibold text-white">Star-Tip Tracks</h3>
            <span className="text-[11px] text-zinc-400">Completed runs</span>
          </div>
          <div className="flex flex-col gap-3.5 pt-2">
            {agents.slice(0, 6).map((agent) => {
              const pct = Math.min(100, Math.round((agent.tasksCompleted / 90) * 100));
              return (
                <div key={agent.id} className="grid grid-cols-[100px_1fr_32px] items-center gap-3 text-xs">
                  <span className="truncate text-zinc-300">{agent.name}</span>
                  <div className="relative flex h-4 items-center">
                    <div className="h-[1px] w-full bg-white/12" />
                    <div
                      className="absolute left-0 h-[1.5px] bg-white/80"
                      style={{ width: `${pct}%` }}
                    />
                    <span
                      className="absolute h-2.5 w-2.5 -translate-x-1/2 rounded-full bg-white shadow-[0_0_8px_rgba(255,255,255,0.85)]"
                      style={{ left: `${pct}%` }}
                    />
                  </div>
                  <span className="text-right font-mono text-zinc-200 tabular-nums">{agent.tasksCompleted}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* 8. Semi-Circular Lunar Arc Gauge */}
        <div className="flex flex-col justify-between rounded-xl border border-white/12 bg-black/80 p-5">
          <div className="flex items-baseline justify-between">
            <h3 className="font-display-italic text-xl font-semibold text-white">Lunar Arc Gauge</h3>
            <span className="text-[11px] text-zinc-400">Operating readiness</span>
          </div>
          <div className="flex flex-col items-center justify-center py-2">
            <svg viewBox="0 0 200 120" className="w-full max-w-[230px]" fill="none" aria-label={`Operating readiness ${arcPct} percent`}>
              <path
                d="M 26 102 A 74 74 0 0 1 174 102"
                stroke="rgba(255,255,255,0.14)"
                strokeWidth="8"
                strokeLinecap="round"
              />
              <path
                d="M 26 102 A 74 74 0 0 1 174 102"
                stroke="#ffffff"
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={`${arcDash} ${arcCirc}`}
              />
              <text x="100" y="88" textAnchor="middle" fill="#ffffff" fontSize="34" fontFamily="Cormorant Garamond, serif" fontStyle="italic" fontWeight="600">
                {arcPct}%
              </text>
              <text x="100" y="108" textAnchor="middle" fill="#a1a1aa" fontSize="10">
                {totalCompletedTasks} completed · {blockedCount} quarantined
              </text>
            </svg>
          </div>
          <p className="border-t border-white/10 pt-3 text-center text-xs text-zinc-400">
            Adjusted dynamically by active security quarantines
          </p>
        </div>

        {/* 9. Executive Signal Curve (AreaChart) */}
        <div className="rounded-xl border border-white/12 bg-black/80 p-5">
          <div className="mb-4 flex items-baseline justify-between">
            <h3 className="font-display-italic text-xl font-semibold text-white">Executive Signal Curve</h3>
            <span className="text-[11px] text-zinc-400">Momentum vs integrity</span>
          </div>
          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={SIGNAL_CURVE_DATA} margin={{ top: 10, right: 8, bottom: 8, left: -18 }}>
                <defs>
                  <linearGradient id="momentumGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ffffff" stopOpacity={0.32} />
                    <stop offset="95%" stopColor="#ffffff" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="rgba(255,255,255,0.08)" vertical={false} />
                <XAxis dataKey="period" tick={{ fill: '#a1a1aa', fontSize: 10 }} axisLine={{ stroke: 'rgba(255,255,255,0.12)' }} />
                <YAxis domain={[50, 100]} tick={{ fill: '#a1a1aa', fontSize: 10 }} axisLine={{ stroke: 'rgba(255,255,255,0.12)' }} />
                <Tooltip contentStyle={DARK_TOOLTIP_STYLE} />
                <Area type="monotone" dataKey="integrity" name="Integrity" stroke="#71717a" strokeWidth={1.5} fill="transparent" />
                <Area type="monotone" dataKey="momentum" name="Momentum" stroke="#ffffff" strokeWidth={2} fill="url(#momentumGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </section>
  );
};
