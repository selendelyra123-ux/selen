import React, { useEffect, useState } from 'react';
import { Activity, AlertTriangle, Loader2, RefreshCw, ShieldCheck } from 'lucide-react';
import { EdgeScanBatchRecord, NetworkDevice, NetworkZone } from '../types';

interface EdgeStatusMeta {
  connectedGateway?: boolean;
  mode?: string;
  engine?: string;
  model?: string;
  n_estimators?: number;
  sample_size?: number;
  training_count?: number;
  threshold?: number;
  trained_at?: string;
}

interface EdgeAICentreSectionProps {
  devices: NetworkDevice[];
  simulationMode: boolean;
  lastEdgeBatch: EdgeScanBatchRecord[];
  onBatchAnalyzed: (results: EdgeScanBatchRecord[], injectedDeviceId?: string) => void;
}

export const EdgeAICentreSection: React.FC<EdgeAICentreSectionProps> = ({
  devices,
  simulationMode,
  lastEdgeBatch,
  onBatchAnalyzed,
}) => {
  const [status, setStatus] = useState<EdgeStatusMeta | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isRetraining, setIsRetraining] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Manual telemetry sample probe
  const [probeDevice, setProbeDevice] = useState(devices[0]?.id ?? 'dev-ot-scada');
  const [probeZone, setProbeZone] = useState<NetworkZone>('OT');
  const [packetRate, setPacketRate] = useState(112);
  const [bytesPerSec, setBytesPerSec] = useState(64000);
  const [failedAuth, setFailedAuth] = useState(5);
  const [crossZone, setCrossZone] = useState(3);
  const [latencyMs, setLatencyMs] = useState(38);
  const [portEntropy, setPortEntropy] = useState(2.9);

  const fetchStatus = async () => {
    try {
      const resp = await fetch('/api/edge/status');
      if (resp.ok) {
        setStatus(await resp.json());
      }
    } catch {
      // silent
    }
  };

  useEffect(() => {
    fetchStatus();
  }, []);

  const runAnalysis = async (
    records: {
      device_id: string;
      zone: NetworkZone;
      packet_rate_hz: number;
      bytes_per_sec: number;
      failed_auth_count: number;
      cross_zone_attempts: number;
      latency_ms: number;
      port_entropy: number;
    }[],
    successMessage: string,
    injectedDeviceId?: string,
  ) => {
    setIsAnalyzing(true);
    setError(null);
    setNotice(null);
    try {
      const resp = await fetch('/api/edge/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ records }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setError(data?.error || 'Edge AI analysis failed.');
        return;
      }
      const mapped: EdgeScanBatchRecord[] = (data.results ?? []).map(
        (r: Record<string, unknown>, idx: number) => ({
          id: `edge-${Date.now()}-${idx}`,
          device_id: String(r.device_id || ''),
          zone: (r.zone === 'OT' || r.zone === 'DMZ' ? r.zone : 'IT') as NetworkZone,
          anomaly_score: Number(r.anomaly_score || 0),
          raw_score: Number(r.raw_score || 0),
          is_anomaly: Boolean(r.is_anomaly),
          classification: String(r.classification || 'Normal') as EdgeScanBatchRecord['classification'],
          severity: String(r.severity || 'Low') as EdgeScanBatchRecord['severity'],
          reasons: Array.isArray(r.reasons) ? r.reasons.map(String) : [],
          timestamp: String(r.timestamp || new Date().toISOString()),
          engine: String(r.engine || data.engine || 'server-ts-isolation-forest'),
        }),
      );
      onBatchAnalyzed(mapped, injectedDeviceId);
      setNotice(successMessage);
    } catch {
      setError('Could not connect to the Edge AI detection API.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleScanAllDevices = () => {
    const records = devices.map((d) => ({
      device_id: d.id,
      zone: d.zone,
      packet_rate_hz: d.packetRateHz,
      bytes_per_sec: d.bytesPerSec,
      failed_auth_count: d.failedAuthCount,
      cross_zone_attempts: d.crossZoneAttempts,
      latency_ms: d.latencyMs,
      port_entropy: d.portEntropy,
    }));
    runAnalysis(
      records,
      `Analyzed ${records.length} connected devices through the Isolation Forest engine.`,
    );
  };

  const handleSimulateCrossZoneSpike = () => {
    const target = devices.find((d) => d.zone === 'OT') ?? devices[0];
    if (!target) return;
    runAnalysis(
      [
        {
          device_id: target.id,
          zone: target.zone,
          packet_rate_hz: 138,
          bytes_per_sec: 84200,
          failed_auth_count: 7,
          cross_zone_attempts: 4,
          latency_ms: 48,
          port_entropy: 3.45,
        },
      ],
      `Injected simulated cross-zone spike on ${target.name} and scored it with Isolation Forest.`,
      target.id,
    );
  };

  const handleProbeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runAnalysis(
      [
        {
          device_id: probeDevice,
          zone: probeZone,
          packet_rate_hz: packetRate,
          bytes_per_sec: bytesPerSec,
          failed_auth_count: failedAuth,
          cross_zone_attempts: crossZone,
          latency_ms: latencyMs,
          port_entropy: portEntropy,
        },
      ],
      'Scored custom telemetry vector against the active Isolation Forest baseline.',
    );
  };

  const handleRetrain = async () => {
    setIsRetraining(true);
    setError(null);
    setNotice(null);
    try {
      const resp = await fetch('/api/edge/retrain', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setError(data?.error || 'Could not retrain baseline model.');
        return;
      }
      setStatus((prev) => ({ ...prev, ...data.metadata }));
      setNotice('Retrained local Isolation Forest baseline across 160 normal OT/IT telemetry samples.');
    } catch {
      setError('Failed to reach retrain endpoint.');
    } finally {
      setIsRetraining(false);
    }
  };

  const severityColor = (sev: string) => {
    if (sev === 'Critical') return 'text-red-400';
    if (sev === 'High') return 'text-amber-300';
    if (sev === 'Medium') return 'text-zinc-200';
    return 'text-emerald-400';
  };

  return (
    <section aria-labelledby="edge-ai-heading" className="space-y-8">
      <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-6 md:flex-row md:items-end">
        <div>
          <p className="text-xs tracking-[0.14em] text-zinc-400">
            PS-06 · OT/IT Convergence · {simulationMode ? 'Simulated Monitoring Mode' : 'Local Edge Mode'}
          </p>
          <h1
            id="edge-ai-heading"
            className="font-display-italic mt-2 font-semibold leading-tight text-white"
            style={{ fontSize: 'clamp(2rem, 3.6vw, 3rem)' }}
          >
            Secure Edge AI Detection Engine
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={isAnalyzing}
            onClick={handleScanAllDevices}
            className="inline-flex items-center gap-1.5 rounded-lg bg-white px-4 py-2 text-xs font-semibold text-black hover:opacity-90 disabled:opacity-60 whitespace-nowrap"
          >
            {isAnalyzing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ShieldCheck className="h-3.5 w-3.5" />}
            Scan All Devices
          </button>
          <button
            type="button"
            disabled={isAnalyzing}
            onClick={handleSimulateCrossZoneSpike}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/25 bg-black px-4 py-2 text-xs font-medium text-white hover:border-white disabled:opacity-60 whitespace-nowrap"
          >
            <Activity className="h-3.5 w-3.5" />
            Simulate Spike
          </button>
          <button
            type="button"
            disabled={isRetraining}
            onClick={handleRetrain}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/18 bg-zinc-950 px-3.5 py-2 text-xs font-medium text-zinc-200 hover:border-white/50 disabled:opacity-60 whitespace-nowrap"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isRetraining ? 'animate-spin' : ''}`} />
            Retrain Baseline
          </button>
        </div>
      </div>

      {/* Model Runtime Summary */}
      <div className="grid grid-cols-2 divide-y divide-white/10 rounded-xl border border-white/12 bg-black/80 lg:grid-cols-4 lg:divide-x lg:divide-y-0">
        <div className="p-5">
          <p className="text-xs text-zinc-400">Active engine</p>
          <p className="mt-1.5 text-sm font-medium text-white">
            {status?.connectedGateway ? 'Python FastAPI · Scikit-learn' : 'Server Isolation Forest'}
          </p>
          <p className="mt-1 text-[11px] text-zinc-500">Not a chatbot — real iTree scoring</p>
        </div>
        <div className="p-5">
          <p className="text-xs text-zinc-400">Isolation trees</p>
          <p className="font-mono mt-1.5 text-2xl font-medium text-white tabular-nums">
            {status?.n_estimators ?? 48}
          </p>
          <p className="mt-1 text-[11px] text-zinc-500 tabular-nums">
            {status?.training_count ?? 160} baseline samples
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs text-zinc-400">Anomaly threshold</p>
          <p className="font-mono mt-1.5 text-2xl font-medium text-white tabular-nums">
            {status?.threshold ?? 0.61}
          </p>
          <p className="mt-1 text-[11px] text-zinc-500">Normalized score 0–100</p>
        </div>
        <div className="p-5">
          <p className="text-xs text-zinc-400">Python Docker gateway</p>
          <p className="mt-1.5 text-sm font-medium text-zinc-200">
            {status?.connectedGateway ? 'Connected' : 'Ready via /edge-ai'}
          </p>
          <p className="mt-1 text-[11px] text-zinc-500">Set EDGE_AI_URL to attach</p>
        </div>
      </div>

      {error && (
        <div role="alert" className="flex items-start gap-2.5 rounded-lg border border-red-500/35 bg-red-950/25 p-3.5 text-xs text-red-300">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {notice && (
        <div className="rounded-lg border border-white/20 bg-zinc-950 px-4 py-3 text-xs text-zinc-200">
          {notice}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_1.35fr]">
        {/* Custom Telemetry Test Vector */}
        <form onSubmit={handleProbeSubmit} className="rounded-xl border border-white/14 bg-black/85 p-5 space-y-4">
          <div className="border-b border-white/10 pb-3">
            <h2 className="font-display-italic text-2xl font-semibold text-white">
              Analyze Custom Telemetry Sample
            </h2>
            <p className="text-xs text-zinc-400">
              Send real feature values to the Isolation Forest model and inspect anomaly deviations.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <label className="block">
              <span className="mb-1 block text-zinc-400">Device</span>
              <select
                value={probeDevice}
                onChange={(e) => setProbeDevice(e.target.value)}
                className="w-full rounded-lg border border-white/15 bg-zinc-950 px-2.5 py-2 text-white focus:border-white/50 focus:outline-none"
              >
                {devices.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="mb-1 block text-zinc-400">Zone</span>
              <select
                value={probeZone}
                onChange={(e) => setProbeZone(e.target.value as NetworkZone)}
                className="w-full rounded-lg border border-white/15 bg-zinc-950 px-2.5 py-2 text-white focus:border-white/50 focus:outline-none"
              >
                <option value="IT">IT Zone</option>
                <option value="DMZ">DMZ Gateway</option>
                <option value="OT">OT Zone</option>
              </select>
            </label>
            <label className="block">
              <span className="mb-1 block text-zinc-400">Packet rate (Hz)</span>
              <input type="number" min={0} value={packetRate} onChange={(e) => setPacketRate(Number(e.target.value))} className="w-full rounded-lg border border-white/15 bg-zinc-950 px-2.5 py-2 font-mono text-white tabular-nums" />
            </label>
            <label className="block">
              <span className="mb-1 block text-zinc-400">Bytes / sec</span>
              <input type="number" min={0} value={bytesPerSec} onChange={(e) => setBytesPerSec(Number(e.target.value))} className="w-full rounded-lg border border-white/15 bg-zinc-950 px-2.5 py-2 font-mono text-white tabular-nums" />
            </label>
            <label className="block">
              <span className="mb-1 block text-zinc-400">Failed auth count</span>
              <input type="number" min={0} value={failedAuth} onChange={(e) => setFailedAuth(Number(e.target.value))} className="w-full rounded-lg border border-white/15 bg-zinc-950 px-2.5 py-2 font-mono text-white tabular-nums" />
            </label>
            <label className="block">
              <span className="mb-1 block text-zinc-400">Cross-zone attempts</span>
              <input type="number" min={0} value={crossZone} onChange={(e) => setCrossZone(Number(e.target.value))} className="w-full rounded-lg border border-white/15 bg-zinc-950 px-2.5 py-2 font-mono text-white tabular-nums" />
            </label>
            <label className="block">
              <span className="mb-1 block text-zinc-400">Latency (ms)</span>
              <input type="number" min={0} value={latencyMs} onChange={(e) => setLatencyMs(Number(e.target.value))} className="w-full rounded-lg border border-white/15 bg-zinc-950 px-2.5 py-2 font-mono text-white tabular-nums" />
            </label>
            <label className="block">
              <span className="mb-1 block text-zinc-400">Port entropy</span>
              <input type="number" step="0.1" min={0} value={portEntropy} onChange={(e) => setPortEntropy(Number(e.target.value))} className="w-full rounded-lg border border-white/15 bg-zinc-950 px-2.5 py-2 font-mono text-white tabular-nums" />
            </label>
          </div>

          <button
            type="submit"
            disabled={isAnalyzing}
            className="w-full rounded-lg bg-white px-4 py-2.5 text-xs font-semibold text-black hover:opacity-90 disabled:opacity-60"
          >
            Run Isolation Forest Check
          </button>
        </form>

        {/* Latest Engine Output Table */}
        <div className="rounded-xl border border-white/14 bg-black/85 p-5">
          <div className="mb-4 flex items-center justify-between border-b border-white/10 pb-3">
            <div>
              <h2 className="font-display-italic text-2xl font-semibold text-white">Latest Detection Results</h2>
              <p className="text-xs text-zinc-400 tabular-nums">
                {lastEdgeBatch.length} scored records · timestamped local inference
              </p>
            </div>
          </div>

          {lastEdgeBatch.length === 0 ? (
            <div className="py-14 text-center">
              <p className="font-display-italic text-xl text-zinc-300">No batch scored in this session yet</p>
              <p className="mt-1 text-xs text-zinc-500">
                Click <strong className="text-zinc-300">Scan All Devices</strong> or <strong className="text-zinc-300">Simulate Spike</strong> to execute live Isolation Forest inference.
              </p>
            </div>
          ) : (
            <div className="max-h-[380px] overflow-y-auto divide-y divide-white/8 pr-1">
              {lastEdgeBatch.map((res) => {
                const dev = devices.find((d) => d.id === res.device_id);
                return (
                  <div key={res.id} className="py-3.5 text-xs">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-medium text-white">
                          {dev?.name ?? res.device_id}{' '}
                          <span className="text-zinc-500">· {res.zone}</span>
                        </p>
                        <p className="mt-0.5 text-[11px] text-zinc-400">
                          <span className={severityColor(res.severity)}>{res.severity}</span> · {res.classification} · raw={res.raw_score}
                        </p>
                      </div>
                      <span className="font-mono text-sm font-semibold text-white tabular-nums">
                        {res.anomaly_score}/100
                      </span>
                    </div>
                    <p className="mt-1.5 text-[11px] leading-relaxed text-zinc-400">
                      {res.reasons.join(' · ')}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
