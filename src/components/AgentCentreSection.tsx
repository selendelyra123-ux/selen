import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Download,
  Globe,
  Loader2,
  Mic,
  MicOff,
  Monitor,
  Send,
  Smartphone,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CENTRAL_AGENTS } from '../data/ecosystemSeed';
import {
  CentralAgentId,
  CentralChatMessage,
  EdgeAlert,
  IncidentRecord,
  UserRole,
} from '../types';
import { DepartmentSymbol, SecuritySymbol } from './AgentSymbols';

const CEO_PORTRAIT = '/src/assets/images/ai_ceo_portrait_1798521587914.jpg';
const COO_PORTRAIT = '/src/assets/images/ai_coo_portrait_1798521593083.jpg';

interface AgentCentreSectionProps {
  companyName: string;
  businessSummary: string;
  userRole: UserRole;
  edgeAlerts: EdgeAlert[];
  incidents: IncidentRecord[];
  messages: CentralChatMessage[];
  onSendMessage: (
    agentId: CentralAgentId,
    userText: string,
    agentName: string,
    replyText: string,
    actionItems: string[],
  ) => void;
}

type SpeechRecognitionResultEvent = {
  results: ArrayLike<{ 0: { transcript: string } }>;
};

type SpeechRecLike = {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionResultEvent) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

type SpeechRecCtor = new () => SpeechRecLike;

type WebsiteBrief = {
  brandName: string;
  tagline: string;
  summary: string;
  heroTitle: string;
  heroSubtitle: string;
  sections: string[];
  callToAction: string;
};

const BUSINESS_STARTERS = [
  'I want to build my brand',
  'Make my website',
  'How do I increase my profit and popularity?',
];

export const AgentCentreSection: React.FC<AgentCentreSectionProps> = ({
  companyName,
  businessSummary,
  userRole,
  edgeAlerts,
  incidents,
  messages,
  onSendMessage,
}) => {
  const [selectedId, setSelectedId] = useState<CentralAgentId>('ceo');
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [voiceOutputOn, setVoiceOutputOn] = useState(true);
  const [listening, setListening] = useState(false);
  const [latestBrief, setLatestBrief] = useState<WebsiteBrief | null>(null);
  const [latestStage, setLatestStage] = useState<string>('');
  const [websiteHtml, setWebsiteHtml] = useState<string | null>(null);
  const [buildingSite, setBuildingSite] = useState(false);
  const [siteError, setSiteError] = useState<string | null>(null);
  const [previewMode, setPreviewMode] = useState<'desktop' | 'mobile'>('desktop');
  const recognitionRef = useRef<SpeechRecLike | null>(null);

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore stop errors on unmount
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const speakText = (text: string) => {
    if (!voiceOutputOn || !text.trim() || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1.0;
    window.speechSynthesis.speak(utterance);
  };

  const toggleVoiceListen = () => {
    if (listening) {
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
      setListening(false);
      return;
    }
    const win = window as unknown as {
      SpeechRecognition?: SpeechRecCtor;
      webkitSpeechRecognition?: SpeechRecCtor;
    };
    const RecCtor = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!RecCtor) {
      setError('Voice input is not supported in this browser. Try Chrome or Edge, or type below.');
      return;
    }
    try {
      setError(null);
      const rec = new RecCtor();
      rec.lang = 'en-US';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript?.trim();
        if (transcript) {
          setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
        }
      };
      rec.onerror = (event) => {
        setListening(false);
        if (event?.error && event.error !== 'aborted' && event.error !== 'no-speech') {
          setError(`Microphone could not listen (${event.error}). Check browser mic permissions.`);
        }
      };
      rec.onend = () => setListening(false);
      recognitionRef.current = rec;
      rec.start();
      setListening(true);
    } catch {
      setListening(false);
      setError('Could not start the microphone. Check browser mic permissions.');
    }
  };

  const handleToggleVoiceOutput = () => {
    setVoiceOutputOn((prev) => {
      const next = !prev;
      if (!next && typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      return next;
    });
  };

  const selectedAgent = CENTRAL_AGENTS.find((a) => a.id === selectedId) ?? CENTRAL_AGENTS[0];
  const businessAgents = CENTRAL_AGENTS.filter((a) => a.group === 'business');
  const cyberAgents = CENTRAL_AGENTS.filter((a) => a.group === 'cybersecurity');
  const thread = messages.filter((m) => m.agentId === selectedId);

  const renderAvatar = (id: CentralAgentId, small = false) => {
    const agent = CENTRAL_AGENTS.find((a) => a.id === id);
    const size = small ? 34 : 44;
    if (id === 'ceo') {
      return (
        <img
          src={CEO_PORTRAIT}
          alt="Elena Vance"
          referrerPolicy="no-referrer"
          className={`${small ? 'h-9 w-9' : 'h-11 w-11'} rounded-lg object-cover object-top border border-white/20 shrink-0`}
        />
      );
    }
    if (id === 'startup-mentor') {
      return (
        <img
          src={COO_PORTRAIT}
          alt="Tomas Lind"
          referrerPolicy="no-referrer"
          className={`${small ? 'h-9 w-9' : 'h-11 w-11'} rounded-lg object-cover object-top border border-white/20 shrink-0`}
        />
      );
    }
    if (agent?.linkedSecurityId) {
      return <SecuritySymbol agentId={agent.linkedSecurityId} size={size} />;
    }
    if (agent?.linkedDeptId) {
      return <DepartmentSymbol agentId={agent.linkedDeptId} size={size} />;
    }
    return <DepartmentSymbol agentId="operations" size={size} />;
  };

  const buildWebsiteFromBrief = async (brief: WebsiteBrief) => {
    setBuildingSite(true);
    setSiteError(null);
    try {
      const recentAnswers = thread.slice(-6).map((m) => ({
        question: m.sender === 'user' ? 'Founder said' : m.speakerName,
        answer: m.text.slice(0, 200),
      }));
      const resp = await fetch('/api/startup/build-website', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          brandName: brief.brandName || companyName,
          tagline: brief.tagline,
          summary: brief.summary,
          heroTitle: brief.heroTitle,
          heroSubtitle: brief.heroSubtitle,
          sections: brief.sections,
          callToAction: brief.callToAction,
          answers: recentAnswers,
        }),
      });
      const data = await resp.json();
      if (!resp.ok || !data?.html) {
        setSiteError(data?.error || 'Could not generate your live website. Please try again.');
        return;
      }
      setWebsiteHtml(String(data.html));
    } catch {
      setSiteError('Connection failed while building your website.');
    } finally {
      setBuildingSite(false);
    }
  };

  const handleDownloadWebsite = () => {
    if (!websiteHtml) return;
    const safeBrand = (latestBrief?.brandName || companyName || 'brand')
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

  const handleSubmit = async (textOverride?: string) => {
    const text = (textOverride ?? input).trim();
    if (!text) return;

    setIsSending(true);
    setError(null);

    const isCyber = selectedAgent.group === 'cybersecurity';
    const sharedContext = isCyber
      ? (() => {
          const openAlerts = edgeAlerts
            .filter((a) => a.status === 'Open')
            .map((a) => `${a.deviceName} (${a.zone}) ${a.severity}: ${a.classification}`)
            .join('; ');
          const openInc = incidents
            .filter((i) => i.status !== 'Resolved')
            .map((i) => `${i.title} [${i.severity}]`)
            .join('; ');
          return userRole === 'Analyst / Viewer'
            ? `Business Summary: ${businessSummary}. Open Alerts Count: ${edgeAlerts.filter((a) => a.status === 'Open').length}.`
            : `Business Summary: ${businessSummary}\nOpen Edge Alerts (Simulated): ${openAlerts || 'None'}\nActive Incidents: ${openInc || 'None'}`;
        })()
      : `Current Workspace: ${companyName}. ${businessSummary}`;

    try {
      const response = await fetch('/api/agent/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          agentName: selectedAgent.name,
          agentTitle: selectedAgent.title,
          agentGroup: selectedAgent.group,
          agentSpecialty: selectedAgent.specialty,
          companyName,
          userRole,
          context: sharedContext,
          history: thread.slice(-8).map((m) => ({
            sender: m.sender,
            speakerName: m.speakerName,
            text: m.text,
          })),
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data?.error || 'Could not reach the AI agent.');
        return;
      }
      const replyText = String(data.reply || '');
      onSendMessage(
        selectedAgent.id,
        text,
        selectedAgent.name,
        replyText,
        Array.isArray(data.actionItems) ? data.actionItems : [],
      );
      speakText(replyText);
      setInput('');
      setLatestStage(String(data.stage || 'answer'));

      if (data.readyToBuildWebsite && data.websiteBrief) {
        const brief = data.websiteBrief as WebsiteBrief;
        setLatestBrief(brief);
        if (data.stage === 'build_website') {
          void buildWebsiteFromBrief(brief);
        }
      }
    } catch {
      setError('Unable to reach the server. Please try again.');
    } finally {
      setIsSending(false);
    }
  };

  return (
    <section aria-labelledby="agent-centre-heading" className="space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-6 md:flex-row md:items-end">
        <div>
          <p className="text-xs tracking-[0.14em] text-zinc-400">Unified AI Agent Centre</p>
          <h1
            id="agent-centre-heading"
            className="font-display-italic mt-2 font-semibold leading-tight text-white"
            style={{ fontSize: 'clamp(2rem, 3.6vw, 3rem)' }}
          >
            Business &amp; cybersecurity agents in one desk
          </h1>
        </div>
        <p className="max-w-md text-xs leading-relaxed text-zinc-400">
          Role-scoped context active for <span className="text-zinc-200">{userRole}</span>. Analysts receive summary posture without sensitive device-level payloads.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[310px_1fr]">
        {/* Agent Roster */}
        <div className="space-y-5">
          <div className="rounded-xl border border-white/12 bg-black/80 p-4">
            <h2 className="mb-3 border-b border-white/10 pb-2 text-xs font-medium text-zinc-400">
              Business Agents (6)
            </h2>
            <div className="flex flex-col gap-1.5">
              {businessAgents.map((agent) => (
                <button
                  key={agent.id}
                  type="button"
                  onClick={() => setSelectedId(agent.id)}
                  className={`flex items-center gap-3 rounded-lg border px-2.5 py-2 text-left transition-colors ${
                    selectedId === agent.id
                      ? 'border-white bg-white/10 text-white'
                      : 'border-transparent text-zinc-300 hover:border-white/20 hover:bg-zinc-950'
                  }`}
                >
                  {renderAvatar(agent.id, true)}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-medium text-white">{agent.title}</p>
                    <p className="truncate text-[11px] text-zinc-400">{agent.name}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-white/12 bg-black/80 p-4">
            <h2 className="mb-3 border-b border-white/10 pb-2 text-xs font-medium text-zinc-400">
              Cybersecurity Agents (4)
            </h2>
            <div className="flex flex-col gap-1.5">
              {cyberAgents.map((agent) => (
                <button
                  key={agent.id}
                  type="button"
                  onClick={() => setSelectedId(agent.id)}
                  className={`flex items-center gap-3 rounded-lg border px-2.5 py-2 text-left transition-colors ${
                    selectedId === agent.id
                      ? 'border-white bg-white/10 text-white'
                      : 'border-transparent text-zinc-300 hover:border-white/20 hover:bg-zinc-950'
                  }`}
                >
                  {renderAvatar(agent.id, true)}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-medium text-white">{agent.title}</p>
                    <p className="truncate text-[11px] text-zinc-400">{agent.name}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Central Chat Panel */}
        <div className="flex min-h-[540px] flex-col rounded-xl border border-white/14 bg-black/85 p-5">
          <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
            <div className="flex items-center gap-3.5">
              {renderAvatar(selectedAgent.id)}
              <div>
                <h2 className="font-display-italic text-2xl font-semibold text-white">
                  {selectedAgent.title}
                </h2>
                <p className="text-xs text-zinc-400">
                  {selectedAgent.name} · {selectedAgent.group === 'business' ? 'Business Intelligence' : 'Secure Edge AI'} · {selectedAgent.status}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleToggleVoiceOutput}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                voiceOutputOn
                  ? 'border-sky-300/40 bg-sky-500/15 text-sky-200'
                  : 'border-white/15 bg-black text-zinc-400'
              }`}
            >
              {voiceOutputOn ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
              {voiceOutputOn ? 'Voice On' : 'Voice Off'}
            </button>
          </div>

          <p className="mt-3 text-xs leading-relaxed text-zinc-400">{selectedAgent.specialty}</p>

          {/* Suggested Prompts */}
          <div className="mt-3 flex flex-wrap gap-2">
            {(selectedAgent.group === 'business'
              ? [...BUSINESS_STARTERS, ...selectedAgent.suggestedPrompts.slice(0, 2)]
              : selectedAgent.suggestedPrompts
            ).map((p) => (
              <button
                key={p}
                type="button"
                disabled={isSending}
                onClick={() => handleSubmit(p)}
                className="rounded-lg border border-white/15 bg-zinc-950 px-3 py-1.5 text-left text-[11px] text-zinc-300 transition-colors hover:border-white/45 hover:text-white disabled:opacity-50"
              >
                {p}
              </button>
            ))}
          </div>

          {/* Conversation History */}
          <div className="my-4 flex flex-1 flex-col gap-3 overflow-y-auto pr-1 max-h-[360px]">
            {thread.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center py-10 text-center">
                <p className="font-display-italic text-xl text-zinc-300">
                  Start a conversation with {selectedAgent.name}
                </p>
                <p className="mt-1 max-w-sm text-xs text-zinc-500">
                  Ask a question or click one of the prompts above. All guidance shares your company context and saves locally.
                </p>
              </div>
            ) : (
              thread.map((msg) => (
                <div
                  key={msg.id}
                  className={`rounded-lg border p-3.5 ${
                    msg.sender === 'user'
                      ? 'ml-8 border-white/25 bg-white/[0.06]'
                      : 'mr-6 border-white/12 bg-zinc-950/80'
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px] text-zinc-400">
                    <span className="font-medium text-zinc-200">{msg.speakerName}</span>
                    <span>{msg.timestamp}</span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-zinc-200">{msg.text}</p>
                  {msg.actionItems && msg.actionItems.length > 0 && (
                    <div className="mt-2.5 border-t border-white/10 pt-2">
                      <p className="text-[11px] text-zinc-400 mb-1">Recommended actions</p>
                      <ul className="space-y-1 text-xs text-zinc-300 list-disc list-inside">
                        {msg.actionItems.map((act, idx) => (
                          <li key={idx}>{act}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>

          {/* Inline Website Builder Trigger & Live Preview */}
          {selectedAgent.group === 'business' && latestBrief && (
            <div className="mb-3 rounded-xl border border-sky-300/35 bg-sky-500/[0.06] p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-sky-300">
                    {latestStage === 'build_website' ? 'Website Ready to Build' : 'Website Plan Ready'}
                  </p>
                  <p className="truncate text-xs font-semibold text-white">
                    {latestBrief.brandName} — {latestBrief.heroTitle || latestBrief.tagline}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={buildingSite}
                    onClick={() => buildWebsiteFromBrief(latestBrief)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-sky-300 px-3 py-1.5 text-[11px] font-bold text-black hover:opacity-90 disabled:opacity-50"
                  >
                    {buildingSite ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Building Site...
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-3.5 w-3.5" />
                        {websiteHtml ? 'Rebuild Website' : 'Build Live Website'}
                      </>
                    )}
                  </button>
                  {websiteHtml && (
                    <button
                      type="button"
                      onClick={handleDownloadWebsite}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300/50 bg-emerald-500/15 px-3 py-1.5 text-[11px] font-semibold text-emerald-100 hover:bg-emerald-500/25"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Download HTML
                    </button>
                  )}
                </div>
              </div>

              {siteError && (
                <p className="mt-2 text-[11px] text-rose-300">{siteError}</p>
              )}

              {websiteHtml && (
                <div className="mt-3">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[11px] text-zinc-300">
                      <Globe className="h-3.5 w-3.5 text-sky-300" />
                      Live preview built by Altair
                    </span>
                    <div className="inline-flex rounded-lg border border-white/15 bg-black p-0.5">
                      <button
                        type="button"
                        onClick={() => setPreviewMode('desktop')}
                        className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[10px] font-medium ${
                          previewMode === 'desktop' ? 'bg-white text-black' : 'text-zinc-400 hover:text-white'
                        }`}
                      >
                        <Monitor className="h-3 w-3" />
                        Desktop
                      </button>
                      <button
                        type="button"
                        onClick={() => setPreviewMode('mobile')}
                        className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[10px] font-medium ${
                          previewMode === 'mobile' ? 'bg-white text-black' : 'text-zinc-400 hover:text-white'
                        }`}
                      >
                        <Smartphone className="h-3 w-3" />
                        Mobile
                      </button>
                    </div>
                  </div>
                  <div className="flex justify-center rounded-lg border border-white/15 bg-black/70 p-2">
                    <iframe
                      title={`${latestBrief.brandName} Live Website`}
                      srcDoc={websiteHtml}
                      sandbox="allow-scripts"
                      className={`h-[400px] rounded border border-white/20 bg-white transition-all duration-300 ${
                        previewMode === 'mobile' ? 'w-[375px] max-w-full' : 'w-full'
                      }`}
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {error && (
            <div role="alert" className="mb-3 flex items-start gap-2 rounded-lg border border-red-500/35 bg-red-950/25 p-2.5 text-xs text-red-300">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSubmit();
            }}
            className="mt-auto flex items-center gap-2 border-t border-white/10 pt-3"
          >
            <button
              type="button"
              onClick={toggleVoiceListen}
              title={listening ? 'Stop listening' : 'Speak into microphone'}
              aria-label={listening ? 'Stop voice input' : 'Start voice input'}
              className={`inline-flex items-center justify-center rounded-lg border px-3 py-2.5 text-xs font-medium transition-colors shrink-0 ${
                listening
                  ? 'border-rose-400 bg-rose-500/20 text-rose-200 animate-pulse'
                  : 'border-white/20 bg-zinc-950 text-zinc-200 hover:border-white/50 hover:text-white'
              }`}
            >
              {listening ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
            </button>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={listening ? 'Listening... speak now' : `Message or speak to ${selectedAgent.name} (${selectedAgent.title})...`}
              className="flex-1 rounded-lg border border-white/15 bg-zinc-950 px-3.5 py-2.5 text-xs text-white placeholder:text-zinc-500 focus:border-white/60 focus:outline-none"
            />
            <button
              type="submit"
              disabled={isSending}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white px-4 py-2.5 text-xs font-semibold text-black hover:opacity-90 disabled:opacity-60 whitespace-nowrap"
            >
              {isSending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
              Send
            </button>
          </form>
        </div>
      </div>
    </section>
  );
};
