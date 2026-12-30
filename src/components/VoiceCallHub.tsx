import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ExternalLink,
  Globe,
  Loader2,
  Mic,
  MicOff,
  Phone,
  PhoneCall,
  PhoneOff,
  Play,
  Radio,
  Search,
  Send,
  Square,
  Users,
  Video,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CENTRAL_AGENTS } from '../data/ecosystemSeed';
import { CentralAgentId, UserRole } from '../types';
import { DepartmentSymbol, SecuritySymbol } from './AgentSymbols';

const CEO_PORTRAIT = '/src/assets/images/ai_ceo_portrait_1798521587914.jpg';
const COO_PORTRAIT = '/src/assets/images/ai_coo_portrait_1798521593083.jpg';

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

type HubTab = 'call' | 'messages' | 'research';

interface VoiceLogItem {
  id: string;
  sender: 'founder' | 'agent';
  speaker: string;
  role: string;
  text: string;
  timestamp: string;
  audioUrl?: string;
}

interface ResearchSource {
  title: string;
  url: string;
}

interface BrandResearchResult {
  query: string;
  report: string;
  sources: ResearchSource[];
  liveSearchUsed?: boolean;
  timestamp: string;
}

interface VoiceCallHubProps {
  companyName: string;
  businessSummary: string;
  userRole: UserRole;
  onOpenVideoMeeting: () => void;
  onOpenBrandBuilder: () => void;
}

const formatDuration = (secs: number) => {
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};

const renderSafeReport = (report: string) => {
  const lines = report.split(/\r?\n/);
  return (
    <div className="space-y-2 text-xs leading-relaxed text-zinc-200">
      {lines.map((raw, idx) => {
        const line = raw.trim();
        if (!line) return null;
        if (line.startsWith('### ')) {
          return (
            <h4
              key={idx}
              className="mt-3 border-b border-white/10 pb-1 font-display-italic text-base font-semibold text-sky-200 first:mt-0"
            >
              {line.slice(4)}
            </h4>
          );
        }
        if (line.startsWith('## ')) {
          return (
            <h4 key={idx} className="mt-3 font-display-italic text-lg font-semibold text-white first:mt-0">
              {line.slice(3)}
            </h4>
          );
        }
        if (/^[-*•]\s+/.test(line)) {
          const clean = line.replace(/^[-*•]\s+/, '').replace(/\*\*/g, '');
          return (
            <div key={idx} className="flex items-start gap-2 pl-1">
              <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-emerald-300 shrink-0" />
              <span>{clean}</span>
            </div>
          );
        }
        return <p key={idx}>{line.replace(/\*\*/g, '')}</p>;
      })}
    </div>
  );
};

export const VoiceCallHub: React.FC<VoiceCallHubProps> = ({
  companyName,
  businessSummary,
  userRole,
  onOpenVideoMeeting,
  onOpenBrandBuilder,
}) => {
  const [activeTab, setActiveTab] = useState<HubTab>('call');
  const [targetId, setTargetId] = useState<'all' | CentralAgentId>('all');
  const [callActive, setCallActive] = useState(false);
  const [callSeconds, setCallSeconds] = useState(0);
  const [micMuted, setMicMuted] = useState(false);
  const [voiceOutputOn, setVoiceOutputOn] = useState(true);
  const [listening, setListening] = useState(false);
  const [speakingName, setSpeakingName] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState('');

  // Voice Messages (with real MediaRecorder audio playback when supported)
  const [recordingNote, setRecordingNote] = useState(false);
  const [noteTranscript, setNoteTranscript] = useState('');
  const [voiceLogs, setVoiceLogs] = useState<VoiceLogItem[]>([
    {
      id: 'welcome-voice',
      sender: 'agent',
      speaker: 'Elena Vance & Team',
      role: 'All AI Agents Connected',
      text: `All 10 business and security agents are standing by for ${companyName}. Start a voice call, leave a voice message, or run a live Google brand research check.`,
      timestamp: 'Ready',
    },
  ]);

  // Google Search Brand Research state
  const [researchQuery, setResearchQuery] = useState('');
  const [researchGoal, setResearchGoal] = useState('');
  const [researching, setResearching] = useState(false);
  const [researchResult, setResearchResult] = useState<BrandResearchResult | null>(null);

  const recognitionRef = useRef<SpeechRecLike | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const audioUrlsRef = useRef<string[]>([]);

  useEffect(() => {
    if (!callActive) {
      setCallSeconds(0);
      return;
    }
    const timer = window.setInterval(() => setCallSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(timer);
  }, [callActive]);

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
      try {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
          mediaRecorderRef.current.stop();
        }
      } catch {
        // ignore
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      audioUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  const selectedAgent = targetId === 'all' ? null : CENTRAL_AGENTS.find((a) => a.id === targetId) ?? null;

  const speakText = (speaker: string, text: string) => {
    if (!voiceOutputOn || !text.trim() || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const clean = text.replace(/###?\s+/g, '').replace(/\*\*/g, '').replace(/[-*•]\s+/g, '');
    const utterance = new SpeechSynthesisUtterance(clean);
    utterance.rate = 1.02;
    utterance.onstart = () => setSpeakingName(speaker);
    utterance.onend = () => setSpeakingName(null);
    utterance.onerror = () => setSpeakingName(null);
    window.speechSynthesis.speak(utterance);
  };

  const renderAgentAvatar = (id: CentralAgentId) => {
    const agent = CENTRAL_AGENTS.find((a) => a.id === id);
    if (id === 'ceo') {
      return (
        <img
          src={CEO_PORTRAIT}
          alt="Elena Vance"
          referrerPolicy="no-referrer"
          className="h-9 w-9 rounded-lg border border-white/20 object-cover object-top shrink-0"
        />
      );
    }
    if (id === 'startup-mentor') {
      return (
        <img
          src={COO_PORTRAIT}
          alt="Tomas Lind"
          referrerPolicy="no-referrer"
          className="h-9 w-9 rounded-lg border border-white/20 object-cover object-top shrink-0"
        />
      );
    }
    if (agent?.linkedSecurityId) return <SecuritySymbol agentId={agent.linkedSecurityId} size={34} />;
    if (agent?.linkedDeptId) return <DepartmentSymbol agentId={agent.linkedDeptId} size={34} />;
    return <DepartmentSymbol agentId="operations" size={34} />;
  };

  const sendVoiceTurn = async (text: string, audioUrl?: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;

    setIsSending(true);
    setError(null);
    const nowLabel = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const founderMsg: VoiceLogItem = {
      id: `f-${Date.now()}`,
      sender: 'founder',
      speaker: 'Founder',
      role: audioUrl ? 'Voice Message' : 'Voice Call',
      text: trimmed,
      timestamp: nowLabel,
      audioUrl,
    };
    setVoiceLogs((prev) => [...prev, founderMsg]);
    setDraft('');

    try {
      if (targetId === 'all') {
        const resp = await fetch('/api/briefing', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: trimmed,
            mode: 'startup',
            companyName,
            activeTasks: [],
            recentAlerts: [],
          }),
        });
        const data = await resp.json();
        if (!resp.ok) {
          setError(data?.error || 'Could not connect to the AI agents.');
          return;
        }
        const replies = Array.isArray(data.replies) ? data.replies : [];
        const newItems: VoiceLogItem[] = replies.map(
          (r: { speaker: string; role: string; text: string }, idx: number) => ({
            id: `a-${Date.now()}-${idx}`,
            sender: 'agent',
            speaker: r.speaker,
            role: r.role,
            text: r.text,
            timestamp: nowLabel,
          }),
        );
        setVoiceLogs((prev) => [...prev, ...newItems]);
        if (newItems.length > 0) {
          speakText(
            newItems[0].speaker,
            newItems.map((i) => `${i.speaker}: ${i.text}`).join(' '),
          );
        }
      } else if (selectedAgent) {
        const resp = await fetch('/api/agent/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: trimmed,
            agentName: selectedAgent.name,
            agentTitle: selectedAgent.title,
            agentGroup: selectedAgent.group,
            agentSpecialty: selectedAgent.specialty,
            companyName,
            userRole,
            context: `Workspace: ${companyName}. ${businessSummary}`,
            history: voiceLogs.slice(-8).map((m) => ({
              sender: m.sender === 'founder' ? 'user' : 'agent',
              speakerName: m.speaker,
              text: m.text,
            })),
          }),
        });
        const data = await resp.json();
        if (!resp.ok) {
          setError(data?.error || 'Could not reach the selected agent.');
          return;
        }
        const replyText = String(data.reply || '');
        const items: string[] = Array.isArray(data.actionItems) ? data.actionItems : [];
        const combined = items.length ? `${replyText} Next steps: ${items.join(' | ')}` : replyText;
        const agentMsg: VoiceLogItem = {
          id: `a-${Date.now()}`,
          sender: 'agent',
          speaker: selectedAgent.name,
          role: selectedAgent.title,
          text: combined,
          timestamp: nowLabel,
        };
        setVoiceLogs((prev) => [...prev, agentMsg]);
        speakText(selectedAgent.name, replyText);
      }
    } catch {
      setError('Connection failed. Please try again.');
    } finally {
      setIsSending(false);
    }
  };

  const startLiveSpeech = (targetSetter: (val: string) => void, autoSend?: boolean) => {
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
      setError('Speech recognition is not supported in this browser. Try Chrome or Edge, or type below.');
      return;
    }
    try {
      setError(null);
      setMicMuted(false);
      const rec = new RecCtor();
      rec.lang = 'en-US';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript?.trim();
        if (transcript) {
          if (autoSend) {
            void sendVoiceTurn(transcript);
          } else {
            targetSetter(transcript);
          }
        }
      };
      rec.onerror = (event) => {
        setListening(false);
        if (event?.error && event.error !== 'aborted' && event.error !== 'no-speech') {
          setError(`Microphone error (${event.error}). Check permissions or type below.`);
        }
      };
      rec.onend = () => setListening(false);
      recognitionRef.current = rec;
      rec.start();
      setListening(true);
    } catch {
      setListening(false);
      setError('Could not access the microphone. Check browser mic permissions.');
    }
  };

  const toggleVoiceNoteRecording = async () => {
    if (recordingNote) {
      setRecordingNote(false);
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
      try {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
          mediaRecorderRef.current.stop();
        }
      } catch {
        // ignore
      }
      return;
    }

    setError(null);
    setNoteTranscript('');
    audioChunksRef.current = [];
    let latestTranscript = '';

    // Start speech-to-text in parallel so AI understands the voice note immediately
    const win = window as unknown as {
      SpeechRecognition?: SpeechRecCtor;
      webkitSpeechRecognition?: SpeechRecCtor;
    };
    const RecCtor = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (RecCtor) {
      try {
        const rec = new RecCtor();
        rec.lang = 'en-US';
        rec.interimResults = false;
        rec.maxAlternatives = 1;
        rec.onresult = (event) => {
          const text = event.results?.[0]?.[0]?.transcript?.trim();
          if (text) {
            latestTranscript = latestTranscript ? `${latestTranscript} ${text}` : text;
            setNoteTranscript(latestTranscript);
          }
        };
        rec.onerror = () => {
          // keep audio recording running even if speech rec stops
        };
        recognitionRef.current = rec;
        rec.start();
      } catch {
        // optional fallback
      }
    }

    // Record real audio clip via MediaRecorder when available
    if (typeof navigator !== 'undefined' && navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== 'undefined') {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const recorder = new MediaRecorder(stream);
        recorder.ondataavailable = (ev) => {
          if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
        };
        recorder.onstop = () => {
          stream.getTracks().forEach((track) => track.stop());
          const blob = new Blob(audioChunksRef.current, { type: recorder.mimeType || 'audio/webm' });
          const url = URL.createObjectURL(blob);
          audioUrlsRef.current.push(url);
          const textToSend = latestTranscript.trim() || noteTranscript.trim();
          if (textToSend) {
            void sendVoiceTurn(textToSend, url);
            setNoteTranscript('');
          } else {
            setError('Voice note recorded — add a short caption below if your browser could not transcribe it.');
          }
        };
        mediaRecorderRef.current = recorder;
        recorder.start();
        setRecordingNote(true);
      } catch {
        setRecordingNote(false);
        setError('Microphone permission denied. Allow mic access or type your voice message below.');
      }
    } else {
      setError('Audio recording is not supported in this browser. Use the text or Speak button below.');
    }
  };

  const handleRunBrandResearch = async (overrideQuery?: string) => {
    const q = (overrideQuery ?? researchQuery).trim();
    if (!q) {
      setError('Enter or speak a brand name to research on Google.');
      return;
    }
    if (overrideQuery) setResearchQuery(overrideQuery);
    setResearching(true);
    setError(null);
    try {
      const resp = await fetch('/api/research/brand', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: q,
          goal: researchGoal.trim(),
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setError(data?.error || 'Could not complete Google brand research.');
        return;
      }
      const result: BrandResearchResult = {
        query: String(data.query || q),
        report: String(data.report || ''),
        sources: Array.isArray(data.sources) ? data.sources : [],
        liveSearchUsed: Boolean(data.liveSearchUsed),
        timestamp: String(data.timestamp || new Date().toISOString()),
      };
      setResearchResult(result);
    } catch {
      setError('Connection failed while researching on Google.');
    } finally {
      setResearching(false);
    }
  };

  return (
    <section aria-labelledby="voice-hub-heading" className="space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-6 md:flex-row md:items-end">
        <div>
          <p className="text-xs tracking-[0.14em] text-sky-300">Dedicated Audio &amp; Research Hub</p>
          <h1
            id="voice-hub-heading"
            className="font-display-italic mt-2 font-semibold leading-tight text-white"
            style={{ fontSize: 'clamp(2rem, 3.6vw, 3rem)' }}
          >
            Voice calls, voice messages &amp; Google research
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenVideoMeeting}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/25 bg-black/80 px-3.5 py-2 text-xs font-semibold text-white hover:border-white"
          >
            <Video className="h-3.5 w-3.5" />
            Switch to Video Meeting
          </button>
          <button
            type="button"
            onClick={onOpenBrandBuilder}
            className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3.5 py-2 text-xs font-semibold text-black hover:opacity-90"
          >
            Build My Brand
          </button>
        </div>
      </div>

      {/* Clear 3-Option Mode Selector */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'call' as HubTab, label: 'Live Voice Call', icon: <PhoneCall className="h-4 w-4" /> },
          { id: 'messages' as HubTab, label: 'Voice Messages', icon: <Radio className="h-4 w-4" /> },
          { id: 'research' as HubTab, label: 'Google Brand Research', icon: <Search className="h-4 w-4" /> },
        ].map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveTab(tab.id);
                setError(null);
              }}
              className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-semibold transition-colors ${
                active
                  ? 'border-white bg-white text-black'
                  : 'border-white/20 bg-black/75 text-zinc-200 hover:border-white/50 hover:text-white'
              }`}
            >
              {tab.icon}
              {tab.label}
            </button>
          );
        })}
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-rose-400/40 bg-rose-950/30 px-4 py-3 text-xs text-rose-200"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* TAB 3: Live Google Search Brand Research */}
      {activeTab === 'research' ? (
        <div className="rounded-2xl border border-sky-300/35 bg-black/82 p-6 space-y-5">
          <div>
            <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-sky-300">
              Live Google Search + Security Check
            </p>
            <h2 className="font-display-italic mt-1 text-2xl font-bold text-white">
              Ask about any brand — we research it live on Google
            </h2>
            <p className="mt-1 text-xs text-zinc-300">
              Enter or speak a brand name. Your AI research &amp; security team checks what is going on right now, gives you profit/growth direction, and includes verified source links.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-[1fr_0.8fr_auto]">
            <input
              type="text"
              value={researchQuery}
              onChange={(e) => setResearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') void handleRunBrandResearch();
              }}
              placeholder="Brand name (e.g., OYO Hotels, Zomato, Amul, Starbucks)..."
              className="rounded-xl border border-white/20 bg-zinc-950 px-4 py-2.5 text-xs text-white placeholder:text-zinc-500 focus:border-sky-300 focus:outline-none"
            />
            <input
              type="text"
              value={researchGoal}
              onChange={(e) => setResearchGoal(e.target.value)}
              placeholder="Optional goal (e.g., more profit, website, security)..."
              className="rounded-xl border border-white/20 bg-zinc-950 px-4 py-2.5 text-xs text-white placeholder:text-zinc-500 focus:border-sky-300 focus:outline-none"
            />
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => startLiveSpeech((t) => setResearchQuery(t), false)}
                aria-label="Speak brand name"
                className={`inline-flex items-center justify-center rounded-xl border px-3 py-2.5 text-xs transition-colors ${
                  listening
                    ? 'border-rose-400 bg-rose-500/20 text-rose-200 animate-pulse'
                    : 'border-white/20 bg-zinc-950 text-zinc-200 hover:border-white/50'
                }`}
              >
                {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
              </button>
              <button
                type="button"
                disabled={researching}
                onClick={() => handleRunBrandResearch()}
                className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-xs font-bold text-black hover:opacity-90 disabled:opacity-50 whitespace-nowrap"
              >
                {researching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
                {researching ? 'Searching Google...' : 'Research Brand'}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] text-zinc-400">Try live examples:</span>
            {['OYO Hotels', 'Zomato', 'Amul', 'Airbnb'].map((sample) => (
              <button
                key={sample}
                type="button"
                disabled={researching}
                onClick={() => handleRunBrandResearch(sample)}
                className="rounded-lg border border-white/15 bg-zinc-950 px-3 py-1 text-[11px] text-zinc-200 hover:border-sky-300/60 hover:text-white"
              >
                {sample}
              </button>
            ))}
          </div>

          {researchResult && (
            <div className="rounded-xl border border-white/15 bg-zinc-950/90 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
                <div>
                  <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                    {researchResult.liveSearchUsed
                      ? 'Live Google Search Grounded Briefing'
                      : 'Instant AI Brand & Security Briefing'}
                  </p>
                  <h3 className="font-display-italic text-2xl font-bold text-white">{researchResult.query}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => speakText('Vega Research', researchResult.report)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-sky-300/40 bg-sky-500/15 px-3 py-1.5 text-xs font-medium text-sky-100 hover:bg-sky-500/25"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  Read Aloud
                </button>
              </div>

              {renderSafeReport(researchResult.report)}

              {researchResult.sources.length > 0 && (
                <div className="border-t border-white/10 pt-4">
                  <p className="mb-2 flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-sky-300">
                    <Globe className="h-3.5 w-3.5" />
                    Google Search Sources
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {researchResult.sources.map((src) => (
                      <a
                        key={src.url}
                        href={src.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-black px-3 py-1.5 text-[11px] text-sky-200 hover:border-sky-300 hover:text-white"
                      >
                        <span className="max-w-[220px] truncate">{src.title}</span>
                        <ExternalLink className="h-3 w-3 shrink-0" />
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      ) : (
        /* TABS 1 & 2: Live Voice Call & Voice Messages with ALL 10 AI Agents */
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[300px_1fr]">
          {/* All Agents Directory */}
          <div className="space-y-3 rounded-2xl border border-white/14 bg-black/82 p-4">
            <p className="border-b border-white/10 pb-2 text-xs font-semibold text-zinc-300">
              Connect With Agents
            </p>
            <button
              type="button"
              onClick={() => setTargetId('all')}
              className={`flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors ${
                targetId === 'all'
                  ? 'border-emerald-300 bg-emerald-500/15 text-white'
                  : 'border-white/12 bg-zinc-950/70 text-zinc-300 hover:border-white/40'
              }`}
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-emerald-300/40 bg-emerald-500/20 text-emerald-200 shrink-0">
                <Users className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-white">All Agents Conference</p>
                <p className="truncate text-[11px] text-emerald-200">CEO + COO + Security Lead</p>
              </div>
            </button>

            <div className="max-h-[420px] space-y-1.5 overflow-y-auto pr-1">
              {CENTRAL_AGENTS.map((agent) => (
                <button
                  key={agent.id}
                  type="button"
                  onClick={() => setTargetId(agent.id)}
                  className={`flex w-full items-center gap-3 rounded-lg border px-2.5 py-2 text-left transition-colors ${
                    targetId === agent.id
                      ? 'border-white bg-white/10 text-white'
                      : 'border-transparent text-zinc-300 hover:border-white/20 hover:bg-zinc-950'
                  }`}
                >
                  {renderAgentAvatar(agent.id)}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-medium text-white">{agent.title}</p>
                    <p className="truncate text-[11px] text-zinc-400">
                      {agent.name} · {agent.group === 'cybersecurity' ? 'Security' : 'Business'}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Active Call or Voice Messages Panel */}
          <div className="flex flex-col rounded-2xl border border-white/14 bg-black/85 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
              <div>
                <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-sky-300">
                  {activeTab === 'call' ? 'Live Audio Line' : 'Async Voice Notes'}
                </p>
                <h2 className="font-display-italic text-2xl font-bold text-white">
                  {targetId === 'all' ? 'All AI Agents Connected' : `${selectedAgent?.name} · ${selectedAgent?.title}`}
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {activeTab === 'call' && callActive && (
                  <span className="rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-3 py-1.5 font-mono text-xs font-bold text-emerald-200">
                    {formatDuration(callSeconds)}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setVoiceOutputOn((prev) => {
                      const next = !prev;
                      if (!next && typeof window !== 'undefined' && 'speechSynthesis' in window) {
                        window.speechSynthesis.cancel();
                        setSpeakingName(null);
                      }
                      return next;
                    });
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium ${
                    voiceOutputOn
                      ? 'border-sky-300/40 bg-sky-500/15 text-sky-200'
                      : 'border-white/15 bg-black text-zinc-400'
                  }`}
                >
                  {voiceOutputOn ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
                  {voiceOutputOn ? 'Speaker On' : 'Muted'}
                </button>
              </div>
            </div>

            {activeTab === 'call' && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-white/12 bg-zinc-950/80 p-4">
                <div className="flex items-center gap-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full border border-emerald-300/40 bg-emerald-500/15 text-emerald-200">
                    <Phone className={`h-5 w-5 ${callActive ? 'animate-pulse' : ''}`} />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-white">
                      {speakingName
                        ? `${speakingName} is speaking...`
                        : listening
                        ? 'Listening to your voice...'
                        : callActive
                        ? 'Call connected — press Speak Now to talk'
                        : 'Ready to call your AI team'}
                    </p>
                    <p className="text-xs text-zinc-400">
                      Ask what is going on, tell your brand name, or give direct work orders.
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {callActive ? (
                    <>
                      <button
                        type="button"
                        onClick={() => startLiveSpeech((t) => setDraft(t), true)}
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-4 py-2 text-xs font-bold ${
                          listening
                            ? 'border-rose-400 bg-rose-500/25 text-rose-100 animate-pulse'
                            : 'border-sky-300 bg-sky-300 text-black'
                        }`}
                      >
                        {listening ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
                        {listening ? 'Stop' : 'Speak Now'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setMicMuted((m) => !m)}
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium ${
                          micMuted ? 'border-amber-400/50 text-amber-200' : 'border-white/20 text-zinc-200'
                        }`}
                      >
                        {micMuted ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
                        {micMuted ? 'Mic Muted' : 'Mic Live'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setCallActive(false);
                          try {
                            recognitionRef.current?.stop();
                          } catch {
                            // ignore
                          }
                          setListening(false);
                          if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
                            window.speechSynthesis.cancel();
                            setSpeakingName(null);
                          }
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-rose-500 px-4 py-2 text-xs font-bold text-white hover:bg-rose-400"
                      >
                        <PhoneOff className="h-3.5 w-3.5" />
                        End Call
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setCallActive(true);
                        speakText(
                          selectedAgent?.name || 'Elena Vance',
                          targetId === 'all'
                            ? 'All agents are on the line. Tell us what you are building or ask what is going on.'
                            : `${selectedAgent?.name} here. How can I help your brand today?`,
                        );
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-400 px-5 py-2.5 text-xs font-bold text-black hover:bg-emerald-300"
                    >
                      <PhoneCall className="h-4 w-4" />
                      Start Voice Call
                    </button>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'messages' && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-sky-300/30 bg-sky-500/[0.06] p-4">
                <div>
                  <p className="text-sm font-semibold text-white">
                    {recordingNote ? 'Recording your voice message...' : 'Record & send a voice message'}
                  </p>
                  <p className="text-xs text-zinc-300">
                    {noteTranscript || 'Press Record, speak your question or brand update, then press Stop & Send.'}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={isSending}
                  onClick={toggleVoiceNoteRecording}
                  className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-xs font-bold ${
                    recordingNote
                      ? 'bg-rose-500 text-white animate-pulse'
                      : 'bg-white text-black hover:opacity-90'
                  }`}
                >
                  {recordingNote ? <Square className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
                  {recordingNote ? 'Stop & Send Voice Note' : 'Record Voice Note'}
                </button>
              </div>
            )}

            {/* Shared Voice Transcript / Messages Feed */}
            <div className="my-4 flex max-h-[340px] flex-1 flex-col gap-3 overflow-y-auto pr-1">
              {voiceLogs.map((msg) => (
                <div
                  key={msg.id}
                  className={`rounded-xl border p-3.5 ${
                    msg.sender === 'founder'
                      ? 'ml-8 border-white/30 bg-white/[0.07]'
                      : 'mr-6 border-white/12 bg-zinc-950/85'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] text-zinc-400">
                    <span className="font-semibold text-zinc-100">
                      {msg.speaker} · {msg.role}
                    </span>
                    <div className="flex items-center gap-2">
                      {msg.sender === 'agent' && (
                        <button
                          type="button"
                          onClick={() => speakText(msg.speaker, msg.text)}
                          className="inline-flex items-center gap-1 rounded border border-white/15 px-2 py-0.5 text-[10px] text-sky-200 hover:border-sky-300"
                        >
                          <Play className="h-2.5 w-2.5" />
                          Play Voice
                        </button>
                      )}
                      <span>{msg.timestamp}</span>
                    </div>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-zinc-200">{msg.text}</p>
                  {msg.audioUrl && (
                    <audio controls src={msg.audioUrl} className="mt-2 h-8 w-full max-w-xs" />
                  )}
                </div>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void sendVoiceTurn(draft);
              }}
              className="mt-auto flex items-center gap-2 border-t border-white/10 pt-3"
            >
              <button
                type="button"
                onClick={() => startLiveSpeech((t) => setDraft(t), false)}
                aria-label="Speak message"
                className={`inline-flex items-center justify-center rounded-lg border px-3 py-2.5 text-xs ${
                  listening
                    ? 'border-rose-400 bg-rose-500/20 text-rose-200 animate-pulse'
                    : 'border-white/20 bg-zinc-950 text-zinc-200 hover:border-white/50'
                }`}
              >
                {listening ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
              </button>
              <input
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Type or speak to your connected AI agents..."
                className="flex-1 rounded-lg border border-white/15 bg-zinc-950 px-3.5 py-2.5 text-xs text-white placeholder:text-zinc-500 focus:border-white/60 focus:outline-none"
              />
              <button
                type="submit"
                disabled={isSending || !draft.trim()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-white px-4 py-2.5 text-xs font-semibold text-black hover:opacity-90 disabled:opacity-50"
              >
                {isSending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                Send
              </button>
            </form>
          </div>
        </div>
      )}
    </section>
  );
};
