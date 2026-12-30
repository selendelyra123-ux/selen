import React, { useState } from 'react';
import { ArrowUpRight, CheckCircle2, Plus, X } from 'lucide-react';
import { AgentId, AgentProfile, AgentStatus, AgentTask, DivisionId } from '../types';
import { CommandCoreSymbol, DepartmentSymbol } from './AgentSymbols';

const CEO_PORTRAIT = '/src/assets/images/ai_ceo_portrait_1798521587914.jpg';
const COO_PORTRAIT = '/src/assets/images/ai_coo_portrait_1798521593083.jpg';

interface LeadershipSectionProps {
  companyName: string;
  agents: AgentProfile[];
  tasks: AgentTask[];
  onAssignTask: (agentId: AgentId, title: string, priority: AgentTask['priority']) => void;
  onUpdateAgentStatus: (agentId: AgentId, status: AgentStatus) => void;
  onApproveTask: (taskId: string) => void;
  onOpenBriefing: () => void;
}

const DIVISIONS: { id: DivisionId; title: string; subtitle: string }[] = [
  { id: 'growth', title: 'Growth & Revenue', subtitle: 'Marketing · Sales · Market Research' },
  { id: 'build', title: 'Product & Build', subtitle: 'Product · Web Development · Support' },
  { id: 'command', title: 'Finance & Command', subtitle: 'Finance · Operations · Strategy' },
];

export const LeadershipSection: React.FC<LeadershipSectionProps> = ({
  companyName,
  agents,
  tasks,
  onAssignTask,
  onUpdateAgentStatus,
  onApproveTask,
  onOpenBriefing,
}) => {
  const [selectedAgentId, setSelectedAgentId] = useState<AgentId | null>(null);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskPriority, setNewTaskPriority] = useState<AgentTask['priority']>('High');
  const [ceoImgFailed, setCeoImgFailed] = useState(false);
  const [cooImgFailed, setCooImgFailed] = useState(false);

  const selectedAgent = agents.find((a) => a.id === selectedAgentId) ?? null;
  const selectedTasks = selectedAgent ? tasks.filter((t) => t.agentId === selectedAgent.id) : [];

  const handleTaskSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAgent || !newTaskTitle.trim()) return;
    onAssignTask(selectedAgent.id, newTaskTitle.trim(), newTaskPriority);
    setNewTaskTitle('');
  };

  return (
    <section aria-labelledby="leadership-heading" className="relative">
      {/* Chapter header */}
      <div className="mb-10 flex flex-col justify-between gap-4 border-b border-white/10 pb-6 md:flex-row md:items-end">
        <div>
          <p className="text-xs tracking-[0.14em] text-zinc-400">01. Executive Hierarchy</p>
          <h2
            id="leadership-heading"
            className="font-display-italic mt-2 font-semibold leading-tight text-white"
            style={{ fontSize: 'clamp(2rem, 3.6vw, 3rem)' }}
          >
            Command structure for {companyName}
          </h2>
        </div>
        <p className="max-w-md text-sm leading-relaxed text-zinc-400">
          Realistic portraits anchor only the AI CEO and AI COO. All nine departments operate beneath them through animated symbolic agents.
        </p>
      </div>

      {/* Celestial Executive Triad: AI CEO — Command Core — AI COO */}
      <div className="relative mx-auto max-w-5xl">
        <div className="grid grid-cols-1 items-center gap-6 md:grid-cols-[1fr_auto_1fr]">
          {/* AI CEO Portrait Frame */}
          <article className="group overflow-hidden rounded-xl border border-white/15 bg-black/80">
            <div className="relative aspect-[3/4] max-h-[430px] w-full overflow-hidden bg-zinc-950">
              {!ceoImgFailed ? (
                <img
                  src={CEO_PORTRAIT}
                  alt="Elena Vance, AI Chief Executive Officer"
                  referrerPolicy="no-referrer"
                  onError={() => setCeoImgFailed(true)}
                  className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.03]"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-gradient-to-b from-zinc-900 to-black text-center">
                  <span className="font-display-italic text-4xl text-white/75">Elena Vance</span>
                </div>
              )}
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black via-black/25 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-6">
                <p className="text-xs text-zinc-300">AI CEO · Executive Direction</p>
                <h3 className="font-display-italic mt-1 text-3xl font-semibold text-white">Elena Vance</h3>
                <p className="mt-2 text-xs leading-relaxed text-zinc-300">
                  Sets strategic priorities, reviews board decisions, and leads capital &amp; category narrative.
                </p>
              </div>
            </div>
          </article>

          {/* Orbiting Central Command Core */}
          <div className="flex flex-col items-center justify-center py-2 text-center md:px-4">
            <CommandCoreSymbol size={96} />
            <p className="font-display-italic mt-3 text-lg text-white">Command Core</p>
            <p className="mt-1 text-xs text-zinc-400 tabular-nums">
              {agents.length} departments · {tasks.filter((t) => t.status !== 'Completed').length} active tasks
            </p>
            <button
              type="button"
              onClick={onOpenBriefing}
              className="mt-4 inline-flex items-center gap-1.5 border border-white/25 bg-black px-4 py-2 text-xs font-medium text-white transition-colors hover:border-white hover:bg-white hover:text-black whitespace-nowrap"
            >
              Join Briefing Call
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* AI COO Portrait Frame */}
          <article className="group overflow-hidden rounded-xl border border-white/15 bg-black/80">
            <div className="relative aspect-[3/4] max-h-[430px] w-full overflow-hidden bg-zinc-950">
              {!cooImgFailed ? (
                <img
                  src={COO_PORTRAIT}
                  alt="Tomas Lind, AI Chief Operating Officer"
                  referrerPolicy="no-referrer"
                  onError={() => setCooImgFailed(true)}
                  className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.03]"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-gradient-to-b from-zinc-900 to-black text-center">
                  <span className="font-display-italic text-4xl text-white/75">Tomas Lind</span>
                </div>
              )}
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black via-black/25 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-6">
                <p className="text-xs text-zinc-300">AI COO · Operating Cadence</p>
                <h3 className="font-display-italic mt-1 text-3xl font-semibold text-white">Tomas Lind</h3>
                <p className="mt-2 text-xs leading-relaxed text-zinc-300">
                  Orchestrates nine specialized divisions, enforces delivery SLAs, and routes approvals to you.
                </p>
              </div>
            </div>
          </article>
        </div>

        {/* Constellation Wiring SVG linking executives down into the 3 divisions */}
        <svg
          viewBox="0 0 1000 72"
          className="hidden h-[72px] w-full md:block"
          fill="none"
          aria-hidden="true"
        >
          <path d="M500 0V28" stroke="rgba(255,255,255,0.45)" strokeWidth="1" />
          <path
            d="M210 0C210 38 500 10 500 32M790 0C790 38 500 10 500 32"
            stroke="rgba(255,255,255,0.22)"
            strokeWidth="1"
          />
          <path
            d="M500 32C500 54 166 28 166 72M500 32V72M500 32C500 54 834 28 834 72"
            stroke="rgba(255,255,255,0.34)"
            strokeWidth="1"
            strokeDasharray="4 4"
            className="animate-wire-dash"
          />
          <circle cx="500" cy="32" r="3.5" fill="#fff" />
          <circle cx="166" cy="69" r="2.2" fill="rgba(255,255,255,0.75)" />
          <circle cx="500" cy="69" r="2.2" fill="rgba(255,255,255,0.75)" />
          <circle cx="834" cy="69" r="2.2" fill="rgba(255,255,255,0.75)" />
        </svg>
      </div>

      {/* Three Symmetrical Divisions × 3 Specialized Symbolic AI Agents = 9 Agents */}
      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-3 md:mt-0">
        {DIVISIONS.map((division) => {
          const group = agents.filter((a) => a.division === division.id);
          return (
            <div key={division.id} className="flex flex-col">
              <div className="mb-4 border-b border-white/15 pb-3 text-center">
                <h3 className="font-display-italic text-2xl font-semibold text-white">{division.title}</h3>
                <p className="mt-0.5 text-xs text-zinc-400">{division.subtitle}</p>
              </div>

              <div className="flex flex-col gap-3">
                {group.map((agent) => {
                  const agentTasks = tasks.filter((t) => t.agentId === agent.id);
                  const openCount = agentTasks.filter((t) => t.status !== 'Completed').length;
                  const topTask = agentTasks.find((t) => t.status !== 'Completed') ?? agentTasks[0];
                  return (
                    <button
                      key={agent.id}
                      type="button"
                      onClick={() => setSelectedAgentId(agent.id)}
                      className="group flex flex-col rounded-xl border border-white/12 bg-black/75 p-4 text-left transition-all duration-200 hover:border-white/45 hover:bg-zinc-950/90 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white"
                    >
                      <div className="flex items-start gap-3.5">
                        <DepartmentSymbol agentId={agent.id} size={44} />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-baseline justify-between gap-2">
                            <span className="truncate text-sm font-semibold text-white">
                              {agent.department}
                            </span>
                            <span className="shrink-0 text-xs text-zinc-400 tabular-nums">
                              {agent.status}
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs text-zinc-400">
                            {agent.name} · {agent.role}
                          </p>
                          <p className="mt-2 line-clamp-1 text-xs text-zinc-300">
                            {topTask ? topTask.title : agent.focus}
                          </p>
                        </div>
                      </div>
                      <div className="mt-3 flex items-center justify-between border-t border-white/8 pt-2.5 text-xs text-zinc-400 tabular-nums">
                        <span>
                          {agent.outputMetricLabel}: <strong className="font-medium text-zinc-100">{agent.outputMetricValue}</strong>
                        </span>
                        <span className="whitespace-nowrap text-zinc-300 group-hover:text-white">
                          {openCount} open · Inspect
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Agent Slide-Over Inspector Drawer */}
      {selectedAgent && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={`${selectedAgent.department} agent inspector`}
        >
          <div className="flex h-full w-full max-w-md flex-col border-l border-white/15 bg-black p-6 text-white overflow-y-auto">
            <div className="flex items-start justify-between gap-4 border-b border-white/12 pb-5">
              <div className="flex items-center gap-3.5">
                <DepartmentSymbol agentId={selectedAgent.id} size={48} />
                <div>
                  <h3 className="font-display-italic text-2xl font-semibold text-white">
                    {selectedAgent.department}
                  </h3>
                  <p className="text-xs text-zinc-400">
                    {selectedAgent.name} · {selectedAgent.role}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedAgentId(null)}
                aria-label="Close inspector"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 text-zinc-300 hover:border-white hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-5 text-sm leading-relaxed text-zinc-300">{selectedAgent.focus}</p>

            {/* Working status control */}
            <div className="mt-5">
              <p className="mb-2 text-xs text-zinc-400">Operating Status</p>
              <div className="grid grid-cols-4 gap-1.5 rounded-lg border border-white/12 p-1">
                {(['Active', 'Executing', 'Monitoring', 'Standby'] as AgentStatus[]).map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => onUpdateAgentStatus(selectedAgent.id, status)}
                    className={`rounded-md px-2 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                      selectedAgent.status === status
                        ? 'bg-white text-black'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    {status}
                  </button>
                ))}
              </div>
            </div>

            {/* Assign new task */}
            <form onSubmit={handleTaskSubmit} className="mt-6 border-t border-white/12 pt-5">
              <p className="mb-2 text-xs text-zinc-400">Assign Task to {selectedAgent.name}</p>
              <input
                type="text"
                value={newTaskTitle}
                onChange={(e) => setNewTaskTitle(e.target.value)}
                placeholder="Describe deliverable or directive..."
                className="w-full rounded-lg border border-white/15 bg-zinc-950 px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-white/60 focus:outline-none"
              />
              <div className="mt-3 flex items-center justify-between gap-3">
                <select
                  value={newTaskPriority}
                  onChange={(e) => setNewTaskPriority(e.target.value as AgentTask['priority'])}
                  className="rounded-lg border border-white/15 bg-zinc-950 px-3 py-2 text-xs text-zinc-200 focus:border-white/60 focus:outline-none"
                >
                  <option value="Standard">Standard priority</option>
                  <option value="High">High priority</option>
                  <option value="Critical">Critical priority</option>
                </select>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-white px-4 py-2 text-xs font-semibold text-black transition-opacity hover:opacity-90 whitespace-nowrap"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Assign Task
                </button>
              </div>
            </form>

            {/* Assigned task list */}
            <div className="mt-6 border-t border-white/12 pt-5">
              <p className="mb-3 text-xs text-zinc-400 tabular-nums">
                Assigned Tasks ({selectedTasks.length})
              </p>
              <div className="flex flex-col gap-3">
                {selectedTasks.map((task) => (
                  <div
                    key={task.id}
                    className="rounded-lg border border-white/12 bg-zinc-950/70 p-3.5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-sm text-zinc-100">{task.title}</p>
                    </div>
                    <div className="mt-2 flex items-center justify-between text-xs text-zinc-400 tabular-nums">
                      <span>
                        {task.status} · {task.priority} · {task.dueLabel}
                      </span>
                      {task.status !== 'Completed' && (
                        <button
                          type="button"
                          onClick={() => onApproveTask(task.id)}
                          className="inline-flex items-center gap-1 text-zinc-200 hover:text-white whitespace-nowrap"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Complete
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
