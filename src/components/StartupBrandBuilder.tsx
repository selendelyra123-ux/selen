import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Download,
  Globe,
  Loader2,
  Monitor,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { AgentId, AgentTask, StartupMilestone } from '../types';
import { DepartmentSymbol } from './AgentSymbols';

interface DiscoveryQuestion {
  id: string;
  agentId: AgentId;
  agentName: string;
  question: string;
  placeholder: string;
}

interface GeneratedPlan {
  brandName: string;
  tagline: string;
  executiveSummary: string;
  growthSteps: string[];
  websiteBlueprint: {
    heroTitle: string;
    heroSubtitle: string;
    sections: string[];
    callToAction: string;
  };
  assignedTasks: {
    agentId: AgentId;
    title: string;
    priority: AgentTask['priority'];
    why: string;
  }[];
  milestones: {
    phase: StartupMilestone['phase'];
    title: string;
  }[];
  securityNote: string;
}

interface StartupBrandBuilderProps {
  companyName: string;
  onApplyPlan: (plan: {
    brandName: string;
    summary: string;
    goals: string[];
    tasks: { agentId: AgentId; title: string; priority: AgentTask['priority'] }[];
    milestones: { phase: StartupMilestone['phase']; title: string }[];
  }) => void;
  onOpenBriefing: () => void;
  onViewTasks: () => void;
}

const STARTER_IDEAS = [
  'Homemade organic spice & snack food brand',
  'Eco-friendly streetwear clothing label',
  'Cloud kitchen delivering healthy office lunches',
  'SaaS tool helping small shops manage orders',
];

const REQUIREMENT_OPTIONS = [
  'Increase Revenue & Sales',
  'Build My Website',
  'Make Brand Popular (Marketing)',
  'Market & Competitor Research',
  'Product & Launch Roadmap',
  'Protect Customer & Brand Data',
];

export const StartupBrandBuilder: React.FC<StartupBrandBuilderProps> = ({
  companyName,
  onApplyPlan,
  onOpenBriefing,
  onViewTasks,
}) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [idea, setIdea] = useState('');
  const [category, setCategory] = useState('');
  const [introMessage, setIntroMessage] = useState('');
  const [questions, setQuestions] = useState<DiscoveryQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [requirements, setRequirements] = useState<string[]>([
    'Increase Revenue & Sales',
    'Build My Website',
    'Make Brand Popular (Marketing)',
  ]);
  const [extraNotes, setExtraNotes] = useState('');
  const [plan, setPlan] = useState<GeneratedPlan | null>(null);
  const [applied, setApplied] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [websiteHtml, setWebsiteHtml] = useState<string | null>(null);
  const [buildingSite, setBuildingSite] = useState(false);
  const [siteError, setSiteError] = useState<string | null>(null);
  const [previewMode, setPreviewMode] = useState<'desktop' | 'mobile'>('desktop');

  const toggleRequirement = (label: string) => {
    setRequirements((prev) =>
      prev.includes(label) ? prev.filter((item) => item !== label) : [...prev, label],
    );
  };

  const handleAskQuestions = async (customIdea?: string) => {
    const cleanIdea = (customIdea ?? idea).trim();
    if (!cleanIdea) {
      setError('Tell your AI team what kind of brand or product you want to build.');
      return;
    }
    if (customIdea) setIdea(customIdea);
    setLoading(true);
    setError(null);
    setApplied(false);

    try {
      const resp = await fetch('/api/startup/brand-builder', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phase: 'questions',
          idea: cleanIdea,
          companyName,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setError(data?.error || 'Could not reach your AI startup team.');
        return;
      }
      setCategory(String(data.category || 'Startup Venture'));
      setIntroMessage(String(data.introMessage || ''));
      setQuestions(Array.isArray(data.questions) ? data.questions : []);
      setAnswers({});
      setStep(2);
    } catch {
      setError('Connection failed while contacting the AI team. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleBuildPlan = async () => {
    setLoading(true);
    setError(null);

    try {
      const formattedAnswers = questions.map((q) => ({
        question: q.question,
        answer: (answers[q.id] || '').trim() || 'Not specified yet — recommend the best option.',
      }));

      const resp = await fetch('/api/startup/brand-builder', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phase: 'build',
          idea: idea.trim(),
          companyName,
          answers: formattedAnswers,
          requirements,
          extraNotes: extraNotes.trim(),
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setError(data?.error || 'Could not generate your brand launch plan.');
        return;
      }
      setPlan(data as GeneratedPlan);
      setStep(3);
    } catch {
      setError('Connection failed while building your plan. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleApplyToWorkspace = () => {
    if (!plan) return;
    onApplyPlan({
      brandName: plan.brandName || companyName,
      summary: plan.executiveSummary,
      goals: plan.growthSteps.slice(0, 3),
      tasks: plan.assignedTasks.map((t) => ({
        agentId: t.agentId,
        title: t.title,
        priority: t.priority,
      })),
      milestones: plan.milestones.map((m) => ({
        phase: m.phase,
        title: m.title,
      })),
    });
    setApplied(true);
  };

  const handleBuildWebsite = async () => {
    if (!plan) return;
    setBuildingSite(true);
    setSiteError(null);
    try {
      const formattedAnswers = questions.map((q) => ({
        question: q.question,
        answer: (answers[q.id] || '').trim() || 'Not specified',
      }));
      const resp = await fetch('/api/startup/build-website', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          brandName: plan.brandName || companyName,
          tagline: plan.tagline,
          summary: plan.executiveSummary,
          heroTitle: plan.websiteBlueprint.heroTitle,
          heroSubtitle: plan.websiteBlueprint.heroSubtitle,
          sections: plan.websiteBlueprint.sections,
          callToAction: plan.websiteBlueprint.callToAction,
          answers: formattedAnswers,
        }),
      });
      const data = await resp.json();
      if (!resp.ok || !data?.html) {
        setSiteError(data?.error || 'Could not generate the live website preview. Please try again.');
        return;
      }
      setWebsiteHtml(String(data.html));
    } catch {
      setSiteError('Connection failed while building your website. Please try again.');
    } finally {
      setBuildingSite(false);
    }
  };

  const handleDownloadWebsite = () => {
    if (!websiteHtml || !plan) return;
    const safeBrand = (plan.brandName || 'brand')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'brand';
    const blob = new Blob([websiteHtml], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${safeBrand}-website.html`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleReset = () => {
    setStep(1);
    setIdea('');
    setCategory('');
    setIntroMessage('');
    setQuestions([]);
    setAnswers({});
    setExtraNotes('');
    setPlan(null);
    setApplied(false);
    setError(null);
    setWebsiteHtml(null);
    setSiteError(null);
    setPreviewMode('desktop');
  };

  return (
    <div className="mb-10 rounded-2xl border border-sky-300/35 bg-black/82 p-6 shadow-[0_0_40px_rgba(56,189,248,0.08)] backdrop-blur-xl">
      {/* Header & Simple 3-Step Indicator */}
      <div className="flex flex-col justify-between gap-4 border-b border-white/12 pb-5 md:flex-row md:items-center">
        <div>
          <p className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-sky-300">
            Guided Startup Brand Builder
          </p>
          <h2 className="font-display-italic text-crystal-shine mt-1 text-2xl font-bold sm:text-3xl">
            Tell your AI team what to build
          </h2>
          <p className="mt-1 text-xs text-zinc-300 sm:text-sm">
            Describe your brand (for example a food brand). Your AI employees ask smart questions, learn your goals, and build your launch plan &amp; tasks.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {[
            [1, '1. Brand Idea'],
            [2, '2. Team Q&A'],
            [3, '3. Build Plan'],
          ].map(([num, label]) => {
            const active = step === num;
            const done = step > (num as number);
            return (
              <span
                key={String(num)}
                className={`rounded-lg border px-2.5 py-1.5 font-mono text-[11px] font-semibold whitespace-nowrap ${
                  active
                    ? 'border-white bg-white text-black'
                    : done
                    ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-300'
                    : 'border-white/15 bg-black/60 text-zinc-400'
                }`}
              >
                {label}
              </span>
            );
          })}
        </div>
      </div>

      {error && (
        <div className="mt-4 flex items-center gap-2 rounded-lg border border-rose-400/40 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-200">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* STEP 1 — Describe What You Want to Build */}
      {step === 1 && (
        <div className="mt-6 space-y-5">
          <div>
            <label htmlFor="brand-idea-input" className="block text-xs font-semibold text-white">
              What brand or product do you want to build?
            </label>
            <textarea
              id="brand-idea-input"
              rows={3}
              value={idea}
              onChange={(e) => setIdea(e.target.value)}
              placeholder="Example: I want to build a homemade food brand that makes fresh traditional snacks and spice mixes..."
              className="mt-2 w-full rounded-xl border border-white/20 bg-zinc-950/90 px-4 py-3 text-sm text-white placeholder:text-zinc-500 focus:border-sky-300 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-medium text-zinc-400">Quick examples:</span>
            {STARTER_IDEAS.map((sample) => (
              <button
                key={sample}
                type="button"
                onClick={() => handleAskQuestions(sample)}
                disabled={loading}
                className="rounded-lg border border-white/18 bg-zinc-950/80 px-3 py-1.5 text-xs text-zinc-200 transition-colors hover:border-sky-300/70 hover:text-white disabled:opacity-50"
              >
                {sample}
              </button>
            ))}
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              disabled={loading || !idea.trim()}
              onClick={() => handleAskQuestions()}
              className="inline-flex items-center gap-2 rounded-lg bg-white px-5 py-2.5 text-xs font-bold text-black transition-opacity hover:opacity-90 disabled:opacity-45"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  AI Team is preparing questions...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Ask Me About My Brand
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* STEP 2 — Answer AI Employees' Questions + Choose Requirements */}
      {step === 2 && (
        <div className="mt-6 space-y-6">
          <div className="rounded-xl border border-white/15 bg-zinc-950/70 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                {category}
              </span>
              <span className="text-[11px] text-zinc-400">Idea: {idea.slice(0, 80)}</span>
            </div>
            {introMessage && <p className="mt-2 text-sm text-zinc-100">{introMessage}</p>}
          </div>

          {/* 4 Tailored Questions from AI Employees */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {questions.map((q) => (
              <div
                key={q.id}
                className="rounded-xl border border-white/15 bg-zinc-950/80 p-4 transition-colors focus-within:border-sky-300/70"
              >
                <div className="mb-2 flex items-center gap-2.5">
                  <DepartmentSymbol agentId={q.agentId} size={28} />
                  <div>
                    <p className="text-xs font-bold text-white">{q.agentName}</p>
                    <p className="font-mono text-[10px] uppercase text-sky-300">{q.agentId} agent</p>
                  </div>
                </div>
                <label htmlFor={`q-${q.id}`} className="block text-xs font-medium leading-relaxed text-zinc-100">
                  {q.question}
                </label>
                <input
                  id={`q-${q.id}`}
                  type="text"
                  value={answers[q.id] || ''}
                  onChange={(e) =>
                    setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))
                  }
                  placeholder={q.placeholder}
                  className="mt-2.5 w-full rounded-lg border border-white/15 bg-black px-3 py-2 text-xs text-white placeholder:text-zinc-500 focus:border-sky-300 focus:outline-none"
                />
              </div>
            ))}
          </div>

          {/* Owner Requirements Selection */}
          <div className="rounded-xl border border-white/15 bg-zinc-950/70 p-4">
            <p className="text-xs font-bold text-white">What do you want your AI employees to do now?</p>
            <p className="mt-0.5 text-[11px] text-zinc-400">Select all goals you need — we will assign the right AI employees automatically.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {REQUIREMENT_OPTIONS.map((opt) => {
                const selected = requirements.includes(opt);
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => toggleRequirement(opt)}
                    className={`rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                      selected
                        ? 'border-emerald-300 bg-emerald-400/20 text-emerald-100'
                        : 'border-white/15 bg-black text-zinc-300 hover:border-white/40 hover:text-white'
                    }`}
                  >
                    {selected ? '✓ ' : '+ '}
                    {opt}
                  </button>
                );
              })}
            </div>

            <div className="mt-4">
              <label htmlFor="extra-notes" className="block text-[11px] font-medium text-zinc-300">
                Any extra details? (optional)
              </label>
              <input
                id="extra-notes"
                type="text"
                value={extraNotes}
                onChange={(e) => setExtraNotes(e.target.value)}
                placeholder="Example: Focus on Instagram reels, fast city delivery, and online payments..."
                className="mt-1.5 w-full rounded-lg border border-white/15 bg-black px-3 py-2 text-xs text-white placeholder:text-zinc-500 focus:border-sky-300 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/25 bg-black px-4 py-2 text-xs font-semibold text-white hover:border-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back
            </button>
            <button
              type="button"
              disabled={loading || requirements.length === 0}
              onClick={handleBuildPlan}
              className="inline-flex items-center gap-2 rounded-lg bg-white px-5 py-2.5 text-xs font-bold text-black transition-opacity hover:opacity-90 disabled:opacity-45"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Building Plan &amp; Tasks...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Build Plan &amp; Assign AI Employees
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* STEP 3 — Generated Plan + One-Click Assign to Real Team */}
      {step === 3 && plan && (
        <div className="mt-6 space-y-5">
          <div className="rounded-xl border border-white/20 bg-zinc-950/85 p-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-sky-300">
                  Ready to Launch
                </p>
                <h3 className="font-display-italic text-crystal-shine mt-1 text-3xl font-bold">
                  {plan.brandName}
                </h3>
                {plan.tagline && <p className="mt-1 text-sm font-medium text-emerald-200">{plan.tagline}</p>}
              </div>

              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-black px-3 py-1.5 text-xs font-medium text-zinc-200 hover:border-white hover:text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                New Brand
              </button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-zinc-200 sm:text-sm">{plan.executiveSummary}</p>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {/* Popularity & Revenue Plan */}
            <div className="rounded-xl border border-emerald-300/30 bg-zinc-950/75 p-4">
              <div className="mb-3 flex items-center gap-2 text-emerald-300">
                <TrendingUp className="h-4 w-4" />
                <h4 className="text-sm font-bold text-white">How to Make It Popular &amp; Grow Revenue</h4>
              </div>
              <ol className="space-y-2.5 text-xs leading-relaxed text-zinc-200">
                {plan.growthSteps.map((s, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <span className="font-mono text-[11px] font-bold text-emerald-300 shrink-0">
                      0{idx + 1}
                    </span>
                    <span>{s}</span>
                  </li>
                ))}
              </ol>
            </div>

            {/* Website Blueprint */}
            <div className="rounded-xl border border-sky-300/30 bg-zinc-950/75 p-4 flex flex-col">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-sky-300">
                <div className="flex items-center gap-2">
                  <Globe className="h-4 w-4" />
                  <h4 className="text-sm font-bold text-white">Website Blueprint (Altair · Web Dev)</h4>
                </div>
                <button
                  type="button"
                  disabled={buildingSite}
                  onClick={handleBuildWebsite}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-sky-300 px-3 py-1.5 text-[11px] font-bold text-black transition-opacity hover:opacity-90 disabled:opacity-50"
                >
                  {buildingSite ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Building Website...
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-3.5 w-3.5" />
                      {websiteHtml ? 'Rebuild Live Website' : 'Build Live Website'}
                    </>
                  )}
                </button>
              </div>
              <div className="rounded-lg border border-white/12 bg-black/70 p-3 flex-1">
                <p className="text-sm font-bold text-white">{plan.websiteBlueprint.heroTitle}</p>
                <p className="mt-1 text-xs text-zinc-300">{plan.websiteBlueprint.heroSubtitle}</p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {plan.websiteBlueprint.sections.map((sec) => (
                    <span
                      key={sec}
                      className="rounded border border-white/15 bg-zinc-900 px-2 py-1 text-[11px] text-zinc-200"
                    >
                      {sec}
                    </span>
                  ))}
                </div>
                {plan.websiteBlueprint.callToAction && (
                  <p className="mt-3 text-[11px] font-semibold text-sky-300">
                    Primary Button: {plan.websiteBlueprint.callToAction}
                  </p>
                )}
              </div>
              {siteError && (
                <div className="mt-3 flex items-center gap-2 rounded-lg border border-rose-400/40 bg-rose-500/10 px-3 py-2 text-[11px] text-rose-200">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  <span>{siteError}</span>
                </div>
              )}
            </div>
          </div>

          {/* Live Generated Website Preview */}
          {websiteHtml && (
            <div className="rounded-xl border border-sky-300/45 bg-zinc-950/90 p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-sky-300">
                    Live Preview · Built by Altair
                  </p>
                  <h4 className="text-sm font-bold text-white">{plan.brandName} Website</h4>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex rounded-lg border border-white/15 bg-black p-0.5">
                    <button
                      type="button"
                      onClick={() => setPreviewMode('desktop')}
                      className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
                        previewMode === 'desktop' ? 'bg-white text-black' : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      <Monitor className="h-3 w-3" />
                      Desktop
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewMode('mobile')}
                      className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
                        previewMode === 'mobile' ? 'bg-white text-black' : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      <Smartphone className="h-3 w-3" />
                      Mobile
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={handleDownloadWebsite}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300/50 bg-emerald-500/15 px-3 py-1.5 text-[11px] font-semibold text-emerald-100 hover:bg-emerald-500/25"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download index.html
                  </button>
                </div>
              </div>
              <div className="flex justify-center rounded-xl border border-white/12 bg-black/70 p-2">
                <iframe
                  title={`${plan.brandName} Live Preview`}
                  srcDoc={websiteHtml}
                  sandbox="allow-scripts"
                  className={`h-[460px] rounded-lg border border-white/20 bg-white transition-all duration-300 ${
                    previewMode === 'mobile' ? 'w-[375px] max-w-full' : 'w-full'
                  }`}
                />
              </div>
            </div>
          )}

          {/* Assigned Tasks for Real AI Employees */}
          <div className="rounded-xl border border-white/15 bg-zinc-950/75 p-4">
            <h4 className="mb-3 text-sm font-bold text-white">
              Tasks Ready to Assign to Your AI Employees ({plan.assignedTasks.length})
            </h4>
            <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
              {plan.assignedTasks.map((task, idx) => (
                <div
                  key={idx}
                  className="flex items-start gap-3 rounded-lg border border-white/12 bg-black/70 p-3"
                >
                  <DepartmentSymbol agentId={task.agentId} size={32} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[10px] font-bold uppercase text-sky-300">
                        {task.agentId}
                      </span>
                      <span
                        className={`font-mono text-[10px] font-bold ${
                          task.priority === 'Critical'
                            ? 'text-rose-300'
                            : task.priority === 'High'
                            ? 'text-amber-300'
                            : 'text-zinc-400'
                        }`}
                      >
                        {task.priority}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs font-semibold text-white">{task.title}</p>
                    <p className="mt-0.5 text-[11px] text-zinc-400">{task.why}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Security Note */}
          {plan.securityNote && (
            <div className="flex items-start gap-2.5 rounded-xl border border-sky-300/30 bg-sky-500/10 px-4 py-3 text-xs text-sky-100">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-sky-300" />
              <span>
                <strong className="text-white">Brand Data Security (Sentinel): </strong>
                {plan.securityNote}
              </span>
            </div>
          )}

          {/* Action Bar */}
          {applied ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-400/50 bg-emerald-500/15 px-4 py-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-emerald-100">
                <CheckCircle2 className="h-4 w-4 text-emerald-300" />
                Assigned {plan.assignedTasks.length} tasks and {plan.milestones.length} milestones to your AI team!
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onViewTasks}
                  className="rounded-lg border border-white/25 bg-black px-3 py-1.5 text-xs font-semibold text-white hover:border-white"
                >
                  View Tasks
                </button>
                <button
                  type="button"
                  onClick={onOpenBriefing}
                  className="rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-black hover:opacity-90"
                >
                  Discuss on Video Call
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/25 bg-black px-4 py-2 text-xs font-semibold text-white hover:border-white"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Edit Answers
              </button>
              <button
                type="button"
                onClick={handleApplyToWorkspace}
                className="inline-flex items-center gap-2 rounded-lg bg-white px-5 py-2.5 text-xs font-bold text-black transition-opacity hover:opacity-90"
              >
                <CheckCircle2 className="h-4 w-4" />
                Assign All Tasks &amp; Update Roadmap
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
