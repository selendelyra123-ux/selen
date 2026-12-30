import React, { useState } from 'react';
import { ArrowRight, Building2, Download, FileText, ShieldCheck, Sparkles } from 'lucide-react';
import { MODE_META } from '../data/seed';
import { WorkspaceMode } from '../types';
import { CelestialBackdrop } from './CelestialBackdrop';

interface EntryGateProps {
  initialCompany: string;
  onSelectMode: (mode: WorkspaceMode, companyName: string) => void;
  onDownloadPpt?: () => Promise<void>;
  onDownloadPdf?: () => Promise<void>;
}

const MODE_ORDER: WorkspaceMode[] = ['startup', 'entrepreneur', 'security'];

export const EntryGate: React.FC<EntryGateProps> = ({
  initialCompany,
  onSelectMode,
  onDownloadPpt,
  onDownloadPdf,
}) => {
  const [companyName, setCompanyName] = useState(initialCompany);
  const [downloadingPpt, setDownloadingPpt] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  const handleEnter = (mode: WorkspaceMode) => {
    const clean = companyName.trim() || MODE_META[mode].defaultCompany;
    onSelectMode(mode, clean);
  };

  const renderIcon = (mode: WorkspaceMode) => {
    if (mode === 'startup') return <Sparkles className="h-4 w-4 text-white" strokeWidth={1.6} />;
    if (mode === 'entrepreneur') return <Building2 className="h-4 w-4 text-white" strokeWidth={1.6} />;
    return <ShieldCheck className="h-4 w-4 text-white" strokeWidth={1.6} />;
  };

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center px-6 py-12 text-white">
      <CelestialBackdrop moonSize="hero" showMoon />

      <div className="relative z-10 w-full max-w-5xl">
        {/* Shiny calligraphic wordmark */}
        <div className="mb-10 text-center">
          <p className="font-display-italic text-crystal-shine text-4xl font-semibold tracking-wide">
            Cadence
          </p>
          <p className="font-monument mt-1.5 text-[11px] uppercase text-white/90">
            AI Business Intelligence &amp; Secure Edge AI
          </p>
        </div>

        {/* Luminous pearl-diamond hero question */}
        <div className="mx-auto max-w-3xl text-center">
          <h1
            className="font-display-italic text-crystal-shine font-bold leading-[1.06]"
            style={{ fontSize: 'clamp(2.7rem, 5.6vw, 4.75rem)' }}
          >
            Are you a Startup or an Entrepreneur?
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-sm leading-relaxed text-zinc-200 sm:text-[15px]">
            Turn startup ideas into clear direction with your AI CEO &amp; COO, grow sales, finance, and marketing — and secure industrial data with Edge AI cybersecurity.
          </p>
        </div>

        {/* Illuminated company name input */}
        <div className="mx-auto mt-7 flex max-w-sm items-center gap-2 border-b border-white/35 pb-2 focus-within:border-white transition-colors">
          <label htmlFor="entry-company-name" className="sr-only">
            Company or venture name
          </label>
          <input
            id="entry-company-name"
            type="text"
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
            placeholder="Name your company or venture (optional)"
            className="w-full bg-transparent text-center text-sm font-medium text-white placeholder:text-zinc-300/75 focus:outline-none"
          />
        </div>

        {/* Three luminous obsidian-crystal selection cards */}
        <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-3 items-stretch">
          {MODE_ORDER.map((mode) => {
            const meta = MODE_META[mode];
            const isSecurity = mode === 'security';
            return (
              <button
                key={mode}
                type="button"
                onClick={() => handleEnter(mode)}
                className={`group relative flex flex-col justify-between rounded-xl border p-6 text-left backdrop-blur-md transition-all duration-200 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white ${
                  isSecurity
                    ? 'border-white/35 bg-black/75 hover:border-white/85 hover:bg-zinc-950/85'
                    : 'border-white/24 bg-black/75 hover:border-white/75 hover:bg-zinc-950/85'
                }`}
                style={{
                  boxShadow:
                    'inset 0 1px 0 rgba(255,255,255,0.22), 0 16px 40px rgba(0,0,0,0.55)',
                }}
              >
                {/* Sparkling corner crystal star */}
                <svg
                  aria-hidden="true"
                  className="pointer-events-none absolute right-4 top-4 h-3 w-3 opacity-75 transition-all duration-200 group-hover:scale-125 group-hover:opacity-100"
                  viewBox="0 0 16 16"
                  fill="none"
                >
                  <path d="M8 0L9.2 6.8L16 8L9.2 9.2L8 16L6.8 9.2L0 8L6.8 6.8L8 0Z" fill="#ffffff" />
                </svg>

                <div>
                  <div className="flex items-center gap-2 text-xs font-medium text-zinc-200">
                    {renderIcon(mode)}
                    <span>{meta.eyebrow}</span>
                  </div>

                  <h2 className="font-display-italic text-crystal-shine mt-4 text-3xl font-bold leading-tight">
                    {meta.label}
                  </h2>

                  <p className="mt-2 text-sm font-semibold text-white">{meta.headline}</p>
                  <p className="mt-2 text-xs leading-relaxed text-zinc-200">{meta.summary}</p>
                </div>

                <div className="mt-6 flex items-center justify-between border-t border-white/20 pt-4 text-xs font-semibold text-white">
                  <span className="whitespace-nowrap">{meta.cta}</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" />
                </div>
              </button>
            );
          })}
        </div>

        {/* Crisp luminous summary metadata */}
        <div className="mt-10 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs font-medium text-zinc-200">
          <span>AI CEO &amp; COO Board</span>
          <span aria-hidden="true" className="text-white/50">·</span>
          <span>9 Specialized Departments</span>
          <span aria-hidden="true" className="text-white/50">·</span>
          <span>OT/IT Secure Edge AI</span>
          <span aria-hidden="true" className="text-white/50">·</span>
          <span>Executive Briefing Room</span>
        </div>

        {(onDownloadPpt || onDownloadPdf) && (
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            {onDownloadPpt && (
              <button
                type="button"
                disabled={downloadingPpt}
                onClick={async () => {
                  setDownloadingPpt(true);
                  try {
                    await onDownloadPpt();
                  } finally {
                    setDownloadingPpt(false);
                  }
                }}
                className="inline-flex items-center gap-2 rounded-lg border border-sky-300/45 bg-black/75 px-4 py-2 text-xs font-semibold text-sky-200 backdrop-blur-md transition-colors hover:border-sky-200 hover:bg-sky-400/15 disabled:opacity-50 whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5" />
                {downloadingPpt ? 'Creating PowerPoint...' : 'Download 12-Slide Cosmic PPT (.pptx)'}
              </button>
            )}
            {onDownloadPdf && (
              <button
                type="button"
                disabled={downloadingPdf}
                onClick={async () => {
                  setDownloadingPdf(true);
                  try {
                    await onDownloadPdf();
                  } finally {
                    setDownloadingPdf(false);
                  }
                }}
                className="inline-flex items-center gap-2 rounded-lg border border-emerald-300/45 bg-black/75 px-4 py-2 text-xs font-semibold text-emerald-200 backdrop-blur-md transition-colors hover:border-emerald-200 hover:bg-emerald-400/15 disabled:opacity-50 whitespace-nowrap"
              >
                <FileText className="h-3.5 w-3.5" />
                {downloadingPdf ? 'Creating PDF...' : 'Download 12-Page Cosmic PDF (.pdf)'}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
