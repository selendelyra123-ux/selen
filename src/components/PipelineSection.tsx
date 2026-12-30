import React, { useState } from 'react';
import { Check, Database, GitBranch, ShieldCheck } from 'lucide-react';
import { EXECUTION_HEATMAP } from '../data/seed';
import { AgentId, AgentProfile, AgentTask } from '../types';
import { DepartmentSymbol } from './AgentSymbols';

interface PipelineSectionProps {
  companyName: string;
  agents: AgentProfile[];
  tasks: AgentTask[];
  quarantineCount: number;
  onApproveTask: (taskId: string) => void;
  onNavigateSecurity: () => void;
}

export const PipelineSection: React.FC<PipelineSectionProps> = ({
  companyName,
  agents,
  tasks,
  quarantineCount,
  onApproveTask,
  onNavigateSecurity,
}) => {
  const [selectedAgentId, setSelectedAgentId] = useState<AgentId | 'all'>('all');
  const [selectedDay, setSelectedDay] = useState(EXECUTION_HEATMAP[34]);

  const pendingApprovals = tasks.filter((t) => t.status === 'Awaiting Approval');
  const executionQueue = tasks.filter((t) =>
    selectedAgentId === 'all' ? t.status !== 'Completed' : t.agentId === selectedAgentId,
  );

  const heatColor = (intensity: number) => {
    if (intensity === 0) return 'bg-zinc-950 border-white/8';
    if (intensity === 1) return 'bg-zinc-900 border-white/15';
    if (intensity === 2) return 'bg-zinc-700/75 border-white/25';
    if (intensity === 3) return 'bg-zinc-300/80 border-white/45';
    return 'bg-white border-white';
  };

  return (
    <section aria-labelledby="pipeline-heading" className="relative">
      <div className="mb-10 flex flex-col justify-between gap-4 border-b border-white/10 pb-6 md:flex-row md:items-end">
        <div>
          <p className="text-xs tracking-[0.14em] text-zinc-400">02. Wired Architecture</p>
          <h2
            id="pipeline-heading"
            className="font-display-italic mt-2 font-semibold leading-tight text-white"
            style={{ fontSize: 'clamp(2rem, 3.6vw, 3rem)' }}
          >
            Multi-agent execution pipeline
          </h2>
        </div>
        <p className="max-w-md text-sm leading-relaxed text-zinc-400">
          Every company directive flows from verified memory through executive orchestration, all nine agents, and a security-checked approval gate.
        </p>
      </div>

      {/* Tier 1: Brand Memory DB -> Security Screen -> Master Orchestrator */}
      <div className="grid grid-cols-1 items-stretch gap-4 lg:grid-cols-[1fr_auto_1fr_auto_1fr]">
        <div className="flex flex-col justify-between rounded-xl border border-white/14 bg-black/80 p-5">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Input Layer</span>
            <Database className="h-4 w-4 text-white/80" strokeWidth={1.5} />
          </div>
          <h3 className="font-display-italic mt-3 text-2xl font-semibold text-white">Company Memory</h3>
          <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
            Verified context for {companyName}: brand rules, financial ledgers, specs, and approved datasets.
          </p>
          <p className="mt-4 border-t border-white/10 pt-3 text-xs text-zinc-300 tabular-nums">
            9 departments connected · Live sync
          </p>
        </div>

        <div className="hidden items-center justify-center lg:flex" aria-hidden="true">
          <svg width="44" height="24" viewBox="0 0 44 24" fill="none">
            <path d="M0 12H40" stroke="rgba(255,255,255,0.45)" strokeWidth="1" strokeDasharray="3 3" className="animate-wire-dash" />
            <path d="M35 7L41 12L35 17" stroke="rgba(255,255,255,0.75)" strokeWidth="1" />
          </svg>
        </div>

        <button
          type="button"
          onClick={onNavigateSecurity}
          className="flex flex-col justify-between rounded-xl border border-white/24 bg-black/80 p-5 text-left transition-colors hover:border-white/65 hover:bg-zinc-950/90"
        >
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Integrity Gate</span>
            <ShieldCheck className="h-4 w-4 text-white/90" strokeWidth={1.5} />
          </div>
          <h3 className="font-display-italic mt-3 text-2xl font-semibold text-white">Security Filter</h3>
          <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
            Sentinel and Aegis inspect incoming inputs for fake records and malicious payloads before orchestration.
          </p>
          <p className="mt-4 border-t border-white/10 pt-3 text-xs text-zinc-200 tabular-nums">
            {quarantineCount} quarantined · Open Shield
          </p>
        </button>

        <div className="hidden items-center justify-center lg:flex" aria-hidden="true">
          <svg width="44" height="24" viewBox="0 0 44 24" fill="none">
            <path d="M0 12H40" stroke="rgba(255,255,255,0.45)" strokeWidth="1" strokeDasharray="3 3" className="animate-wire-dash" />
            <path d="M35 7L41 12L35 17" stroke="rgba(255,255,255,0.75)" strokeWidth="1" />
          </svg>
        </div>

        <div className="flex flex-col justify-between rounded-xl border border-white/14 bg-black/80 p-5">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Master Orchestrator</span>
            <GitBranch className="h-4 w-4 text-white/80" strokeWidth={1.5} />
          </div>
          <h3 className="font-display-italic mt-3 text-2xl font-semibold text-white">AI CEO &amp; COO</h3>
          <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
            Elena Vance sets direction while Tomas Lind dispatches scoped deliverables across all nine agent nodes.
          </p>
          <p className="mt-4 border-t border-white/10 pt-3 text-xs text-zinc-300 tabular-nums">
            {pendingApprovals.length} awaiting founder approval
          </p>
        </div>
      </div>

      {/* Vertical Wired Connector */}
      <svg viewBox="0 0 1000 44" className="hidden h-[44px] w-full md:block" fill="none" aria-hidden="true">
        <path
          d="M500 0V22M80 22H920M166 22V44M333 22V44M500 22V44M667 22V44M834 22V44"
          stroke="rgba(255,255,255,0.28)"
          strokeWidth="1"
          strokeDasharray="3 4"
          className="animate-wire-dash"
        />
        <circle cx="500" cy="22" r="3" fill="#ffffff" />
      </svg>

      {/* Tier 2: Wired 9 Department Nodes */}
      <div className="mt-4 md:mt-0 rounded-xl border border-white/12 bg-black/70 p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-zinc-400">Select a node to filter the execution queue</p>
          {selectedAgentId !== 'all' && (
            <button
              type="button"
              onClick={() => setSelectedAgentId('all')}
              className="text-xs text-zinc-200 underline underline-offset-4 hover:text-white"
            >
              Show all 9 departments
            </button>
          )}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-9">
          {agents.map((agent) => {
            const active = selectedAgentId === agent.id;
            return (
              <button
                key={agent.id}
                type="button"
                onClick={() => setSelectedAgentId(active ? 'all' : agent.id)}
                className={`flex flex-col items-center rounded-lg border px-2.5 py-3.5 text-center transition-all duration-150 ${
                  active
                    ? 'border-white bg-white/10 text-white'
                    : 'border-white/12 bg-black/60 text-zinc-300 hover:border-white/40 hover:text-white'
                }`}
              >
                <DepartmentSymbol agentId={agent.id} size={34} />
                <span className="mt-2 w-full truncate text-[11px] font-medium">
                  {agent.department.replace(' Management', '').replace(' Development', '').replace(' Support', '')}
                </span>
                <span className="mt-0.5 text-[11px] text-zinc-400 tabular-nums">{agent.velocityScore}%</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Tier 3: Approval Gate + Execution Queue + 35-Day Heatmap */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[1.25fr_1fr]">
        {/* Approval Gate & Execution Queue */}
        <div className="rounded-xl border border-white/12 bg-black/75 p-5">
          <div className="mb-4 flex items-center justify-between border-b border-white/10 pb-3">
            <div>
              <h3 className="font-display-italic text-2xl font-semibold text-white">
                Approval Gate &amp; Queue
              </h3>
              <p className="text-xs text-zinc-400 tabular-nums">
                {executionQueue.length} items shown
                {selectedAgentId !== 'all' ? ' · filtered by node' : ''}
              </p>
            </div>
            <span className="text-xs text-zinc-300 tabular-nums">
              {pendingApprovals.length} waiting
            </span>
          </div>

          <div className="divide-y divide-white/8">
            {executionQueue.length === 0 ? (
              <p className="py-6 text-center text-sm text-zinc-400">
                No active tasks in this department queue.
              </p>
            ) : (
              executionQueue.map((task) => {
                const owner = agents.find((a) => a.id === task.agentId);
                return (
                  <div key={task.id} className="flex flex-col gap-2 py-3.5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <p className="truncate text-sm text-zinc-100">{task.title}</p>
                      <p className="mt-0.5 text-xs text-zinc-400 tabular-nums">
                        {owner?.department ?? task.agentId} · {task.status} · {task.priority} · {task.dueLabel}
                      </p>
                    </div>
                    {task.status !== 'Completed' && (
                      <button
                        type="button"
                        onClick={() => onApproveTask(task.id)}
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-white/25 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:border-white hover:bg-white hover:text-black whitespace-nowrap"
                      >
                        <Check className="h-3.5 w-3.5" />
                        {task.status === 'Awaiting Approval' ? 'Approve' : 'Mark Done'}
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* 35-Day Execution Heatmap */}
        <div className="flex flex-col justify-between rounded-xl border border-white/12 bg-black/75 p-5">
          <div>
            <div className="mb-4 flex items-center justify-between border-b border-white/10 pb-3">
              <div>
                <h3 className="font-display-italic text-2xl font-semibold text-white">
                  35-Day Execution Heatmap
                </h3>
                <p className="text-xs text-zinc-400">Daily autonomous output intensity</p>
              </div>
              <span className="font-mono text-xs text-zinc-300 tabular-nums">
                {EXECUTION_HEATMAP.reduce((sum, d) => sum + d.tasks, 0)} runs
              </span>
            </div>

            <div className="grid grid-cols-7 gap-2">
              {EXECUTION_HEATMAP.map((cell) => {
                const isSelected = selectedDay.day === cell.day;
                return (
                  <button
                    key={cell.day}
                    type="button"
                    onClick={() => setSelectedDay(cell)}
                    aria-label={`${cell.label}: ${cell.tasks} completed agent runs`}
                    className={`aspect-square rounded border transition-transform duration-150 hover:scale-105 ${heatColor(cell.intensity)} ${
                      isSelected ? 'ring-1 ring-white ring-offset-2 ring-offset-black' : ''
                    }`}
                  />
                );
              })}
            </div>
          </div>

          <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4 text-xs">
            <span className="text-zinc-300 tabular-nums">
              {selectedDay.label} · <strong className="font-medium text-white">{selectedDay.tasks} runs</strong> completed
            </span>
            <div className="flex items-center gap-1.5 text-zinc-400">
              <span>Low</span>
              <span className="h-2.5 w-2.5 rounded-sm bg-zinc-900 border border-white/15" />
              <span className="h-2.5 w-2.5 rounded-sm bg-zinc-700/75" />
              <span className="h-2.5 w-2.5 rounded-sm bg-zinc-300/80" />
              <span className="h-2.5 w-2.5 rounded-sm bg-white" />
              <span>Peak</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
