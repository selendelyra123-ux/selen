import React, { useMemo, useState } from 'react';
import { Plus, Search } from 'lucide-react';
import { ActivityCategory, ActivityEvent, AgentId, AgentProfile, AgentTask } from '../types';

interface ActivitySectionProps {
  agents: AgentProfile[];
  activity: ActivityEvent[];
  onAssignTask: (agentId: AgentId, title: string, priority: AgentTask['priority']) => void;
}

const FILTER_TABS: { id: ActivityCategory | 'all'; label: string }[] = [
  { id: 'all', label: 'All Events' },
  { id: 'security', label: 'Security' },
  { id: 'agent', label: 'Agents' },
  { id: 'approval', label: 'Approvals' },
  { id: 'task', label: 'Tasks' },
  { id: 'briefing', label: 'Briefings' },
];

export const ActivitySection: React.FC<ActivitySectionProps> = ({
  agents,
  activity,
  onAssignTask,
}) => {
  const [filter, setFilter] = useState<ActivityCategory | 'all'>('all');
  const [search, setSearch] = useState('');
  const [quickTitle, setQuickTitle] = useState('');
  const [quickAgent, setQuickAgent] = useState<AgentId>('strategy');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activity.filter((event) => {
      if (filter !== 'all' && event.category !== filter) return false;
      if (!q) return true;
      return (
        event.title.toLowerCase().includes(q) ||
        event.detail.toLowerCase().includes(q) ||
        event.actor.toLowerCase().includes(q)
      );
    });
  }, [activity, filter, search]);

  const handleQuickAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickTitle.trim()) return;
    onAssignTask(quickAgent, quickTitle.trim(), 'High');
    setQuickTitle('');
  };

  return (
    <section aria-labelledby="activity-heading" className="relative">
      <div className="mb-8 flex flex-col justify-between gap-4 border-b border-white/10 pb-6 md:flex-row md:items-end">
        <div>
          <p className="text-xs tracking-[0.14em] text-zinc-400">05. Live Record</p>
          <h2
            id="activity-heading"
            className="font-display-italic mt-2 font-semibold leading-tight text-white"
            style={{ fontSize: 'clamp(2rem, 3.6vw, 3rem)' }}
          >
            Live company activity
          </h2>
        </div>
        <p className="max-w-md text-sm leading-relaxed text-zinc-400">
          Chronological ledger across all AI departments, executive approvals, security scans, quarantined threats, and briefing calls.
        </p>
      </div>

      {/* Quick task dispatch bar */}
      <form
        onSubmit={handleQuickAdd}
        className="mb-6 flex flex-col gap-3 rounded-xl border border-white/12 bg-black/80 p-4 sm:flex-row sm:items-center"
      >
        <select
          aria-label="Select department agent"
          value={quickAgent}
          onChange={(e) => setQuickAgent(e.target.value as AgentId)}
          className="rounded-lg border border-white/15 bg-zinc-950 px-3 py-2 text-xs text-zinc-200 focus:border-white/50 focus:outline-none sm:w-48"
        >
          {agents.map((a) => (
            <option key={a.id} value={a.id}>
              {a.department} ({a.name})
            </option>
          ))}
        </select>
        <input
          type="text"
          value={quickTitle}
          onChange={(e) => setQuickTitle(e.target.value)}
          placeholder="Dispatch a new task into the live company feed..."
          className="flex-1 rounded-lg border border-white/15 bg-zinc-950 px-3.5 py-2 text-sm text-white placeholder:text-zinc-500 focus:border-white/50 focus:outline-none"
        />
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-white px-4 py-2 text-xs font-semibold text-black transition-opacity hover:opacity-90 whitespace-nowrap"
        >
          <Plus className="h-3.5 w-3.5" />
          Dispatch Task
        </button>
      </form>

      {/* Filter tabs + search */}
      <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex flex-wrap gap-1.5">
          {FILTER_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                filter === tab.id ? 'bg-white text-black' : 'bg-zinc-950 text-zinc-400 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter activity..."
            className="w-full rounded-lg border border-white/15 bg-zinc-950 py-1.5 pl-8 pr-3 text-xs text-white placeholder:text-zinc-500 focus:border-white/50 focus:outline-none"
          />
        </div>
      </div>

      {/* Clean unboxed feed rows separated by hairlines */}
      <div className="divide-y divide-white/10 rounded-xl border border-white/12 bg-black/75 px-5">
        {filtered.length === 0 ? (
          <p className="py-12 text-center text-sm text-zinc-500">
            No activity events match the current filter.
          </p>
        ) : (
          filtered.map((event) => (
            <article key={event.id} className="flex flex-col justify-between gap-2 py-4 sm:flex-row sm:items-start">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2 text-xs text-zinc-400">
                  <span className="font-medium text-zinc-200">{event.actor}</span>
                  <span aria-hidden="true">·</span>
                  <span>{event.actorRole}</span>
                  <span aria-hidden="true">·</span>
                  <span className="capitalize">{event.category}</span>
                </div>
                <h3 className="mt-1 text-sm font-medium text-white">{event.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-zinc-400">{event.detail}</p>
              </div>
              <div className="shrink-0 text-left sm:text-right">
                <p className="font-mono text-xs text-zinc-400 tabular-nums">{event.timestamp}</p>
                {event.outcome && <p className="mt-0.5 text-xs text-zinc-200">{event.outcome}</p>}
              </div>
            </article>
          ))
        )}
      </div>
    </section>
  );
};
