import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Lock,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { SAMPLE_SECURITY_PAYLOADS } from '../data/seed';
import {
  QuarantineItem,
  SecurityAgentId,
  SecurityAgentProfile,
  SecurityPolicy,
  SecurityScanResult,
} from '../types';
import { SecuritySymbol } from './AgentSymbols';

interface IndustrySecuritySectionProps {
  companyName: string;
  securityAgents: SecurityAgentProfile[];
  policies: SecurityPolicy[];
  quarantine: QuarantineItem[];
  lastScan: SecurityScanResult | null;
  onToggleAgent: (id: SecurityAgentId) => void;
  onTogglePolicy: (id: string) => void;
  onScanComplete: (result: SecurityScanResult) => void;
  onQuarantineFinding: (item: QuarantineItem) => void;
  onUpdateQuarantineStatus: (id: string, status: QuarantineItem['status']) => void;
  onDeleteQuarantine: (id: string) => void;
}

const DATA_TYPES = [
  'Financial JSON',
  'Customer CSV',
  'API Payload',
  'System Log',
  'Email / Message',
  'Contract / Document',
];

export const IndustrySecuritySection: React.FC<IndustrySecuritySectionProps> = ({
  companyName,
  securityAgents,
  policies,
  quarantine,
  lastScan,
  onToggleAgent,
  onTogglePolicy,
  onScanComplete,
  onQuarantineFinding,
  onUpdateQuarantineStatus,
  onDeleteQuarantine,
}) => {
  const [payload, setPayload] = useState(SAMPLE_SECURITY_PAYLOADS[0].payload);
  const [dataType, setDataType] = useState(SAMPLE_SECURITY_PAYLOADS[0].dataType);
  const [sourceLabel, setSourceLabel] = useState(SAMPLE_SECURITY_PAYLOADS[0].label);
  const [isScanning, setIsScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [vaultFilter, setVaultFilter] = useState<'all' | 'Quarantined' | 'Remediated' | 'Verified Clean'>('all');
  const [vaultSearch, setVaultSearch] = useState('');
  const [quarantinedIds, setQuarantinedIds] = useState<Record<string, boolean>>({});

  const totalScans = securityAgents.reduce((sum, a) => sum + a.scansCompleted, 0);
  const totalBlocked = securityAgents.reduce((sum, a) => sum + a.threatsBlocked, 0);
  const activeQuarantineCount = quarantine.filter((q) => q.status === 'Quarantined').length;
  const enabledPoliciesCount = policies.filter((p) => p.enabled).length;

  const filteredVault = useMemo(() => {
    const q = vaultSearch.trim().toLowerCase();
    return quarantine.filter((item) => {
      if (vaultFilter !== 'all' && item.status !== vaultFilter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.agent.toLowerCase().includes(q) ||
        item.evidence.toLowerCase().includes(q)
      );
    });
  }, [quarantine, vaultFilter, vaultSearch]);

  const handleSelectSample = (sampleId: string) => {
    const found = SAMPLE_SECURITY_PAYLOADS.find((s) => s.id === sampleId);
    if (!found) return;
    setPayload(found.payload);
    setDataType(found.dataType);
    setSourceLabel(found.label);
    setScanError(null);
  };

  const handleRunScan = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = payload.trim();
    if (!trimmed) {
      setScanError('Paste data, JSON, CSV, logs, or text before running a scan.');
      return;
    }

    setIsScanning(true);
    setScanError(null);

    try {
      const response = await fetch('/api/security/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          payload: trimmed,
          dataType,
          context: `Company: ${companyName}. Active policies: ${policies
            .filter((p) => p.enabled)
            .map((p) => p.label)
            .join('; ')}`,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        setScanError(data?.error || 'Security scan failed. Please try again.');
        return;
      }

      const result: SecurityScanResult = {
        id: `scan-${Date.now()}`,
        dataType,
        sourceLabel: sourceLabel.trim() || dataType,
        payloadPreview: trimmed.slice(0, 140),
        verdict: data.verdict,
        summary: data.summary,
        fakeDataScore: data.fakeDataScore,
        maliciousScore: data.maliciousScore,
        integrityScore: data.integrityScore,
        recommendedAction: data.recommendedAction,
        findings: Array.isArray(data.findings) ? data.findings : [],
        scannedAt: data.scannedAt || new Date().toISOString(),
      };

      onScanComplete(result);
    } catch {
      setScanError('Could not reach the security scanning server. Please try again.');
    } finally {
      setIsScanning(false);
    }
  };

  const handleQuarantineSingle = (findingId: string, findingTitle: string, category: string, severity: string, evidence: string, agent: string) => {
    if (!lastScan) return;
    onQuarantineFinding({
      id: `q-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      title: findingTitle,
      dataType: lastScan.dataType,
      category,
      severity,
      status: 'Quarantined',
      fakeDataScore: lastScan.fakeDataScore,
      maliciousScore: lastScan.maliciousScore,
      evidence,
      agent,
      timestamp: 'Just now',
    });
    setQuarantinedIds((prev) => ({ ...prev, [findingId]: true }));
  };

  const handleQuarantineScan = () => {
    if (!lastScan) return;
    const primary = lastScan.findings[0];
    onQuarantineFinding({
      id: `q-${Date.now()}`,
      title: primary ? primary.title : `${lastScan.sourceLabel} flagged as ${lastScan.verdict}`,
      dataType: lastScan.dataType,
      category: primary ? primary.category : lastScan.fakeDataScore >= lastScan.maliciousScore ? 'Fake Data' : 'Malicious Payload',
      severity: lastScan.verdict === 'Critical Threat' ? 'Critical' : lastScan.verdict === 'Suspicious' ? 'High' : 'Low',
      status: lastScan.verdict === 'Clean' ? 'Verified Clean' : 'Quarantined',
      fakeDataScore: lastScan.fakeDataScore,
      maliciousScore: lastScan.maliciousScore,
      evidence: primary?.evidence || lastScan.payloadPreview,
      agent: primary?.agent || 'Sentinel',
      timestamp: 'Just now',
    });
    setQuarantinedIds((prev) => ({ ...prev, [lastScan.id]: true }));
  };

  const severityTone = (severity: string) => {
    const s = severity.toLowerCase();
    if (s === 'critical') return 'text-red-400';
    if (s === 'high') return 'text-amber-300';
    if (s === 'medium') return 'text-zinc-200';
    return 'text-emerald-400';
  };

  const verdictTone = (verdict: string) => {
    if (verdict === 'Critical Threat') return 'text-red-400 border-red-500/40 bg-red-950/20';
    if (verdict === 'Suspicious') return 'text-amber-300 border-amber-400/35 bg-amber-950/20';
    return 'text-emerald-400 border-emerald-400/35 bg-emerald-950/15';
  };

  return (
    <section aria-labelledby="security-heading" className="relative">
      {/* Chapter Header */}
      <div className="mb-8 flex flex-col justify-between gap-4 border-b border-white/10 pb-6 md:flex-row md:items-end">
        <div>
          <p className="text-xs tracking-[0.14em] text-zinc-400">03. Industry Security</p>
          <h2
            id="security-heading"
            className="font-display-italic mt-2 font-semibold leading-tight text-white"
            style={{ fontSize: 'clamp(2rem, 3.6vw, 3rem)' }}
          >
            Data integrity &amp; threat shield
          </h2>
        </div>
        <p className="max-w-md text-sm leading-relaxed text-zinc-400">
          Built for entrepreneurs and industry-level teams. Dedicated security agents inspect incoming company data for fake records, malicious payloads, and leaked secrets.
        </p>
      </div>

      {/* 4-Column Protection Summary Strip */}
      <div className="mb-8 grid grid-cols-2 divide-y divide-white/10 rounded-xl border border-white/12 bg-black/75 lg:grid-cols-4 lg:divide-x lg:divide-y-0">
        <div className="p-5">
          <p className="text-xs text-zinc-400">Records scanned</p>
          <p className="font-mono mt-1.5 text-2xl font-medium text-white tabular-nums">{totalScans}</p>
        </div>
        <div className="p-5">
          <p className="text-xs text-zinc-400">Threats neutralized</p>
          <p className="font-mono mt-1.5 text-2xl font-medium text-white tabular-nums">{totalBlocked}</p>
        </div>
        <div className="p-5">
          <p className="text-xs text-zinc-400">Active quarantine</p>
          <p className="font-mono mt-1.5 text-2xl font-medium text-white tabular-nums">{activeQuarantineCount}</p>
        </div>
        <div className="p-5">
          <p className="text-xs text-zinc-400">Defense rules active</p>
          <p className="font-mono mt-1.5 text-2xl font-medium text-white tabular-nums">
            {enabledPoliciesCount}/{policies.length}
          </p>
        </div>
      </div>

      {/* Top 4 Security AI Agents */}
      <div className="mb-8 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        {securityAgents.map((agent) => (
          <article
            key={agent.id}
            className={`flex flex-col justify-between rounded-xl border bg-black/80 p-5 transition-colors ${
              agent.enabled ? 'border-white/18' : 'border-white/8 opacity-60'
            }`}
          >
            <div>
              <div className="flex items-start justify-between gap-3">
                <SecuritySymbol agentId={agent.id} size={42} />
                <button
                  type="button"
                  onClick={() => onToggleAgent(agent.id)}
                  className={`rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                    agent.enabled
                      ? 'border-white/30 bg-white/10 text-white hover:bg-white/20'
                      : 'border-white/15 text-zinc-400 hover:text-white'
                  }`}
                >
                  {agent.enabled ? 'Active' : 'Paused'}
                </button>
              </div>
              <h3 className="font-display-italic mt-3 text-2xl font-semibold text-white">{agent.name}</h3>
              <p className="text-xs text-zinc-300">{agent.title}</p>
              <p className="mt-2 text-xs leading-relaxed text-zinc-400">{agent.specialty}</p>
            </div>

            <div className="mt-4 border-t border-white/10 pt-3">
              <p className="text-[11px] text-zinc-400">{agent.detectionFocus.join(' · ')}</p>
              <p className="mt-1.5 font-mono text-xs text-zinc-300 tabular-nums">
                {agent.scansCompleted} scans · {agent.threatsBlocked} blocked
              </p>
            </div>
          </article>
        ))}
      </div>

      {/* Live AI-Powered Fake & Malicious Data Scanner */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.1fr_1fr]">
        <form
          onSubmit={handleRunScan}
          className="flex flex-col rounded-xl border border-white/16 bg-black/85 p-6"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-white/10 pb-4">
            <div>
              <h3 className="font-display-italic text-2xl font-semibold text-white">
                Analyze Data for Threats &amp; Fake Records
              </h3>
              <p className="mt-0.5 text-xs text-zinc-400">
                Paste JSON, CSV, financial rows, emails, API requests, or system logs for live AI inspection.
              </p>
            </div>
          </div>

          {/* One-click sample test cases */}
          <div className="mt-4 flex flex-wrap gap-2">
            {SAMPLE_SECURITY_PAYLOADS.map((sample) => (
              <button
                key={sample.id}
                type="button"
                onClick={() => handleSelectSample(sample.id)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  sourceLabel === sample.label
                    ? 'border-white bg-white text-black'
                    : 'border-white/15 bg-zinc-950 text-zinc-300 hover:border-white/45 hover:text-white'
                }`}
              >
                {sample.label}
              </button>
            ))}
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="scan-source-label" className="mb-1 block text-xs text-zinc-400">
                Record label
              </label>
              <input
                id="scan-source-label"
                type="text"
                value={sourceLabel}
                onChange={(e) => setSourceLabel(e.target.value)}
                placeholder="e.g. Vendor Q4 export"
                className="w-full rounded-lg border border-white/15 bg-zinc-950 px-3 py-2 text-xs text-white placeholder:text-zinc-500 focus:border-white/60 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="scan-data-type" className="mb-1 block text-xs text-zinc-400">
                Data format
              </label>
              <select
                id="scan-data-type"
                value={dataType}
                onChange={(e) => setDataType(e.target.value)}
                className="w-full rounded-lg border border-white/15 bg-zinc-950 px-3 py-2 text-xs text-white focus:border-white/60 focus:outline-none"
              >
                {DATA_TYPES.map((dt) => (
                  <option key={dt} value={dt}>
                    {dt}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-4 flex-1">
            <label htmlFor="scan-payload" className="mb-1 block text-xs text-zinc-400">
              Payload or dataset to inspect
            </label>
            <textarea
              id="scan-payload"
              rows={9}
              value={payload}
              onChange={(e) => setPayload(e.target.value)}
              placeholder="Paste JSON records, CSV lines, API requests, emails, or logs..."
              className="w-full rounded-lg border border-white/15 bg-zinc-950 p-3.5 font-mono text-xs leading-relaxed text-zinc-100 placeholder:text-zinc-500 focus:border-white/60 focus:outline-none"
            />
          </div>

          {scanError && (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2.5 rounded-lg border border-red-500/35 bg-red-950/25 p-3 text-xs text-red-300"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{scanError}</span>
            </div>
          )}

          <div className="mt-4 flex items-center justify-between gap-3">
            <span className="font-mono text-xs text-zinc-500 tabular-nums">
              {payload.length.toLocaleString()} / 20,000 chars
            </span>
            <button
              type="submit"
              disabled={isScanning}
              className="inline-flex items-center gap-2 rounded-lg bg-white px-5 py-2.5 text-xs font-semibold text-black transition-opacity hover:opacity-90 disabled:opacity-60 whitespace-nowrap"
            >
              {isScanning ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Scanning payload...
                </>
              ) : (
                <>
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Run Security Scan
                </>
              )}
            </button>
          </div>
        </form>

        {/* Scan Findings Panel */}
        <div className="flex flex-col rounded-xl border border-white/16 bg-black/85 p-6">
          <div className="flex items-center justify-between border-b border-white/10 pb-4">
            <h3 className="font-display-italic text-2xl font-semibold text-white">Inspection Report</h3>
            {lastScan && (
              <span className={`rounded-md border px-2.5 py-1 text-xs font-medium ${verdictTone(lastScan.verdict)}`}>
                {lastScan.verdict}
              </span>
            )}
          </div>

          {isScanning ? (
            <div className="flex flex-1 flex-col items-center justify-center py-12 text-center">
              <Loader2 className="h-7 w-7 animate-spin text-white/80" />
              <p className="mt-4 font-display-italic text-xl text-white">
                Inspecting for fake &amp; malicious patterns
              </p>
              <p className="mt-1 text-xs text-zinc-400">
                Sentinel, Aegis, Cipher, and Veritas are auditing your payload.
              </p>
            </div>
          ) : !lastScan ? (
            <div className="flex flex-1 flex-col items-center justify-center py-12 text-center">
              <Lock className="h-7 w-7 text-zinc-500" strokeWidth={1.4} />
              <p className="mt-4 font-display-italic text-xl text-zinc-200">
                Ready for live inspection
              </p>
              <p className="mt-1 max-w-xs text-xs leading-relaxed text-zinc-400">
                Select one of the sample datasets on the left or paste your own company data to run an AI integrity and threat audit.
              </p>
            </div>
          ) : (
            <div className="mt-4 flex flex-1 flex-col">
              {/* 3 Risk Meters */}
              <div className="grid grid-cols-3 gap-3 border-b border-white/10 pb-4">
                <div>
                  <p className="text-[11px] text-zinc-400">Fake Data Risk</p>
                  <p className="font-mono mt-1 text-xl font-medium text-white tabular-nums">
                    {lastScan.fakeDataScore}%
                  </p>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-zinc-900">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        lastScan.fakeDataScore >= 60 ? 'bg-red-400' : lastScan.fakeDataScore >= 30 ? 'bg-amber-300' : 'bg-emerald-400'
                      }`}
                      style={{ width: `${lastScan.fakeDataScore}%` }}
                    />
                  </div>
                </div>
                <div>
                  <p className="text-[11px] text-zinc-400">Malicious Risk</p>
                  <p className="font-mono mt-1 text-xl font-medium text-white tabular-nums">
                    {lastScan.maliciousScore}%
                  </p>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-zinc-900">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        lastScan.maliciousScore >= 60 ? 'bg-red-400' : lastScan.maliciousScore >= 30 ? 'bg-amber-300' : 'bg-emerald-400'
                      }`}
                      style={{ width: `${lastScan.maliciousScore}%` }}
                    />
                  </div>
                </div>
                <div>
                  <p className="text-[11px] text-zinc-400">Data Integrity</p>
                  <p className="font-mono mt-1 text-xl font-medium text-white tabular-nums">
                    {lastScan.integrityScore}%
                  </p>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-zinc-900">
                    <div
                      className="h-full rounded-full bg-white transition-all duration-300"
                      style={{ width: `${lastScan.integrityScore}%` }}
                    />
                  </div>
                </div>
              </div>

              <p className="mt-4 text-sm leading-relaxed text-zinc-200">{lastScan.summary}</p>
              <p className="mt-2 text-xs text-zinc-400">
                Recommended: <span className="text-zinc-200">{lastScan.recommendedAction}</span>
              </p>

              {/* Detailed findings */}
              <div className="mt-4 flex max-h-[260px] flex-col gap-3 overflow-y-auto pr-1">
                {lastScan.findings.length === 0 ? (
                  <div className="flex items-center gap-2 rounded-lg border border-emerald-500/25 bg-emerald-950/15 p-3.5 text-xs text-emerald-300">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span>No fake entries, malicious payloads, or exposed secrets detected.</span>
                  </div>
                ) : (
                  lastScan.findings.map((finding) => {
                    const alreadyQ = quarantinedIds[finding.id];
                    return (
                      <div key={finding.id} className="rounded-lg border border-white/12 bg-zinc-950/80 p-3.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-xs font-medium text-white">{finding.title}</p>
                            <p className="mt-0.5 text-[11px] text-zinc-400">
                              <span className={severityTone(finding.severity)}>{finding.severity}</span> · {finding.category} · {finding.agent}
                            </p>
                          </div>
                          <button
                            type="button"
                            disabled={alreadyQ}
                            onClick={() =>
                              handleQuarantineSingle(
                                finding.id,
                                finding.title,
                                finding.category,
                                finding.severity,
                                finding.evidence,
                                finding.agent,
                              )
                            }
                            className="shrink-0 rounded border border-white/20 px-2.5 py-1 text-[11px] text-zinc-200 transition-colors hover:border-white hover:text-white disabled:opacity-50 whitespace-nowrap"
                          >
                            {alreadyQ ? 'Logged' : 'Quarantine'}
                          </button>
                        </div>
                        {finding.evidence && (
                          <p className="mt-2 truncate rounded bg-black px-2 py-1 font-mono text-[11px] text-zinc-300">
                            {finding.evidence}
                          </p>
                        )}
                        <p className="mt-2 text-xs leading-relaxed text-zinc-400">{finding.explanation}</p>
                        <p className="mt-1 text-[11px] text-zinc-300">Fix: {finding.remediation}</p>
                      </div>
                    );
                  })
                )}
              </div>

              <div className="mt-auto pt-4 flex items-center justify-between gap-3 border-t border-white/10">
                <span className="text-xs text-zinc-500">
                  {lastScan.sourceLabel} · {lastScan.dataType}
                </span>
                <button
                  type="button"
                  disabled={quarantinedIds[lastScan.id]}
                  onClick={handleQuarantineScan}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/30 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-white hover:text-black disabled:opacity-50 whitespace-nowrap"
                >
                  <ShieldAlert className="h-3.5 w-3.5" />
                  {quarantinedIds[lastScan.id]
                    ? 'Saved to Vault'
                    : lastScan.verdict === 'Clean'
                    ? 'Log Verified Clean'
                    : 'Quarantine Entire Payload'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Quarantine Vault Table + Platform Protection Controls */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[1.45fr_1fr]">
        <div className="rounded-xl border border-white/12 bg-black/80 p-5">
          <div className="mb-4 flex flex-col gap-3 border-b border-white/10 pb-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="font-display-italic text-2xl font-semibold text-white">Quarantine Vault</h3>
              <p className="text-xs text-zinc-400 tabular-nums">
                {filteredVault.length} records in audit log
              </p>
            </div>
            <div className="relative w-full sm:w-56">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
              <input
                type="text"
                value={vaultSearch}
                onChange={(e) => setVaultSearch(e.target.value)}
                placeholder="Search threats..."
                className="w-full rounded-lg border border-white/15 bg-zinc-950 py-1.5 pl-8 pr-3 text-xs text-white placeholder:text-zinc-500 focus:border-white/50 focus:outline-none"
              />
            </div>
          </div>

          {/* Filter buttons */}
          <div className="mb-4 flex flex-wrap gap-1.5">
            {(['all', 'Quarantined', 'Remediated', 'Verified Clean'] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setVaultFilter(status)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  vaultFilter === status
                    ? 'bg-white text-black'
                    : 'bg-zinc-950 text-zinc-400 hover:text-white'
                }`}
              >
                {status === 'all' ? 'All Records' : status}
              </button>
            ))}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[580px] text-left text-xs">
              <thead className="border-b border-white/10 text-zinc-400">
                <tr>
                  <th className="py-2.5 pr-3 font-medium">Finding</th>
                  <th className="py-2.5 pr-3 font-medium">Category</th>
                  <th className="py-2.5 pr-3 font-medium">Risk</th>
                  <th className="py-2.5 pr-3 font-medium">Status</th>
                  <th className="py-2.5 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/8">
                {filteredVault.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-zinc-500">
                      No matching security records found.
                    </td>
                  </tr>
                ) : (
                  filteredVault.map((item) => (
                    <tr key={item.id} className="hover:bg-white/[0.03]">
                      <td className="py-3 pr-3">
                        <p className="font-medium text-zinc-100">{item.title}</p>
                        <p className="mt-0.5 max-w-[260px] truncate text-[11px] text-zinc-500">
                          {item.agent} · {item.dataType} · {item.timestamp}
                        </p>
                      </td>
                      <td className="py-3 pr-3 text-zinc-300 whitespace-nowrap">{item.category}</td>
                      <td className="py-3 pr-3 font-mono tabular-nums whitespace-nowrap">
                        <span className={severityTone(item.severity)}>{item.severity}</span>
                      </td>
                      <td className="py-3 pr-3 text-zinc-200 whitespace-nowrap">{item.status}</td>
                      <td className="py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          {item.status === 'Quarantined' && (
                            <button
                              type="button"
                              onClick={() => onUpdateQuarantineStatus(item.id, 'Remediated')}
                              className="text-zinc-200 underline underline-offset-4 hover:text-white"
                            >
                              Remediate
                            </button>
                          )}
                          <button
                            type="button"
                            aria-label={`Delete ${item.title}`}
                            onClick={() => onDeleteQuarantine(item.id)}
                            className="p-1 text-zinc-500 hover:text-red-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Platform Protection Controls */}
        <div className="rounded-xl border border-white/12 bg-black/80 p-5">
          <div className="mb-4 border-b border-white/10 pb-4">
            <h3 className="font-display-italic text-2xl font-semibold text-white">Protection Policies</h3>
            <p className="text-xs text-zinc-400">
              Rules enforced automatically across {companyName} workflows
            </p>
          </div>
          <div className="divide-y divide-white/10">
            {policies.map((pol) => (
              <div key={pol.id} className="flex items-start justify-between gap-4 py-4">
                <div>
                  <p className="text-sm font-medium text-zinc-100">{pol.label}</p>
                  <p className="mt-1 text-xs leading-relaxed text-zinc-400">{pol.description}</p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={pol.enabled}
                  aria-label={pol.label}
                  onClick={() => onTogglePolicy(pol.id)}
                  className={`relative mt-0.5 h-6 w-11 shrink-0 rounded-full border transition-colors ${
                    pol.enabled ? 'border-white bg-white' : 'border-white/25 bg-zinc-900'
                  }`}
                >
                  <span
                    className={`block h-4 w-4 rounded-full transition-transform ${
                      pol.enabled ? 'translate-x-5 bg-black' : 'translate-x-1 bg-zinc-400'
                    }`}
                  />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
