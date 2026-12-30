import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Loader2,
  Mic,
  MicOff,
  Monitor,
  Send,
  Video,
  VideoOff,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { AgentTask, BriefingReply, QuarantineItem, WorkspaceMode } from '../types';
import { SecuritySymbol } from './AgentSymbols';

const CEO_PORTRAIT = '/src/assets/images/ai_ceo_portrait_1798521587914.jpg';
const COO_PORTRAIT = '/src/assets/images/ai_coo_portrait_1798521593083.jpg';

interface BriefingRoomSectionProps {
  companyName: string;
  mode: WorkspaceMode;
  tasks: AgentTask[];
  quarantine: QuarantineItem[];
  messages: BriefingReply[];
  onAppendReplies: (founderText: string, replies: BriefingReply[], actionItem: string) => void;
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

export const BriefingRoomSection: React.FC<BriefingRoomSectionProps> = ({
  companyName,
  mode,
  tasks,
  quarantine,
  messages,
  onAppendReplies,
}) => {
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);
  const [sharing, setSharing] = useState(false);
  const [voiceOutputOn, setVoiceOutputOn] = useState(true);
  const [listening, setListening] = useState(false);
  const [speakingSpeaker, setSpeakingSpeaker] = useState<string | null>(null);
  const [prompt, setPrompt] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [latestAction, setLatestAction] = useState('');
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

  const speakReplies = (replies: BriefingReply[]) => {
    if (!voiceOutputOn || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const queue = replies.filter((r) => r.speaker !== 'Founder' && r.text.trim());
    if (queue.length === 0) return;

    const speakAt = (idx: number) => {
      if (idx >= queue.length) {
        setSpeakingSpeaker(null);
        return;
      }
      const item = queue[idx];
      const utterance = new SpeechSynthesisUtterance(`${item.speaker} here. ${item.text}`);
      utterance.rate = idx === 1 ? 1.02 : 0.98;
      utterance.pitch = item.speaker === 'Elena Vance' ? 1.08 : item.speaker === 'Sentinel' ? 0.88 : 0.96;
      utterance.onstart = () => setSpeakingSpeaker(item.speaker);
      utterance.onend = () => speakAt(idx + 1);
      utterance.onerror = () => setSpeakingSpeaker(null);
      window.speechSynthesis.speak(utterance);
    };
    speakAt(0);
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

    if (!micOn) setMicOn(true);
    const win = window as unknown as {
      SpeechRecognition?: SpeechRecCtor;
      webkitSpeechRecognition?: SpeechRecCtor;
    };
    const RecCtor = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!RecCtor) {
      setError('Voice input is not supported in this browser. Try Chrome or Edge, or type your message below.');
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
          setPrompt((prev) => (prev ? `${prev} ${transcript}` : transcript));
        }
      };
      rec.onerror = (event) => {
        setListening(false);
        if (event?.error && event.error !== 'aborted' && event.error !== 'no-speech') {
          setError(`Microphone could not listen (${event.error}). Check browser mic permission or type below.`);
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
        setSpeakingSpeaker(null);
      }
      return next;
    });
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = prompt.trim();
    if (!text) return;

    setIsSending(true);
    setError(null);

    try {
      const response = await fetch('/api/briefing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          mode,
          companyName,
          activeTasks: tasks
            .filter((t) => t.status !== 'Completed')
            .slice(0, 6)
            .map((t) => ({ title: t.title, status: t.status, priority: t.priority })),
          recentAlerts: quarantine
            .filter((q) => q.status === 'Quarantined')
            .slice(0, 5)
            .map((q) => ({ title: q.title, category: q.category, severity: q.severity })),
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data?.error || 'Could not reach the executive board.');
        return;
      }

      const incoming: BriefingReply[] = Array.isArray(data.replies)
        ? data.replies.map((r: { speaker: BriefingReply['speaker']; role: string; text: string }) => ({
            speaker: r.speaker,
            role: r.role,
            text: r.text,
            timestamp: 'Just now',
          }))
        : [];

      if (data.actionItem) setLatestAction(String(data.actionItem));
      onAppendReplies(text, incoming, String(data.actionItem || ''));
      speakReplies(incoming);
      setPrompt('');
    } catch {
      setError('Connection to the briefing server failed. Please try again.');
    } finally {
      setIsSending(false);
    }
  };

  return (
    <section aria-labelledby="briefing-heading" className="relative">
      <div className="mb-8 flex flex-col justify-between gap-4 border-b border-white/10 pb-6 md:flex-row md:items-end">
        <div>
          <p className="text-xs tracking-[0.14em] text-zinc-400">06. Executive Call Room</p>
          <h2
            id="briefing-heading"
            className="font-display-italic mt-2 font-semibold leading-tight text-white"
            style={{ fontSize: 'clamp(2rem, 3.6vw, 3rem)' }}
          >
            Live executive briefing room
          </h2>
        </div>
        <p className="max-w-md text-sm leading-relaxed text-zinc-400">
          Discuss strategy, operations, or active security threats directly with your AI CEO, AI COO, and Security Lead.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.25fr_1fr]">
        {/* Video Call Stage */}
        <div className="flex flex-col rounded-xl border border-white/14 bg-black/85 p-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {/* Elena Vance */}
            <div className="relative overflow-hidden rounded-lg border border-white/15 bg-zinc-950 aspect-[4/5]">
              <img
                src={CEO_PORTRAIT}
                alt="Elena Vance on briefing call"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover object-top"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-3">
                <p className="font-display-italic text-lg font-semibold text-white">Elena Vance</p>
                <p className="text-[11px] text-zinc-300">AI CEO</p>
              </div>
            </div>

            {/* Tomas Lind */}
            <div className="relative overflow-hidden rounded-lg border border-white/15 bg-zinc-950 aspect-[4/5]">
              <img
                src={COO_PORTRAIT}
                alt="Tomas Lind on briefing call"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover object-top"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-3">
                <p className="font-display-italic text-lg font-semibold text-white">Tomas Lind</p>
                <p className="text-[11px] text-zinc-300">AI COO</p>
              </div>
            </div>

            {/* Sentinel Security Lead */}
            <div className="relative flex flex-col items-center justify-center rounded-lg border border-white/15 bg-zinc-950 p-4 text-center aspect-[4/5]">
              <SecuritySymbol agentId="sentinel" size={64} />
              <div className="mt-5 flex h-6 items-end gap-1" aria-hidden="true">
                {[0, 1, 2, 3, 4].map((bar) => (
                  <span
                    key={bar}
                    className={`w-1 rounded-full bg-white/80 ${isSending || micOn ? 'animate-wave-bar' : 'h-1.5 opacity-40'}`}
                    style={{ height: `${10 + ((bar * 7) % 14)}px`, animationDelay: `${bar * 0.14}s` }}
                  />
                ))}
              </div>
              <div className="absolute inset-x-0 bottom-0 p-3 text-left">
                <p className="font-display-italic text-lg font-semibold text-white">Sentinel</p>
                <p className="text-[11px] text-zinc-300">Security Lead</p>
              </div>
            </div>
          </div>

          {/* Call controls */}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const next = !micOn;
                  setMicOn(next);
                  if (!next && listening) {
                    try {
                      recognitionRef.current?.stop();
                    } catch {
                      // ignore
                    }
                    setListening(false);
                  }
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                  micOn ? 'border-white/25 bg-zinc-950 text-white' : 'border-red-500/40 bg-red-950/30 text-red-300'
                }`}
              >
                {micOn ? <Mic className="h-3.5 w-3.5" /> : <MicOff className="h-3.5 w-3.5" />}
                {micOn ? 'Mic On' : 'Muted'}
              </button>
              <button
                type="button"
                onClick={() => setCamOn((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                  camOn ? 'border-white/25 bg-zinc-950 text-white' : 'border-white/15 bg-black text-zinc-400'
                }`}
              >
                {camOn ? <Video className="h-3.5 w-3.5" /> : <VideoOff className="h-3.5 w-3.5" />}
                {camOn ? 'Camera On' : 'Camera Off'}
              </button>
              <button
                type="button"
                onClick={() => setSharing((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                  sharing ? 'border-white bg-white text-black' : 'border-white/20 bg-zinc-950 text-zinc-200'
                }`}
              >
                <Monitor className="h-3.5 w-3.5" />
                {sharing ? 'Sharing Deck' : 'Share Screen'}
              </button>
              <button
                type="button"
                onClick={handleToggleVoiceOutput}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                  voiceOutputOn ? 'border-sky-300/40 bg-sky-500/15 text-sky-200' : 'border-white/15 bg-black text-zinc-400'
                }`}
              >
                {voiceOutputOn ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
                {voiceOutputOn ? 'AI Voice On' : 'AI Voice Off'}
              </button>
            </div>
            <span className="text-xs text-zinc-400">
              {speakingSpeaker
                ? `Speaking: ${speakingSpeaker}`
                : listening
                ? 'Listening to your voice...'
                : `${companyName} Board`}
            </span>
          </div>

          {latestAction && (
            <div className="mt-4 rounded-lg border border-white/12 bg-zinc-950/80 p-3.5">
              <p className="text-[11px] text-zinc-400">Latest Board Action Item</p>
              <p className="mt-1 text-xs text-zinc-100">{latestAction}</p>
            </div>
          )}
        </div>

        {/* Live Boardroom Dialogue */}
        <div className="flex flex-col rounded-xl border border-white/14 bg-black/85 p-5">
          <div className="border-b border-white/10 pb-3">
            <h3 className="font-display-italic text-2xl font-semibold text-white">Briefing Transcript</h3>
            <p className="text-xs text-zinc-400">Grounded in your active tasks and security vault</p>
          </div>

          <div className="my-4 flex max-h-[340px] flex-1 flex-col gap-3.5 overflow-y-auto pr-1">
            {messages.map((msg, i) => (
              <div
                key={`${msg.speaker}-${i}`}
                className={`rounded-lg border p-3.5 ${
                  msg.speaker === 'Founder'
                    ? 'border-white/30 bg-white/[0.06] ml-6'
                    : 'border-white/12 bg-zinc-950/75 mr-4'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[11px] text-zinc-400">
                  <span className="font-medium text-zinc-200">
                    {msg.speaker} · {msg.role}
                  </span>
                  <span>{msg.timestamp}</span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-zinc-200">{msg.text}</p>
              </div>
            ))}
          </div>

          {error && (
            <div role="alert" className="mb-3 flex items-start gap-2 rounded-lg border border-red-500/35 bg-red-950/25 p-2.5 text-xs text-red-300">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSend} className="mt-auto flex items-center gap-2 border-t border-white/10 pt-3">
            <button
              type="button"
              onClick={toggleVoiceListen}
              title={listening ? 'Stop listening' : 'Speak into microphone'}
              aria-label={listening ? 'Stop voice input' : 'Start voice input'}
              className={`inline-flex items-center justify-center rounded-lg border px-3 py-2 text-xs font-medium transition-colors shrink-0 ${
                listening
                  ? 'border-rose-400 bg-rose-500/20 text-rose-200 animate-pulse'
                  : 'border-white/20 bg-zinc-950 text-zinc-200 hover:border-white/50 hover:text-white'
              }`}
            >
              {listening ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
            </button>
            <input
              type="text"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder={listening ? 'Listening... speak now' : 'Ask or speak to the CEO, COO, or Security Lead...'}
              className="flex-1 rounded-lg border border-white/15 bg-zinc-950 px-3.5 py-2 text-xs text-white placeholder:text-zinc-500 focus:border-white/60 focus:outline-none"
            />
            <button
              type="submit"
              disabled={isSending}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white px-4 py-2 text-xs font-semibold text-black transition-opacity hover:opacity-90 disabled:opacity-60 whitespace-nowrap"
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
