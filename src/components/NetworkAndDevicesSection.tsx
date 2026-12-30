import React, { useMemo, useState } from 'react';
import { AlertTriangle, Lock, Plus, Search, Unlock, X } from 'lucide-react';
import {
  DeviceStatus,
  NetworkDevice,
  NetworkLink,
  NetworkZone,
  UserRole,
} from '../types';

interface NetworkMonitoringProps {
  devices: NetworkDevice[];
  links: NetworkLink[];
  simulationMode: boolean;
  onToggleSimulation: () => void;
}

export const NetworkMonitoringSection: React.FC<NetworkMonitoringProps> = ({
  devices,
  links,
  simulationMode,
  onToggleSimulation,
}) => {
  const itDevices = devices.filter((d) => d.zone === 'IT');
  const dmzDevices = devices.filter((d) => d.zone === 'DMZ');
  const otDevices = devices.filter((d) => d.zone === 'OT');
  const suspiciousLinks = links.filter((l) => l.suspicious);

  const totalTrafficKB = Math.round(devices.reduce((sum, d) => sum + d.bytesPerSec, 0) / 1024);
  const avgLatency = Math.round(
    devices.reduce((sum, d) => sum + d.latencyMs, 0) / Math.max(1, devices.length),
  );

  return (
    <section aria-labelledby="network-heading" className="space-y-8">
      <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-6 md:flex-row md:items-end">
        <div>
          <p className="text-xs tracking-[0.14em] text-zinc-400">
            Network Monitoring · {simulationMode ? 'Simulated Telemetry' : 'Live Feed'}
          </p>
          <h1
            id="network-heading"
            className="font-display-italic mt-2 font-semibold leading-tight text-white"
            style={{ fontSize: 'clamp(2rem, 3.6vw, 3rem)' }}
          >
            OT/IT segmentation &amp; live traffic
          </h1>
        </div>
        <button
          type="button"
          onClick={onToggleSimulation}
          className="rounded-lg border border-white/25 bg-black px-4 py-2 text-xs font-medium text-white hover:border-white whitespace-nowrap"
        >
          {simulationMode ? 'Mode: Simulated Monitoring' : 'Mode: Ready for Hardware'}
        </button>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 divide-y divide-white/10 rounded-xl border border-white/12 bg-black/80 lg:grid-cols-4 lg:divide-x lg:divide-y-0">
        <div className="p-5">
          <p className="text-xs text-zinc-400">Connected nodes</p>
          <p className="font-mono mt-1.5 text-2xl font-medium text-white tabular-nums">
            {devices.filter((d) => d.status !== 'Offline').length}/{devices.length}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs text-zinc-400">Aggregate traffic</p>
          <p className="font-mono mt-1.5 text-2xl font-medium text-white tabular-nums">{totalTrafficKB} KB/s</p>
        </div>
        <div className="p-5">
          <p className="text-xs text-zinc-400">Avg network latency</p>
          <p className="font-mono mt-1.5 text-2xl font-medium text-white tabular-nums">{avgLatency} ms</p>
        </div>
        <div className="p-5">
          <p className="text-xs text-zinc-400">Cross-zone violations</p>
          <p className={`font-mono mt-1.5 text-2xl font-medium tabular-nums ${suspiciousLinks.length > 0 ? 'text-red-400' : 'text-emerald-400'}`}>
            {suspiciousLinks.length}
          </p>
        </div>
      </div>

      {/* OT/IT Network Segmentation Topology Map */}
      <div className="rounded-xl border border-white/14 bg-black/85 p-6">
        <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2 border-b border-white/10 pb-3">
          <div>
            <h2 className="font-display-italic text-2xl font-semibold text-white">
              OT/IT Zone Segmentation Map
            </h2>
            <p className="text-xs text-zinc-400">
              Corporate IT and Industrial OT zones separated by a DMZ Edge Gateway boundary.
            </p>
          </div>
          <span className="text-xs text-zinc-400">Demonstration topology</span>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_auto_1fr_auto_1fr] items-stretch">
          {/* IT Zone */}
          <div className="rounded-xl border border-white/18 bg-zinc-950/70 p-4">
            <p className="text-xs font-semibold text-white">IT Corporate Zone</p>
            <p className="text-[11px] text-zinc-400 mb-3">10.10.0.0/16 · Enterprise hosts</p>
            <div className="space-y-2">
              {itDevices.map((d) => (
                <div key={d.id} className="rounded-lg border border-white/10 bg-black p-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate font-medium text-zinc-100">{d.name}</span>
                    <span className="font-mono text-[11px] text-zinc-400">{d.status}</span>
                  </div>
                  <p className="mt-0.5 font-mono text-[11px] text-zinc-500">
                    {d.ipAddress} · {d.packetRateHz} Hz
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Boundary 1 */}
          <div className="hidden lg:flex flex-col items-center justify-center px-1" aria-hidden="true">
            <div className="h-full w-px border-l border-dashed border-white/25" />
            <span className="my-2 text-[10px] tracking-widest text-zinc-400">FW-1</span>
            <div className="h-full w-px border-l border-dashed border-white/25" />
          </div>

          {/* DMZ Zone */}
          <div className="rounded-xl border border-white/30 bg-zinc-950/90 p-4">
            <p className="text-xs font-semibold text-white">DMZ Edge Gateway</p>
            <p className="text-[11px] text-zinc-400 mb-3">172.16.0.0/24 · Inspection &amp; Diode</p>
            <div className="space-y-2">
              {dmzDevices.map((d) => (
                <div key={d.id} className="rounded-lg border border-white/15 bg-black p-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate font-medium text-white">{d.name}</span>
                    <span className="font-mono text-[11px] text-zinc-300">{d.status}</span>
                  </div>
                  <p className="mt-0.5 font-mono text-[11px] text-zinc-400">
                    {d.ipAddress} · {d.packetRateHz} Hz
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Boundary 2 */}
          <div className="hidden lg:flex flex-col items-center justify-center px-1" aria-hidden="true">
            <div className="h-full w-px border-l border-dashed border-white/25" />
            <span className="my-2 text-[10px] tracking-widest text-zinc-400">FW-2</span>
            <div className="h-full w-px border-l border-dashed border-white/25" />
          </div>

          {/* OT Zone */}
          <div className="rounded-xl border border-white/18 bg-zinc-950/70 p-4">
            <p className="text-xs font-semibold text-white">OT Industrial Zone</p>
            <p className="text-[11px] text-zinc-400 mb-3">192.168.50.0/24 · Control hardware</p>
            <div className="space-y-2">
              {otDevices.map((d) => (
                <div key={d.id} className="rounded-lg border border-white/10 bg-black p-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate font-medium text-zinc-100">{d.name}</span>
                    <span className="font-mono text-[11px] text-zinc-400">{d.status}</span>
                  </div>
                  <p className="mt-0.5 font-mono text-[11px] text-zinc-500">
                    {d.ipAddress} · {d.packetRateHz} Hz
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Communication Relationships Table */}
        <div className="mt-6 border-t border-white/10 pt-4 overflow-x-auto">
          <p className="mb-2 text-xs text-zinc-400">Observed zone communication paths</p>
          <table className="w-full min-w-[540px] text-left text-xs">
            <thead className="border-b border-white/10 text-zinc-400">
              <tr>
                <th className="py-2 pr-3 font-medium">Source</th>
                <th className="py-2 pr-3 font-medium">Destination</th>
                <th className="py-2 pr-3 font-medium">Protocol</th>
                <th className="py-2 font-medium">Assessment</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/8">
              {links.map((lnk) => {
                const src = devices.find((d) => d.id === lnk.sourceId);
                const tgt = devices.find((d) => d.id === lnk.targetId);
                return (
                  <tr key={lnk.id}>
                    <td className="py-2.5 pr-3 text-zinc-200">{src?.name ?? lnk.sourceId} ({src?.zone})</td>
                    <td className="py-2.5 pr-3 text-zinc-200">{tgt?.name ?? lnk.targetId} ({tgt?.zone})</td>
                    <td className="py-2.5 pr-3 font-mono text-zinc-300">{lnk.protocol}</td>
                    <td className={`py-2.5 ${lnk.suspicious ? 'text-red-400 font-medium' : 'text-emerald-400'}`}>
                      {lnk.suspicious ? `Suspicious: ${lnk.label}` : `Normal: ${lnk.label}`}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
};

interface DeviceManagementProps {
  devices: NetworkDevice[];
  userRole: UserRole;
  onAddDevice: (device: Omit<NetworkDevice, 'id' | 'lastSeen' | 'anomalyScore' | 'lastClassification' | 'isSimulated'>) => void;
  onChangeDeviceStatus: (deviceId: string, nextStatus: DeviceStatus, reason: string) => void;
}

export const DeviceManagementSection: React.FC<DeviceManagementProps> = ({
  devices,
  userRole,
  onAddDevice,
  onChangeDeviceStatus,
}) => {
  const [zoneFilter, setZoneFilter] = useState<'all' | NetworkZone>('all');
  const [search, setSearch] = useState('');
  const [name, setName] = useState('');
  const [ip, setIp] = useState('192.168.50.88');
  const [zone, setZone] = useState<NetworkZone>('OT');
  const [category, setCategory] = useState('Industrial Sensor');

  // Explicit approval modal for Device Isolation / Restoration
  const [pendingAction, setPendingAction] = useState<{
    device: NetworkDevice;
    targetStatus: DeviceStatus;
  } | null>(null);
  const [actionReason, setActionReason] = useState('');

  const canIsolate = userRole === 'Owner / Admin' || userRole === 'Security Operator';

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return devices.filter((d) => {
      if (zoneFilter !== 'all' && d.zone !== zoneFilter) return false;
      if (!q) return true;
      return d.name.toLowerCase().includes(q) || d.ipAddress.includes(q) || d.category.toLowerCase().includes(q);
    });
  }, [devices, zoneFilter, search]);

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !ip.trim()) return;
    onAddDevice({
      name: name.trim(),
      ipAddress: ip.trim(),
      category: category.trim() || 'Connected Device',
      zone,
      status: 'Online',
      packetRateHz: 38,
      bytesPerSec: 15200,
      failedAuthCount: 0,
      crossZoneAttempts: 0,
      latencyMs: 14,
      portEntropy: 1.15,
    });
    setName('');
  };

  const confirmIsolation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingAction || !actionReason.trim()) return;
    onChangeDeviceStatus(pendingAction.device.id, pendingAction.targetStatus, actionReason.trim());
    setPendingAction(null);
    setActionReason('');
  };

  return (
    <section aria-labelledby="devices-heading" className="space-y-8">
      <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-6 md:flex-row md:items-end">
        <div>
          <p className="text-xs tracking-[0.14em] text-zinc-400">Device Management &amp; Controlled Isolation</p>
          <h1
            id="devices-heading"
            className="font-display-italic mt-2 font-semibold leading-tight text-white"
            style={{ fontSize: 'clamp(2rem, 3.6vw, 3rem)' }}
          >
            IT/OT device registry
          </h1>
        </div>
        <p className="max-w-md text-xs leading-relaxed text-zinc-400">
          Simulated device isolation requires explicit confirmation, a logged reason, and <span className="text-zinc-200">Owner / Admin</span> or <span className="text-zinc-200">Security Operator</span> permissions.
        </p>
      </div>

      {/* Register device form */}
      <form
        onSubmit={handleRegister}
        className="grid grid-cols-1 gap-3 rounded-xl border border-white/12 bg-black/80 p-4 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_0.7fr_auto]"
      >
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Register new device name..."
          className="rounded-lg border border-white/15 bg-zinc-950 px-3 py-2 text-xs text-white placeholder:text-zinc-500 focus:border-white/50 focus:outline-none"
        />
        <input
          type="text"
          value={ip}
          onChange={(e) => setIp(e.target.value)}
          placeholder="IP address"
          className="rounded-lg border border-white/15 bg-zinc-950 px-3 py-2 font-mono text-xs text-white placeholder:text-zinc-500 focus:border-white/50 focus:outline-none"
        />
        <input
          type="text"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          placeholder="Category"
          className="rounded-lg border border-white/15 bg-zinc-950 px-3 py-2 text-xs text-white placeholder:text-zinc-500 focus:border-white/50 focus:outline-none"
        />
        <select
          value={zone}
          onChange={(e) => setZone(e.target.value as NetworkZone)}
          className="rounded-lg border border-white/15 bg-zinc-950 px-3 py-2 text-xs text-white focus:border-white/50 focus:outline-none"
        >
          <option value="IT">IT</option>
          <option value="DMZ">DMZ</option>
          <option value="OT">OT</option>
        </select>
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-white px-4 py-2 text-xs font-semibold text-black hover:opacity-90 whitespace-nowrap"
        >
          <Plus className="h-3.5 w-3.5" />
          Add Device
        </button>
      </form>

      {/* Filter & Table */}
      <div className="rounded-xl border border-white/12 bg-black/80 p-5">
        <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="flex flex-wrap gap-1.5">
            {(['all', 'IT', 'DMZ', 'OT'] as const).map((z) => (
              <button
                key={z}
                type="button"
                onClick={() => setZoneFilter(z)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap ${
                  zoneFilter === z ? 'bg-white text-black' : 'bg-zinc-950 text-zinc-400 hover:text-white'
                }`}
              >
                {z === 'all' ? 'All Zones' : `${z} Zone`}
              </button>
            ))}
          </div>
          <div className="relative w-full sm:w-56">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search IP or device..."
              className="w-full rounded-lg border border-white/15 bg-zinc-950 py-1.5 pl-8 pr-3 text-xs text-white placeholder:text-zinc-500 focus:border-white/50 focus:outline-none"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px] text-left text-xs">
            <thead className="border-b border-white/10 text-zinc-400">
              <tr>
                <th className="py-2.5 pr-3 font-medium">Device</th>
                <th className="py-2.5 pr-3 font-medium">IP Address</th>
                <th className="py-2.5 pr-3 font-medium">Zone</th>
                <th className="py-2.5 pr-3 font-medium">Status</th>
                <th className="py-2.5 pr-3 font-medium text-right">Score</th>
                <th className="py-2.5 text-right font-medium">Controlled Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/8">
              {filtered.map((dev) => (
                <tr key={dev.id} className="hover:bg-white/[0.03]">
                  <td className="py-3 pr-3">
                    <p className="font-medium text-white">{dev.name}</p>
                    <p className="text-[11px] text-zinc-500">{dev.category} · {dev.isSimulated ? 'Simulated' : 'Live'}</p>
                  </td>
                  <td className="py-3 pr-3 font-mono text-zinc-300 tabular-nums">{dev.ipAddress}</td>
                  <td className="py-3 pr-3 text-zinc-200">{dev.zone}</td>
                  <td className="py-3 pr-3 text-zinc-200">
                    <span
                      className={
                        dev.status === 'Isolated'
                          ? 'text-red-400'
                          : dev.status === 'Degraded'
                          ? 'text-amber-300'
                          : 'text-emerald-400'
                      }
                    >
                      {dev.status}
                    </span>
                  </td>
                  <td className="py-3 pr-3 text-right font-mono tabular-nums text-white">{dev.anomalyScore}</td>
                  <td className="py-3 text-right whitespace-nowrap">
                    {dev.status === 'Isolated' ? (
                      <button
                        type="button"
                        disabled={!canIsolate}
                        onClick={() => setPendingAction({ device: dev, targetStatus: 'Online' })}
                        className="inline-flex items-center gap-1 rounded-md border border-white/25 px-3 py-1.5 text-[11px] text-white hover:bg-white hover:text-black disabled:opacity-40"
                      >
                        <Unlock className="h-3 w-3" />
                        Restore
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={!canIsolate}
                        onClick={() => setPendingAction({ device: dev, targetStatus: 'Isolated' })}
                        className="inline-flex items-center gap-1 rounded-md border border-red-400/40 px-3 py-1.5 text-[11px] text-red-300 hover:bg-red-950/50 disabled:opacity-40"
                      >
                        <Lock className="h-3 w-3" />
                        Simulate Isolate
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Explicit Confirmation Modal for Device Isolation */}
      {pendingAction && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Confirm device isolation action"
        >
          <form
            onSubmit={confirmIsolation}
            className="w-full max-w-md rounded-xl border border-white/20 bg-black p-6 text-white space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2 text-amber-300">
                <AlertTriangle className="h-5 w-5" />
                <h3 className="font-display-italic text-2xl font-semibold text-white">
                  {pendingAction.targetStatus === 'Isolated'
                    ? 'Confirm Simulated Isolation'
                    : 'Confirm Device Restoration'}
                </h3>
              </div>
              <button
                type="button"
                aria-label="Cancel"
                onClick={() => setPendingAction(null)}
                className="text-zinc-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs leading-relaxed text-zinc-300">
              Authorizing simulated state change on <strong>{pendingAction.device.name}</strong> ({pendingAction.device.ipAddress} · {pendingAction.device.zone}) as <strong>{userRole}</strong>. No destructive real-world network command is executed in this demo.
            </p>
            <div>
              <label htmlFor="isolation-reason" className="mb-1 block text-xs text-zinc-400">
                Authorization reason (logged to audit trail)
              </label>
              <input
                id="isolation-reason"
                type="text"
                required
                value={actionReason}
                onChange={(e) => setActionReason(e.target.value)}
                placeholder="e.g. Suspected cross-zone probe awaiting credential rotation"
                className="w-full rounded-lg border border-white/20 bg-zinc-950 px-3 py-2 text-xs text-white placeholder:text-zinc-500 focus:border-white focus:outline-none"
              />
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPendingAction(null)}
                className="rounded-lg border border-white/20 px-4 py-2 text-xs text-zinc-300 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-white px-4 py-2 text-xs font-semibold text-black hover:opacity-90"
              >
                Confirm &amp; Log
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
};
