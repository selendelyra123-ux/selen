import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BarChart3,
  Bell,
  Bot,
  ChevronDown,
  ChevronRight,
  Cpu,
  Download,
  FileText,
  Layers,
  LayoutDashboard,
  LifeBuoy,
  Menu,
  Network,
  PhoneCall,
  Rocket,
  Server,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Square,
  Video,
  Workflow,
  X,
} from 'lucide-react';
import { generateCadenceDeck } from './utils/exportPptx';
import { generateCadencePdf } from './utils/exportPdf';
import { StartupBrandBuilder } from './components/StartupBrandBuilder';
import { ActivitySection } from './components/ActivitySection';
import { AgentCentreSection } from './components/AgentCentreSection';
import { AnalyticsSection } from './components/AnalyticsSection';
import { BriefingRoomSection } from './components/BriefingRoomSection';
import { VoiceCallHub } from './components/VoiceCallHub';
import { BusinessRecoverySection } from './components/BusinessRecoverySection';
import { CelestialBackdrop } from './components/CelestialBackdrop';
import { EdgeAICentreSection } from './components/EdgeAICentreSection';
import { EntryGate } from './components/EntryGate';
import { IndustrySecuritySection } from './components/IndustrySecuritySection';
import { LeadershipSection } from './components/LeadershipSection';
import {
  DeviceManagementSection,
  NetworkMonitoringSection,
} from './components/NetworkAndDevicesSection';
import { OverviewDashboard } from './components/OverviewDashboard';
import { PipelineSection } from './components/PipelineSection';
import {
  SecurityReportPanel,
  SettingsSection,
  StartupMilestonesPanel,
} from './components/ReportsAndSettingsSection';
import {
  EdgeAlertsPanel,
  IncidentManagementSection,
  RiskAssessmentSection,
} from './components/RiskAndIncidentsSection';
import {
  INITIAL_CENTRAL_MESSAGES,
  INITIAL_DEVICES,
  INITIAL_EDGE_ALERTS,
  INITIAL_INCIDENTS,
  INITIAL_NETWORK_LINKS,
  INITIAL_RECOVERY_PLANS,
  INITIAL_RISK_QUESTIONS,
  INITIAL_STARTUP_MILESTONES,
  NAV_GROUPS,
  NAV_LABELS,
} from './data/ecosystemSeed';
import {
  INITIAL_ACTIVITY,
  INITIAL_AGENTS,
  INITIAL_BRIEFING_MESSAGES,
  INITIAL_QUARANTINE,
  INITIAL_SECURITY_AGENTS,
  INITIAL_SECURITY_POLICIES,
  INITIAL_TASKS,
  MODE_META,
} from './data/seed';
import {
  AgentId,
  AgentStatus,
  AgentTask,
  BriefingReply,
  BusinessRecoveryPlan,
  CentralAgentId,
  DeviceStatus,
  EdgeAlert,
  EdgeScanBatchRecord,
  IncidentRecord,
  NavSectionId,
  NetworkDevice,
  QuarantineItem,
  SecurityAgentId,
  SecurityScanResult,
  StartupMilestone,
  UserRole,
  WorkspaceMode,
  WorkspaceState,
} from './types';

const STORAGE_KEY = 'cadence_ai_os_v1';

function createInitialState(): WorkspaceState {
  return {
    mode: 'startup',
    companyName: MODE_META.startup.defaultCompany,
    businessSummary:
      'Integrated venture combining AI-led startup execution with PS-06 Secure Edge AI OT/IT convergence monitoring and business continuity.',
    businessGoals: [
      'Launch customer-facing AI executive guidance and OT/IT monitoring in one account.',
      'Detect anomalous cross-zone network behavior locally using Isolation Forest.',
      'Shorten post-incident business recovery time through linked CEO & Recovery playbooks.',
    ],
    userRole: 'Owner / Admin',
    hasEntered: false,
    activeNav: 'overview',
    activeChapter: 'team',
    viewAll: false,
    simulationMode: true,
    agents: INITIAL_AGENTS,
    tasks: INITIAL_TASKS,
    securityAgents: INITIAL_SECURITY_AGENTS,
    securityPolicies: INITIAL_SECURITY_POLICIES,
    quarantine: INITIAL_QUARANTINE,
    lastScan: null,
    scanHistory: [],
    activity: INITIAL_ACTIVITY,
    briefingMessages: INITIAL_BRIEFING_MESSAGES,
    devices: INITIAL_DEVICES,
    networkLinks: INITIAL_NETWORK_LINKS,
    edgeAlerts: INITIAL_EDGE_ALERTS,
    lastEdgeBatch: [],
    incidents: INITIAL_INCIDENTS,
    riskQuestions: INITIAL_RISK_QUESTIONS,
    startupMilestones: INITIAL_STARTUP_MILESTONES,
    centralMessages: INITIAL_CENTRAL_MESSAGES,
    recoveryPlans: INITIAL_RECOVERY_PLANS,
  };
}

function loadState(): WorkspaceState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as Partial<WorkspaceState>;
    const defaults = createInitialState();
    return {
      ...defaults,
      ...parsed,
      devices: Array.isArray(parsed.devices) && parsed.devices.length ? parsed.devices : defaults.devices,
      networkLinks: Array.isArray(parsed.networkLinks) && parsed.networkLinks.length ? parsed.networkLinks : defaults.networkLinks,
      edgeAlerts: Array.isArray(parsed.edgeAlerts) ? parsed.edgeAlerts : defaults.edgeAlerts,
      incidents: Array.isArray(parsed.incidents) ? parsed.incidents : defaults.incidents,
      riskQuestions: Array.isArray(parsed.riskQuestions) && parsed.riskQuestions.length ? parsed.riskQuestions : defaults.riskQuestions,
      startupMilestones: Array.isArray(parsed.startupMilestones) && parsed.startupMilestones.length ? parsed.startupMilestones : defaults.startupMilestones,
      centralMessages: Array.isArray(parsed.centralMessages) && parsed.centralMessages.length ? parsed.centralMessages : defaults.centralMessages,
      recoveryPlans: Array.isArray(parsed.recoveryPlans) && parsed.recoveryPlans.length ? parsed.recoveryPlans : defaults.recoveryPlans,
      businessGoals: Array.isArray(parsed.businessGoals) && parsed.businessGoals.length ? parsed.businessGoals : defaults.businessGoals,
    };
  } catch {
    return createInitialState();
  }
}

const NAV_ICON: Record<NavSectionId, React.ReactNode> = {
  overview: <LayoutDashboard className="h-4 w-4 shrink-0" strokeWidth={1.5} />,
  'agent-centre': <Bot className="h-4 w-4 shrink-0" strokeWidth={1.5} />,
  'startup-intelligence': <Rocket className="h-4 w-4 shrink-0" strokeWidth={1.5} />,
  'business-management': <Workflow className="h-4 w-4 shrink-0" strokeWidth={1.5} />,
  'business-recovery': <LifeBuoy className="h-4 w-4 shrink-0" strokeWidth={1.5} />,
  'edge-ai': <Cpu className="h-4 w-4 shrink-0" strokeWidth={1.5} />,
  'network-monitoring': <Network className="h-4 w-4 shrink-0" strokeWidth={1.5} />,
  'device-management': <Server className="h-4 w-4 shrink-0" strokeWidth={1.5} />,
  'risk-assessment': <ShieldCheck className="h-4 w-4 shrink-0" strokeWidth={1.5} />,
  'threat-detection': <ShieldAlert className="h-4 w-4 shrink-0" strokeWidth={1.5} />,
  incidents: <AlertTriangle className="h-4 w-4 shrink-0" strokeWidth={1.5} />,
  'reports-analytics': <BarChart3 className="h-4 w-4 shrink-0" strokeWidth={1.5} />,
  notifications: <Bell className="h-4 w-4 shrink-0" strokeWidth={1.5} />,
  settings: <Settings className="h-4 w-4 shrink-0" strokeWidth={1.5} />,
};

const ORDERED_NAV_IDS: NavSectionId[] = NAV_GROUPS.flatMap((g) => g.items.map((item) => item.id));

interface NavSnapshot {
  hasEntered: boolean;
  activeNav: NavSectionId;
  briefingOpen: boolean;
}

const ROADMAP_SCROLL_IDS: NavSectionId[] = [
  'overview',
  'startup-intelligence',
  'edge-ai',
  'business-recovery',
];

export default function App() {
  const [state, setState] = useState<WorkspaceState>(loadState);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [briefingOpen, setBriefingOpen] = useState(false);
  const [voiceHubOpen, setVoiceHubOpen] = useState(false);
  const [scrollMode, setScrollMode] = useState(true);
  const [briefingInView, setBriefingInView] = useState(false);
  const [exportingPpt, setExportingPpt] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [showMoreTools, setShowMoreTools] = useState(false);
  const isProgrammaticScrollRef = useRef(false);
  const scrollTimerRef = useRef<number | null>(null);
  const [navHistory, setNavHistory] = useState<NavSnapshot[]>(() => [
    {
      hasEntered: loadState().hasEntered,
      activeNav: loadState().activeNav,
      briefingOpen: false,
    },
  ]);
  const [navIndex, setNavIndex] = useState(0);

  const scrollToSection = (sectionId: string) => {
    isProgrammaticScrollRef.current = true;
    if (scrollTimerRef.current) window.clearTimeout(scrollTimerRef.current);
    const el = document.getElementById(`section-${sectionId}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    scrollTimerRef.current = window.setTimeout(() => {
      isProgrammaticScrollRef.current = false;
    }, 900);
  };

  useEffect(() => {
    return () => {
      if (scrollTimerRef.current) window.clearTimeout(scrollTimerRef.current);
    };
  }, []);

  // Track which section is currently in view when in compact Roadmap Scroll mode
  useEffect(() => {
    if (!state.hasEntered || !scrollMode || briefingOpen) return;
    const sectionEls = [...ROADMAP_SCROLL_IDS, 'briefing']
      .map((id) => document.getElementById(`section-${id}`))
      .filter((el): el is HTMLElement => Boolean(el));
    if (sectionEls.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (isProgrammaticScrollRef.current) return;
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => Math.abs(a.boundingClientRect.top - 100) - Math.abs(b.boundingClientRect.top - 100));
        const topEntry = visible[0];
        if (!topEntry) return;
        const rawId = topEntry.target.getAttribute('data-section-id');
        if (!rawId) return;
        if (rawId === 'briefing') {
          setBriefingInView(true);
        } else {
          setBriefingInView(false);
          setState((prev) =>
            prev.activeNav === (rawId as NavSectionId)
              ? prev
              : { ...prev, activeNav: rawId as NavSectionId },
          );
        }
      },
      {
        rootMargin: '-18% 0px -62% 0px',
        threshold: [0, 0.1, 0.25],
      },
    );

    sectionEls.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [state.hasEntered, scrollMode, briefingOpen]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage quota errors
    }
  }, [state]);

  const pushSnapshot = (next: NavSnapshot) => {
    setNavHistory((prev) => {
      const current = prev[navIndex];
      if (
        current &&
        current.hasEntered === next.hasEntered &&
        current.activeNav === next.activeNav &&
        current.briefingOpen === next.briefingOpen
      ) {
        return prev;
      }
      const trimmed = prev.slice(0, navIndex + 1);
      const updated = [...trimmed, next].slice(-40);
      setNavIndex(updated.length - 1);
      try {
        window.history.pushState(next, '');
      } catch {
        // ignore sandbox history restriction
      }
      return updated;
    });
  };

  const applySnapshot = (snap: NavSnapshot) => {
    setState((prev) => ({
      ...prev,
      hasEntered: snap.hasEntered,
      activeNav: snap.activeNav,
    }));
    setBriefingOpen(snap.briefingOpen);
    setBriefingInView(scrollMode && snap.briefingOpen);
    setMobileMenuOpen(false);
    if (snap.hasEntered && scrollMode) {
      window.requestAnimationFrame(() =>
        scrollToSection(snap.briefingOpen ? 'briefing' : snap.activeNav),
      );
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const canGoBack = navIndex > 0 || state.hasEntered;
  const canGoForward = navIndex < navHistory.length - 1;

  const handleGoBack = () => {
    if (navIndex > 0) {
      const targetIdx = navIndex - 1;
      const snap = navHistory[targetIdx];
      setNavIndex(targetIdx);
      if (snap) applySnapshot(snap);
      return;
    }
    if (state.hasEntered) {
      const entrySnap: NavSnapshot = {
        hasEntered: false,
        activeNav: state.activeNav,
        briefingOpen: false,
      };
      pushSnapshot(entrySnap);
      applySnapshot(entrySnap);
    }
  };

  const handleGoForward = () => {
    if (navIndex < navHistory.length - 1) {
      const targetIdx = navIndex + 1;
      const snap = navHistory[targetIdx];
      setNavIndex(targetIdx);
      if (snap) applySnapshot(snap);
    }
  };

  // Sync with browser Back/Forward buttons and Alt+Left / Alt+Right shortcuts
  useEffect(() => {
    const onPopState = (ev: PopStateEvent) => {
      const snap = ev.state as NavSnapshot | null;
      if (snap && typeof snap.hasEntered === 'boolean' && snap.activeNav) {
        applySnapshot(snap);
      }
    };
    const onKeyDown = (ev: KeyboardEvent) => {
      if (!ev.altKey) return;
      if (ev.key === 'ArrowLeft') {
        ev.preventDefault();
        handleGoBack();
      } else if (ev.key === 'ArrowRight') {
        ev.preventDefault();
        handleGoForward();
      }
    };
    window.addEventListener('popstate', onPopState);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('popstate', onPopState);
      window.removeEventListener('keydown', onKeyDown);
    };
  });

  const navigate = (nav: NavSectionId) => {
    const nextSnap: NavSnapshot = { hasEntered: true, activeNav: nav, briefingOpen: false };
    pushSnapshot(nextSnap);
    setState((prev) => ({ ...prev, hasEntered: true, activeNav: nav }));
    setMobileMenuOpen(false);
    setBriefingOpen(false);
    setBriefingInView(false);
    setVoiceHubOpen(false);
    if (scrollMode && ROADMAP_SCROLL_IDS.includes(nav)) {
      window.requestAnimationFrame(() => scrollToSection(nav));
    } else {
      if (scrollMode) setScrollMode(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const openVoiceHub = () => {
    setMobileMenuOpen(false);
    setBriefingOpen(false);
    setBriefingInView(false);
    setVoiceHubOpen(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const toggleBriefing = (open?: boolean) => {
    setVoiceHubOpen(false);
    if (scrollMode) {
      const targetBriefing = typeof open === 'boolean' ? open : !briefingInView;
      setMobileMenuOpen(false);
      if (targetBriefing) {
        setBriefingOpen(false);
        setBriefingInView(true);
        pushSnapshot({ hasEntered: true, activeNav: state.activeNav, briefingOpen: true });
        window.requestAnimationFrame(() => scrollToSection('briefing'));
      } else {
        setBriefingInView(false);
        pushSnapshot({ hasEntered: true, activeNav: state.activeNav, briefingOpen: false });
        window.requestAnimationFrame(() => scrollToSection(state.activeNav));
      }
      return;
    }
    const nextOpen = typeof open === 'boolean' ? open : !briefingOpen;
    pushSnapshot({ hasEntered: true, activeNav: state.activeNav, briefingOpen: nextOpen });
    setBriefingOpen(nextOpen);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleReturnToEntry = () => {
    pushSnapshot({ hasEntered: false, activeNav: state.activeNav, briefingOpen: false });
    setBriefingOpen(false);
    setBriefingInView(false);
    setVoiceHubOpen(false);
    setState((prev) => ({ ...prev, hasEntered: false }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectMode = (mode: WorkspaceMode, companyName: string) => {
    const landingNav: NavSectionId =
      mode === 'security' ? 'edge-ai' : 'overview';
    pushSnapshot({ hasEntered: true, activeNav: landingNav, briefingOpen: false });
    setBriefingOpen(false);
    setBriefingInView(false);
    setVoiceHubOpen(false);
    setState((prev) => ({
      ...prev,
      mode,
      companyName,
      hasEntered: true,
      activeNav: landingNav,
      activity: [
        {
          id: `act-${Date.now()}`,
          category: 'briefing',
          actor: 'Elena Vance',
          actorRole: 'AI CEO',
          title: `Entered ${MODE_META[mode].label} view for ${companyName}`,
          detail:
            mode === 'security'
              ? 'Opened PS-06 Secure Edge AI OT/IT convergence workspace.'
              : 'Unified Business Intelligence & Secure Edge AI Ecosystem ready.',
          timestamp: 'Just now',
          outcome: MODE_META[mode].label,
        },
        ...prev.activity,
      ],
    }));
    if (scrollMode && landingNav !== 'overview') {
      window.setTimeout(() => scrollToSection(landingNav), 120);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  /* ---------------- Existing Preserved Handlers ---------------- */

  const handleAssignTask = (agentId: AgentId, title: string, priority: AgentTask['priority']) => {
    setState((prev) => {
      const agent = prev.agents.find((a) => a.id === agentId);
      const newTask: AgentTask = {
        id: `task-${Date.now()}`,
        agentId,
        title,
        status: 'Queued',
        priority,
        dueLabel: priority === 'Critical' ? 'Today · Urgent' : 'Scheduled',
        updatedAt: 'Just now',
      };
      return {
        ...prev,
        tasks: [newTask, ...prev.tasks],
        agents: prev.agents.map((a) =>
          a.id === agentId ? { ...a, activeQueue: a.activeQueue + 1 } : a,
        ),
        activity: [
          {
            id: `act-${Date.now()}`,
            category: 'task',
            actor: agent ? agent.name : agentId,
            actorRole: agent ? agent.department : 'AI Agent',
            title: `Task assigned: ${title}`,
            detail: `${priority} priority deliverable queued for execution.`,
            timestamp: 'Just now',
            outcome: 'Queued',
          },
          ...prev.activity,
        ],
      };
    });
  };

  const handleUpdateAgentStatus = (agentId: AgentId, status: AgentStatus) => {
    setState((prev) => {
      const agent = prev.agents.find((a) => a.id === agentId);
      return {
        ...prev,
        agents: prev.agents.map((a) => (a.id === agentId ? { ...a, status } : a)),
        activity: [
          {
            id: `act-${Date.now()}`,
            category: 'agent',
            actor: agent ? agent.name : agentId,
            actorRole: agent ? agent.department : 'AI Agent',
            title: `Status switched to ${status}`,
            detail: `Operating posture updated inside ${prev.companyName}.`,
            timestamp: 'Just now',
            outcome: status,
          },
          ...prev.activity,
        ],
      };
    });
  };

  const handleApproveTask = (taskId: string) => {
    setState((prev) => {
      const task = prev.tasks.find((t) => t.id === taskId);
      if (!task || task.status === 'Completed') return prev;
      const agent = prev.agents.find((a) => a.id === task.agentId);
      return {
        ...prev,
        tasks: prev.tasks.map((t) =>
          t.id === taskId ? { ...t, status: 'Completed', dueLabel: 'Completed', updatedAt: 'Just now' } : t,
        ),
        agents: prev.agents.map((a) =>
          a.id === task.agentId
            ? { ...a, tasksCompleted: a.tasksCompleted + 1, activeQueue: Math.max(0, a.activeQueue - 1) }
            : a,
        ),
        activity: [
          {
            id: `act-${Date.now()}`,
            category: 'approval',
            actor: prev.userRole,
            actorRole: 'Executive Approval',
            title: `Approved: ${task.title}`,
            detail: `Completed and cleared for ${agent?.department ?? task.agentId}.`,
            timestamp: 'Just now',
            outcome: 'Completed',
          },
          ...prev.activity,
        ],
      };
    });
  };

  const handleToggleSecurityAgent = (id: SecurityAgentId) => {
    setState((prev) => ({
      ...prev,
      securityAgents: prev.securityAgents.map((a) =>
        a.id === id ? { ...a, enabled: !a.enabled, status: !a.enabled ? 'Active' : 'Standby' } : a,
      ),
    }));
  };

  const handleTogglePolicy = (id: string) => {
    setState((prev) => {
      const policy = prev.securityPolicies.find((p) => p.id === id);
      const nextEnabled = policy ? !policy.enabled : true;
      return {
        ...prev,
        securityPolicies: prev.securityPolicies.map((p) =>
          p.id === id ? { ...p, enabled: nextEnabled } : p,
        ),
        activity: policy
          ? [
              {
                id: `act-${Date.now()}`,
                category: 'security',
                actor: 'Veritas',
                actorRole: 'Compliance & Audit Officer',
                title: `${nextEnabled ? 'Enabled' : 'Paused'} policy: ${policy.label}`,
                detail: 'Updated enforcement across company workflows.',
                timestamp: 'Just now',
                outcome: nextEnabled ? 'Enforced' : 'Paused',
              },
              ...prev.activity,
            ]
          : prev.activity,
      };
    });
  };

  const handleScanComplete = (result: SecurityScanResult) => {
    setState((prev) => {
      const threatCount = result.verdict === 'Clean' ? 0 : Math.max(1, result.findings.length);
      return {
        ...prev,
        lastScan: result,
        scanHistory: [result, ...prev.scanHistory].slice(0, 10),
        securityAgents: prev.securityAgents.map((a) =>
          a.enabled
            ? {
                ...a,
                scansCompleted: a.scansCompleted + 1,
                threatsBlocked:
                  a.id === 'sentinel' || a.id === 'aegis'
                    ? a.threatsBlocked + (result.verdict === 'Clean' ? 0 : 1)
                    : a.threatsBlocked,
              }
            : a,
        ),
        activity: [
          {
            id: `act-${Date.now()}`,
            category: 'security',
            actor: 'Sentinel & Aegis',
            actorRole: 'Threat Detection',
            title: `Scanned ${result.sourceLabel}: ${result.verdict}`,
            detail: `Fake-data risk ${result.fakeDataScore}% · Malicious risk ${result.maliciousScore}% · ${threatCount} finding${threatCount === 1 ? '' : 's'}.`,
            timestamp: 'Just now',
            outcome: result.verdict,
          },
          ...prev.activity,
        ],
      };
    });
  };

  const handleQuarantineFinding = (item: QuarantineItem) => {
    setState((prev) => ({
      ...prev,
      quarantine: [item, ...prev.quarantine],
      activity: [
        {
          id: `act-${Date.now()}`,
          category: 'security',
          actor: item.agent,
          actorRole: 'Security Agent',
          title: `${item.status}: ${item.title}`,
          detail: `${item.category} (${item.severity}) isolated inside Quarantine Vault.`,
          timestamp: 'Just now',
          outcome: item.status,
        },
        ...prev.activity,
      ],
    }));
  };

  const handleUpdateQuarantineStatus = (id: string, status: QuarantineItem['status']) => {
    setState((prev) => {
      const target = prev.quarantine.find((q) => q.id === id);
      return {
        ...prev,
        quarantine: prev.quarantine.map((q) => (q.id === id ? { ...q, status } : q)),
        activity: target
          ? [
              {
                id: `act-${Date.now()}`,
                category: 'security',
                actor: prev.userRole,
                actorRole: 'Security Review',
                title: `Marked ${status}: ${target.title}`,
                detail: 'Updated Quarantine Vault audit status.',
                timestamp: 'Just now',
                outcome: status,
              },
              ...prev.activity,
            ]
          : prev.activity,
      };
    });
  };

  const handleDeleteQuarantine = (id: string) => {
    setState((prev) => ({
      ...prev,
      quarantine: prev.quarantine.filter((q) => q.id !== id),
    }));
  };

  const handleAppendBriefingReplies = (
    founderText: string,
    replies: BriefingReply[],
    actionItem: string,
  ) => {
    setState((prev) => ({
      ...prev,
      briefingMessages: [
        ...prev.briefingMessages,
        { speaker: 'Founder', role: prev.userRole, text: founderText, timestamp: 'Just now' },
        ...replies,
      ],
      activity: [
        {
          id: `act-${Date.now()}`,
          category: 'briefing',
          actor: 'AI Board',
          actorRole: 'Executive Briefing Room',
          title: 'Completed live executive briefing exchange',
          detail: actionItem || founderText,
          timestamp: 'Just now',
          outcome: 'Briefed',
        },
        ...prev.activity,
      ],
    }));
  };

  /* ---------------- New PS-06 Secure Edge AI & Recovery Handlers ---------------- */

  const handleEdgeBatchAnalyzed = (results: EdgeScanBatchRecord[], injectedDeviceId?: string) => {
    setState((prev) => {
      const updatedDevices = prev.devices.map((dev) => {
        const match = results.find((r) => r.device_id === dev.id);
        if (!match) return dev;
        const isDegraded = match.is_anomaly && dev.status !== 'Isolated';
        return {
          ...dev,
          anomalyScore: match.anomaly_score,
          lastClassification: match.classification,
          status: isDegraded ? ('Degraded' as const) : dev.status,
          lastSeen: 'Just now',
          ...(injectedDeviceId === dev.id
            ? { packetRateHz: 138, bytesPerSec: 84200, failedAuthCount: 7, crossZoneAttempts: 4, latencyMs: 48, portEntropy: 3.45 }
            : {}),
        };
      });

      const newAlerts: EdgeAlert[] = results
        .filter((r) => r.is_anomaly && r.classification !== 'Normal')
        .map((r) => {
          const dev = prev.devices.find((d) => d.id === r.device_id);
          return {
            id: `ea-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
            deviceId: r.device_id,
            deviceName: dev?.name ?? r.device_id,
            zone: r.zone,
            severity: r.severity,
            classification: r.classification as EdgeAlert['classification'],
            anomalyScore: r.anomaly_score,
            reasons: r.reasons,
            timestamp: 'Just now',
            status: 'Open',
            engine: r.engine,
            isSimulated: prev.simulationMode,
          };
        });

      return {
        ...prev,
        devices: updatedDevices,
        lastEdgeBatch: results,
        edgeAlerts: [...newAlerts, ...prev.edgeAlerts].slice(0, 30),
        activity: [
          {
            id: `act-${Date.now()}`,
            category: 'edge',
            actor: 'Cipher',
            actorRole: 'Edge AI Monitoring Agent',
            title: `Edge AI scored ${results.length} telemetry sample${results.length === 1 ? '' : 's'}`,
            detail:
              newAlerts.length > 0
                ? `Generated ${newAlerts.length} anomaly alert${newAlerts.length === 1 ? '' : 's'} via Isolation Forest.`
                : 'All analyzed devices remained inside normal baseline bounds.',
            timestamp: 'Just now',
            outcome: newAlerts.length > 0 ? `${newAlerts.length} flagged` : 'Nominal',
          },
          ...prev.activity,
        ],
      };
    });
  };

  const handleAcknowledgeAlert = (id: string) => {
    setState((prev) => ({
      ...prev,
      edgeAlerts: prev.edgeAlerts.map((a) =>
        a.id === id ? { ...a, status: 'Acknowledged', acknowledgedBy: prev.userRole } : a,
      ),
    }));
  };

  const handleResolveAlert = (id: string) => {
    setState((prev) => {
      const target = prev.edgeAlerts.find((a) => a.id === id);
      return {
        ...prev,
        edgeAlerts: prev.edgeAlerts.map((a) =>
          a.id === id ? { ...a, status: 'Resolved', acknowledgedBy: prev.userRole } : a,
        ),
        activity: target
          ? [
              {
                id: `act-${Date.now()}`,
                category: 'edge',
                actor: prev.userRole,
                actorRole: 'Alert Resolution',
                title: `Resolved Edge AI alert: ${target.deviceName}`,
                detail: `${target.classification} cleared after authorized review.`,
                timestamp: 'Just now',
                outcome: 'Resolved',
              },
              ...prev.activity,
            ]
          : prev.activity,
      };
    });
  };

  const handleEscalateAlertToIncident = (alert: EdgeAlert) => {
    setState((prev) => {
      const existing = prev.incidents.find((i) => i.sourceAlertId === alert.id);
      if (existing) {
        return { ...prev, activeNav: 'incidents' };
      }
      const inc: IncidentRecord = {
        id: `inc-${Date.now()}`,
        title: `${alert.classification} on ${alert.deviceName}`,
        sourceAlertId: alert.id,
        deviceId: alert.deviceId,
        deviceName: alert.deviceName,
        severity: alert.severity,
        status: 'Open',
        detectedAt: 'Just now',
        explanation: alert.reasons.join(' · '),
        businessImpact:
          'Potential operational downtime, degraded data reliability, or customer SLA impact if unaddressed in production.',
        containmentSteps: [
          `Audit active connections and credentials on ${alert.deviceName}.`,
          'Confirm DMZ firewall boundary blocks unapproved IT-to-OT traversal.',
          'Use authorized Device Isolation only after verifying production fallback.',
        ],
        recoveryChecklist: [
          { id: `rc-${Date.now()}-1`, label: 'Confirm integrity of recent backups', owner: 'Sentinel', done: false },
          { id: `rc-${Date.now()}-2`, label: 'Rotate device or gateway credentials', owner: 'Cipher', done: false },
          { id: `rc-${Date.now()}-3`, label: 'Review customer impact & recovery memo', owner: 'Elena Vance', done: false },
        ],
        ceoStrategy: 'Stabilize critical OT operations first, then communicate verified posture to stakeholders.',
        sourceType: alert.isSimulated ? 'Simulated Telemetry' : 'Telemetry Confirmed',
      };
      return {
        ...prev,
        incidents: [inc, ...prev.incidents],
        activeNav: 'incidents',
        activity: [
          {
            id: `act-${Date.now()}`,
            category: 'recovery',
            actor: 'Aegis',
            actorRole: 'Incident Response Agent',
            title: `Escalated incident: ${inc.title}`,
            detail: 'Linked Edge AI alert directly to Incident Management and Business Recovery.',
            timestamp: 'Just now',
            outcome: inc.severity,
          },
          ...prev.activity,
        ],
      };
    });
  };

  const handleAddDevice = (
    device: Omit<NetworkDevice, 'id' | 'lastSeen' | 'anomalyScore' | 'lastClassification' | 'isSimulated'>,
  ) => {
    setState((prev) => ({
      ...prev,
      devices: [
        ...prev.devices,
        {
          ...device,
          id: `dev-${Date.now()}`,
          lastSeen: 'Just now',
          anomalyScore: 10,
          lastClassification: 'Normal',
          isSimulated: prev.simulationMode,
        },
      ],
      activity: [
        {
          id: `act-${Date.now()}`,
          category: 'edge',
          actor: prev.userRole,
          actorRole: 'Device Registry',
          title: `Registered device: ${device.name}`,
          detail: `${device.ipAddress} added to ${device.zone} zone.`,
          timestamp: 'Just now',
          outcome: 'Registered',
        },
        ...prev.activity,
      ],
    }));
  };

  const handleChangeDeviceStatus = (deviceId: string, nextStatus: DeviceStatus, reason: string) => {
    setState((prev) => {
      const target = prev.devices.find((d) => d.id === deviceId);
      if (!target) return prev;
      return {
        ...prev,
        devices: prev.devices.map((d) => (d.id === deviceId ? { ...d, status: nextStatus } : d)),
        activity: [
          {
            id: `act-${Date.now()}`,
            category: 'security',
            actor: prev.userRole,
            actorRole: 'Authorized Device Control',
            title: `${nextStatus === 'Isolated' ? 'Simulated isolation' : 'Restored'}: ${target.name}`,
            detail: `Reason: ${reason}`,
            timestamp: 'Just now',
            outcome: nextStatus,
          },
          ...prev.activity,
        ],
      };
    });
  };

  const handleAnswerRiskQuestion = (id: string, answer: 'yes' | 'partial' | 'no') => {
    setState((prev) => ({
      ...prev,
      riskQuestions: prev.riskQuestions.map((q) => (q.id === id ? { ...q, answer } : q)),
    }));
  };

  const handleUpdateIncidentStatus = (id: string, status: IncidentRecord['status']) => {
    setState((prev) => ({
      ...prev,
      incidents: prev.incidents.map((inc) => (inc.id === id ? { ...inc, status } : inc)),
    }));
  };

  const handleToggleChecklist = (incidentId: string, itemId: string) => {
    setState((prev) => ({
      ...prev,
      incidents: prev.incidents.map((inc) =>
        inc.id === incidentId
          ? {
              ...inc,
              recoveryChecklist: inc.recoveryChecklist.map((it) =>
                it.id === itemId ? { ...it, done: !it.done } : it,
              ),
            }
          : inc,
      ),
    }));
  };

  const handleCentralChatMessage = (
    agentId: CentralAgentId,
    userText: string,
    agentName: string,
    replyText: string,
    actionItems: string[],
  ) => {
    setState((prev) => ({
      ...prev,
      centralMessages: [
        ...prev.centralMessages,
        {
          id: `cm-u-${Date.now()}`,
          agentId,
          sender: 'user',
          speakerName: prev.userRole,
          text: userText,
          timestamp: 'Just now',
        },
        {
          id: `cm-a-${Date.now() + 1}`,
          agentId,
          sender: 'agent',
          speakerName: agentName,
          text: replyText,
          timestamp: 'Just now',
          actionItems,
        },
      ],
      activity: [
        {
          id: `act-${Date.now()}`,
          category: 'agent',
          actor: agentName,
          actorRole: 'AI Agent Centre',
          title: `Advised on: ${userText.slice(0, 60)}`,
          detail: replyText.slice(0, 120),
          timestamp: 'Just now',
          outcome: 'Completed',
        },
        ...prev.activity,
      ],
    }));
  };

  const handleAddRecoveryPlan = (plan: BusinessRecoveryPlan) => {
    setState((prev) => ({
      ...prev,
      recoveryPlans: [plan, ...prev.recoveryPlans],
      activity: [
        {
          id: `act-${Date.now()}`,
          category: 'recovery',
          actor: 'Phoenix',
          actorRole: 'Business Recovery Agent',
          title: `Generated continuity plan: ${plan.scenario.slice(0, 56)}`,
          detail: 'Coordinated incident response, continuity steps, and CEO strategy.',
          timestamp: 'Just now',
          outcome: 'Ready',
        },
        ...prev.activity,
      ],
    }));
  };

  const handleToggleMilestone = (id: string) => {
    setState((prev) => ({
      ...prev,
      startupMilestones: prev.startupMilestones.map((m) =>
        m.id === id ? { ...m, done: !m.done } : m,
      ),
    }));
  };

  const handleAddMilestone = (phase: StartupMilestone['phase'], title: string) => {
    setState((prev) => ({
      ...prev,
      startupMilestones: [
        ...prev.startupMilestones,
        { id: `ms-${Date.now()}`, phase, title, owner: 'Founder', done: false },
      ],
    }));
  };

  const handleApplyBrandPlan = (plan: {
    brandName: string;
    summary: string;
    goals: string[];
    tasks: { agentId: AgentId; title: string; priority: AgentTask['priority'] }[];
    milestones: { phase: StartupMilestone['phase']; title: string }[];
  }) => {
    const stamp = Date.now();
    const newTasks: AgentTask[] = plan.tasks.map((t, idx) => ({
      id: `task-bb-${stamp}-${idx}`,
      agentId: t.agentId,
      title: t.title,
      status: 'Queued',
      priority: t.priority,
      dueLabel: t.priority === 'Critical' ? 'Today · Urgent' : 'This Week',
      updatedAt: 'Just now',
    }));

    const newMilestones: StartupMilestone[] = plan.milestones.map((m, idx) => ({
      id: `ms-bb-${stamp}-${idx}`,
      phase: m.phase,
      title: m.title,
      owner: 'AI Team',
      done: false,
    }));

    setState((prev) => ({
      ...prev,
      companyName: plan.brandName || prev.companyName,
      businessSummary: plan.summary || prev.businessSummary,
      businessGoals: plan.goals.length ? plan.goals : prev.businessGoals,
      tasks: [...newTasks, ...prev.tasks],
      startupMilestones: [...newMilestones, ...prev.startupMilestones].slice(0, 14),
      agents: prev.agents.map((a) => {
        const added = newTasks.filter((nt) => nt.agentId === a.id).length;
        return added > 0 ? { ...a, activeQueue: a.activeQueue + added, status: 'Executing' } : a;
      }),
      activity: [
        {
          id: `act-bb-${stamp}`,
          category: 'task',
          actor: 'AI Startup Team',
          actorRole: 'Guided Brand Builder',
          title: `Launched plan for ${plan.brandName}: assigned ${newTasks.length} tasks`,
          detail: plan.summary.slice(0, 140),
          timestamp: 'Just now',
          outcome: 'Assigned',
        },
        ...prev.activity,
      ],
    }));
  };

  if (!state.hasEntered) {
    return (
      <EntryGate
        initialCompany={state.companyName}
        onSelectMode={handleSelectMode}
        onDownloadPpt={() => generateCadenceDeck(state)}
        onDownloadPdf={() => generateCadencePdf(state)}
      />
    );
  }

  const totalCompletedTasks = state.agents.reduce((sum, a) => sum + a.tasksCompleted, 0);
  const activeQuarantineCount = state.quarantine.filter((q) => q.status === 'Quarantined').length;
  const openEdgeAlertsCount = state.edgeAlerts.filter((a) => a.status === 'Open').length;

  const renderSectionById = (sectionId: NavSectionId) => {
    switch (sectionId) {
      case 'overview':
        return (
          <OverviewDashboard
            companyName={state.companyName}
            businessSummary={state.businessSummary}
            businessGoals={state.businessGoals}
            simulationMode={state.simulationMode}
            agents={state.agents}
            tasks={state.tasks}
            devices={state.devices}
            edgeAlerts={state.edgeAlerts}
            incidents={state.incidents}
            riskQuestions={state.riskQuestions}
            milestones={state.startupMilestones}
            activity={state.activity}
            onNavigate={navigate}
            onOpenBriefing={() => toggleBriefing(true)}
          />
        );
      case 'agent-centre':
        return (
          <AgentCentreSection
            companyName={state.companyName}
            businessSummary={state.businessSummary}
            userRole={state.userRole}
            edgeAlerts={state.edgeAlerts}
            incidents={state.incidents}
            messages={state.centralMessages}
            onSendMessage={handleCentralChatMessage}
          />
        );
      case 'startup-intelligence':
        return (
          <>
            <StartupBrandBuilder
              companyName={state.companyName}
              onApplyPlan={handleApplyBrandPlan}
              onOpenBriefing={() => toggleBriefing(true)}
              onViewTasks={() => navigate('business-management')}
            />
            <StartupMilestonesPanel
              milestones={state.startupMilestones}
              onToggleMilestone={handleToggleMilestone}
              onAddMilestone={handleAddMilestone}
            />
            <LeadershipSection
              companyName={state.companyName}
              agents={state.agents}
              tasks={state.tasks}
              onAssignTask={handleAssignTask}
              onUpdateAgentStatus={handleUpdateAgentStatus}
              onApproveTask={handleApproveTask}
              onOpenBriefing={() => toggleBriefing(true)}
            />
          </>
        );
      case 'business-management':
        return (
          <PipelineSection
            companyName={state.companyName}
            agents={state.agents}
            tasks={state.tasks}
            quarantineCount={activeQuarantineCount}
            onApproveTask={handleApproveTask}
            onNavigateSecurity={() => navigate('threat-detection')}
          />
        );
      case 'business-recovery':
        return (
          <BusinessRecoverySection
            companyName={state.companyName}
            edgeAlerts={state.edgeAlerts}
            incidents={state.incidents}
            recoveryPlans={state.recoveryPlans}
            onAddPlan={handleAddRecoveryPlan}
            onToggleChecklist={handleToggleChecklist}
          />
        );
      case 'edge-ai':
        return (
          <EdgeAICentreSection
            devices={state.devices}
            simulationMode={state.simulationMode}
            lastEdgeBatch={state.lastEdgeBatch}
            onBatchAnalyzed={handleEdgeBatchAnalyzed}
          />
        );
      case 'network-monitoring':
        return (
          <NetworkMonitoringSection
            devices={state.devices}
            links={state.networkLinks}
            simulationMode={state.simulationMode}
            onToggleSimulation={() =>
              setState((prev) => ({ ...prev, simulationMode: !prev.simulationMode }))
            }
          />
        );
      case 'device-management':
        return (
          <DeviceManagementSection
            devices={state.devices}
            userRole={state.userRole}
            onAddDevice={handleAddDevice}
            onChangeDeviceStatus={handleChangeDeviceStatus}
          />
        );
      case 'risk-assessment':
        return (
          <RiskAssessmentSection
            questions={state.riskQuestions}
            edgeAlerts={state.edgeAlerts}
            onAnswerQuestion={handleAnswerRiskQuestion}
          />
        );
      case 'threat-detection':
        return (
          <>
            <EdgeAlertsPanel
              alerts={state.edgeAlerts}
              userRole={state.userRole}
              onAcknowledgeAlert={handleAcknowledgeAlert}
              onResolveAlert={handleResolveAlert}
              onEscalateToIncident={handleEscalateAlertToIncident}
            />
            <IndustrySecuritySection
              companyName={state.companyName}
              securityAgents={state.securityAgents}
              policies={state.securityPolicies}
              quarantine={state.quarantine}
              lastScan={state.lastScan}
              onToggleAgent={handleToggleSecurityAgent}
              onTogglePolicy={handleTogglePolicy}
              onScanComplete={handleScanComplete}
              onQuarantineFinding={handleQuarantineFinding}
              onUpdateQuarantineStatus={handleUpdateQuarantineStatus}
              onDeleteQuarantine={handleDeleteQuarantine}
            />
          </>
        );
      case 'incidents':
        return (
          <IncidentManagementSection
            incidents={state.incidents}
            userRole={state.userRole}
            onUpdateStatus={handleUpdateIncidentStatus}
            onToggleChecklist={handleToggleChecklist}
            onNavigateRecovery={() => navigate('business-recovery')}
          />
        );
      case 'reports-analytics':
        return (
          <>
            <SecurityReportPanel
              companyName={state.companyName}
              devices={state.devices}
              edgeAlerts={state.edgeAlerts}
              incidents={state.incidents}
              quarantine={state.quarantine}
              riskQuestions={state.riskQuestions}
              simulationMode={state.simulationMode}
            />
            <AnalyticsSection
              agents={state.agents}
              quarantine={state.quarantine}
              totalCompletedTasks={totalCompletedTasks}
            />
          </>
        );
      case 'notifications':
        return (
          <ActivitySection
            agents={state.agents}
            activity={state.activity}
            onAssignTask={handleAssignTask}
          />
        );
      case 'settings':
        return (
          <SettingsSection
            state={state}
            onUpdateProfile={(companyName, businessSummary) =>
              setState((prev) => ({ ...prev, companyName, businessSummary }))
            }
            onChangeRole={(userRole: UserRole) => setState((prev) => ({ ...prev, userRole }))}
            onToggleSimulation={() =>
              setState((prev) => ({ ...prev, simulationMode: !prev.simulationMode }))
            }
            onResetDemo={() => {
              const fresh = createInitialState();
              setState({ ...fresh, hasEntered: true });
            }}
          />
        );
    }
  };

  const renderMainContent = () => {
    if (voiceHubOpen) {
      return (
        <VoiceCallHub
          companyName={state.companyName}
          businessSummary={state.businessSummary}
          userRole={state.userRole}
          onOpenVideoMeeting={() => toggleBriefing(true)}
          onOpenBrandBuilder={() => navigate('startup-intelligence')}
        />
      );
    }

    if (!scrollMode && briefingOpen) {
      return (
        <BriefingRoomSection
          companyName={state.companyName}
          mode={state.mode}
          tasks={state.tasks}
          quarantine={state.quarantine}
          messages={state.briefingMessages}
          onAppendReplies={handleAppendBriefingReplies}
        />
      );
    }

    if (!scrollMode) {
      return renderSectionById(state.activeNav);
    }

    return (
      <div className="space-y-16">
        {ROADMAP_SCROLL_IDS.map((id, idx) => {
          const prevId = idx > 0 ? ROADMAP_SCROLL_IDS[idx - 1] : null;
          const nextId = idx < ROADMAP_SCROLL_IDS.length - 1 ? ROADMAP_SCROLL_IDS[idx + 1] : null;
          return (
            <section
              key={id}
              id={`section-${id}`}
              data-section-id={id}
              className="scroll-mt-24 space-y-6"
            >
              {idx > 0 && (
                <div className="pb-2">
                  <div className="section-crystal-divider mb-4" />
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-xs font-bold tracking-widest text-white tabular-nums">
                        {String(idx + 1).padStart(2, '0')} / {ROADMAP_SCROLL_IDS.length}
                      </span>
                      <span className="font-display-italic text-crystal-shine text-xl sm:text-2xl">
                        {NAV_LABELS[id]}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      {prevId && (
                        <button
                          type="button"
                          onClick={() => navigate(prevId)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-white/25 bg-black/80 px-3 py-1.5 text-[11px] font-semibold text-white transition-colors hover:border-white hover:bg-white hover:text-black whitespace-nowrap"
                        >
                          <ArrowLeft className="h-3 w-3" />
                          Previous
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          nextId ? navigate(nextId) : toggleBriefing(true)
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-[11px] font-semibold text-black transition-opacity hover:opacity-90 whitespace-nowrap"
                      >
                        Next
                        <ArrowRight className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                </div>
              )}
              {renderSectionById(id)}
            </section>
          );
        })}

        {/* Executive Briefing Room at the end of the compact 4-stage roadmap scroll */}
        <section
          id="section-briefing"
          data-section-id="briefing"
          className="scroll-mt-24 space-y-6"
        >
          <div className="pb-2">
            <div className="section-crystal-divider mb-4" />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="font-mono text-xs font-bold tracking-widest text-white tabular-nums">
                  CALL
                </span>
                <span className="font-display-italic text-crystal-shine text-xl sm:text-2xl">
                  Executive Briefing Room
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => navigate(ROADMAP_SCROLL_IDS[ROADMAP_SCROLL_IDS.length - 1])}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/25 bg-black/80 px-3 py-1.5 text-[11px] font-semibold text-white transition-colors hover:border-white hover:bg-white hover:text-black whitespace-nowrap"
                >
                  <ArrowLeft className="h-3 w-3" />
                  Previous
                </button>
                <button
                  type="button"
                  onClick={() => navigate('overview')}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-[11px] font-semibold text-black transition-opacity hover:opacity-90 whitespace-nowrap"
                >
                  <ArrowUp className="h-3 w-3" />
                  Back to Top
                </button>
              </div>
            </div>
          </div>
          <BriefingRoomSection
            companyName={state.companyName}
            mode={state.mode}
            tasks={state.tasks}
            quarantine={state.quarantine}
            messages={state.briefingMessages}
            onAppendReplies={handleAppendBriefingReplies}
          />
        </section>
      </div>
    );
  };

  return (
    <div className="relative flex min-h-screen bg-black text-zinc-100">
      <CelestialBackdrop moonSize="workspace" showMoon />

      {/* Responsive Left Sidebar (14 Organized Ecosystem Modules) */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[256px] flex-col border-r border-white/20 bg-black/80 backdrop-blur-xl transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        aria-label="Primary ecosystem navigation"
      >
        <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
          <button
            type="button"
            onClick={handleReturnToEntry}
            className="font-display-italic text-crystal-shine text-3xl font-bold tracking-wide hover:opacity-90 whitespace-nowrap"
          >
            Cadence
          </button>
          <button
            type="button"
            aria-label="Close menu"
            onClick={() => setMobileMenuOpen(false)}
            className="text-zinc-400 hover:text-white lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          {(() => {
            const CORE_IDS: NavSectionId[] = [
              'overview',
              'startup-intelligence',
              'agent-centre',
              'business-management',
              'edge-ai',
              'business-recovery',
            ];
            const CORE_LABELS: Partial<Record<NavSectionId, string>> = {
              overview: 'Overview',
              'startup-intelligence': 'Build My Brand',
              'agent-centre': 'AI Agent Centre',
              'business-management': 'Tasks & Revenue',
              'edge-ai': 'Security & Edge AI',
              'business-recovery': 'Business Recovery',
            };
            const allItems = NAV_GROUPS.flatMap((g) => g.items);
            const coreItems = CORE_IDS.map((id) => allItems.find((it) => it.id === id)).filter(
              (it): it is { id: NavSectionId; label: string } => Boolean(it),
            );
            const moreItems = allItems.filter((it) => !CORE_IDS.includes(it.id));
            const moreHasActive = moreItems.some(
              (it) => !voiceHubOpen && !briefingOpen && !briefingInView && state.activeNav === it.id,
            );
            const expanded = showMoreTools || moreHasActive;

            const renderNavBtn = (item: { id: NavSectionId; label: string }, overrideLabel?: string) => {
              const active = !voiceHubOpen && !briefingOpen && !briefingInView && state.activeNav === item.id;
              const showCount = item.id === 'threat-detection' && openEdgeAlertsCount > 0;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.id)}
                  className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-white text-black font-semibold'
                      : 'text-zinc-300 hover:bg-white/[0.06] hover:text-white'
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    {NAV_ICON[item.id]}
                    <span className="truncate">{overrideLabel || item.label}</span>
                  </span>
                  {showCount && (
                    <span className={`font-mono text-[10px] tabular-nums ${active ? 'text-black' : 'text-amber-300'}`}>
                      {openEdgeAlertsCount}
                    </span>
                  )}
                </button>
              );
            };

            return (
              <>
                <div>
                  <p className="mb-1.5 px-2.5 text-[11px] font-medium tracking-wider text-zinc-500">
                    Workspace
                  </p>
                  <div className="space-y-0.5">
                    {coreItems.map((item) => renderNavBtn(item, CORE_LABELS[item.id]))}
                  </div>
                </div>

                <div>
                  <p className="mb-1.5 px-2.5 text-[11px] font-medium tracking-wider text-zinc-500">
                    Connect &amp; Calls
                  </p>
                  <div className="space-y-0.5">
                    <button
                      type="button"
                      onClick={openVoiceHub}
                      className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs transition-colors whitespace-nowrap ${
                        voiceHubOpen
                          ? 'bg-emerald-300 text-black font-semibold'
                          : 'text-zinc-300 hover:bg-white/[0.06] hover:text-white'
                      }`}
                    >
                      <PhoneCall className="h-4 w-4 shrink-0" />
                      <span className="truncate">Voice Call &amp; Messages</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleBriefing(true)}
                      className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs transition-colors whitespace-nowrap ${
                        !voiceHubOpen && (briefingOpen || briefingInView)
                          ? 'bg-white text-black font-semibold'
                          : 'text-zinc-300 hover:bg-white/[0.06] hover:text-white'
                      }`}
                    >
                      <Video className="h-4 w-4 shrink-0" />
                      <span className="truncate">Video Meetings</span>
                    </button>
                  </div>
                </div>

                <div>
                  <button
                    type="button"
                    onClick={() => setShowMoreTools((prev) => !prev)}
                    className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-[11px] font-medium tracking-wider text-zinc-400 transition-colors hover:bg-white/[0.05] hover:text-white"
                  >
                    <span>More Tools ({moreItems.length})</span>
                    {expanded ? (
                      <ChevronDown className="h-3.5 w-3.5" />
                    ) : (
                      <ChevronRight className="h-3.5 w-3.5" />
                    )}
                  </button>
                  {expanded && (
                    <div className="mt-1 space-y-0.5">
                      {moreItems.map((item) => renderNavBtn(item))}
                    </div>
                  )}
                </div>
              </>
            );
          })()}
        </nav>

        <div className="border-t border-white/10 p-4 text-[11px] text-zinc-400">
          <p className="truncate font-medium text-zinc-200">{state.companyName}</p>
          <p className="mt-0.5 truncate">{state.userRole}</p>
        </div>
      </aside>

      {/* Mobile drawer scrim */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/70 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Main Content Area */}
      <div className="relative z-10 flex min-w-0 flex-1 flex-col">
        {/* Clean top bar with always-accessible Back & Forward history buttons */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-white/15 bg-black/80 px-5 backdrop-blur-lg">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              aria-label="Open navigation"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-md p-1.5 text-zinc-200 hover:text-white lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>

            {/* Always-visible Back & Forward buttons */}
            <div className="flex items-center gap-1 rounded-lg border border-white/20 bg-black/70 p-0.5 shrink-0">
              <button
                type="button"
                onClick={handleGoBack}
                disabled={!canGoBack}
                title="Go Back (Alt + Left Arrow)"
                aria-label="Go back to previous page"
                className="inline-flex h-8 w-8 items-center justify-center rounded-md text-white transition-colors hover:bg-white/15 disabled:opacity-35 disabled:hover:bg-transparent"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={handleGoForward}
                disabled={!canGoForward}
                title="Go Forward (Alt + Right Arrow)"
                aria-label="Go forward to next page"
                className="inline-flex h-8 w-8 items-center justify-center rounded-md text-white transition-colors hover:bg-white/15 disabled:opacity-35 disabled:hover:bg-transparent"
              >
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>

            <div className="min-w-0 flex items-center gap-2 text-xs text-zinc-300 pl-1">
              <span className="hidden sm:inline truncate">{state.companyName}</span>
              <span className="hidden sm:inline text-white/40" aria-hidden="true">/</span>
              <span className="truncate font-display-italic text-base sm:text-lg font-extrabold text-white">
                {voiceHubOpen
                  ? 'Voice Call & Google Research'
                  : briefingOpen || briefingInView
                  ? 'Video Meeting Room'
                  : NAV_LABELS[state.activeNav]}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            <span className="hidden xl:inline-flex items-center gap-1.5 text-xs text-zinc-300 whitespace-nowrap">
              <Activity className="h-3.5 w-3.5" />
              {state.simulationMode ? 'Simulated Telemetry' : 'Edge Ready'}
            </span>
            <button
              type="button"
              onClick={() => {
                setScrollMode((prev) => {
                  const next = !prev;
                  if (next) {
                    const target = ROADMAP_SCROLL_IDS.includes(state.activeNav)
                      ? state.activeNav
                      : 'overview';
                    setBriefingOpen(false);
                    setBriefingInView(false);
                    setState((s) => ({ ...s, activeNav: target }));
                    window.requestAnimationFrame(() => scrollToSection(target));
                  } else {
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }
                  return next;
                });
              }}
              title={scrollMode ? 'Switch to focused single-section view' : 'Switch to compact 4-stage roadmap scroll'}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/25 bg-black/75 px-3 py-2 text-xs font-semibold text-white transition-colors hover:border-white hover:bg-white/10 whitespace-nowrap shrink-0"
            >
              {scrollMode ? (
                <>
                  <Layers className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Roadmap Scroll</span>
                </>
              ) : (
                <>
                  <Square className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Focused View</span>
                </>
              )}
            </button>
            <button
              type="button"
              disabled={exportingPpt}
              onClick={async () => {
                setExportingPpt(true);
                try {
                  await generateCadenceDeck(state);
                } finally {
                  setExportingPpt(false);
                }
              }}
              title="Download 12-slide Cosmic PowerPoint presentation (.pptx)"
              className="inline-flex items-center gap-1.5 rounded-lg border border-sky-300/45 bg-black/75 px-3 py-2 text-xs font-semibold text-sky-200 transition-colors hover:border-sky-200 hover:bg-sky-400/15 disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{exportingPpt ? 'Creating PPT...' : 'Download PPT'}</span>
            </button>
            <button
              type="button"
              disabled={exportingPdf}
              onClick={async () => {
                setExportingPdf(true);
                try {
                  await generateCadencePdf(state);
                } finally {
                  setExportingPdf(false);
                }
              }}
              title="Download 12-page Cosmic PDF presentation (.pdf)"
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300/45 bg-black/75 px-3 py-2 text-xs font-semibold text-emerald-200 transition-colors hover:border-emerald-200 hover:bg-emerald-400/15 disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <FileText className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{exportingPdf ? 'Creating PDF...' : 'Download PDF'}</span>
            </button>
            <button
              type="button"
              onClick={openVoiceHub}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                voiceHubOpen
                  ? 'border-emerald-300 bg-emerald-300 text-black'
                  : 'border-emerald-300/45 bg-black/75 text-emerald-200 hover:border-emerald-200 hover:bg-emerald-400/15'
              }`}
            >
              <PhoneCall className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Voice Call</span>
            </button>
            <button
              type="button"
              onClick={() => toggleBriefing()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3.5 py-2 text-xs font-semibold text-black transition-opacity hover:opacity-90 whitespace-nowrap shrink-0"
            >
              <Video className="h-3.5 w-3.5" />
              <span>{!voiceHubOpen && (briefingOpen || briefingInView) ? 'Back to Top' : 'Video Meeting'}</span>
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1320px] flex-1 px-6 pb-16 pt-8">
          {renderMainContent()}

          {/* Persistent Previous / Next Module Navigation Bar */}
          {(() => {
            const activeList = scrollMode ? ROADMAP_SCROLL_IDS : ORDERED_NAV_IDS;
            const isBriefingActive = briefingOpen || briefingInView;
            const currentIdx = Math.max(0, activeList.indexOf(state.activeNav));
            const prevNavId = currentIdx > 0 ? activeList[currentIdx - 1] : null;
            const nextNavId =
              currentIdx >= 0 && currentIdx < activeList.length - 1
                ? activeList[currentIdx + 1]
                : null;

            return (
              <div
                className={
                  scrollMode
                    ? 'sticky bottom-4 z-20 mt-12 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/25 bg-black/85 px-4 py-3 shadow-[0_0_32px_rgba(0,0,0,0.9),inset_0_1px_0_rgba(255,255,255,0.18)] backdrop-blur-xl'
                    : 'mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-white/20 pt-6'
                }
              >
                <button
                  type="button"
                  onClick={() => {
                    if (isBriefingActive) {
                      if (scrollMode) {
                        navigate(ROADMAP_SCROLL_IDS[ROADMAP_SCROLL_IDS.length - 1]);
                      } else {
                        toggleBriefing(false);
                      }
                    } else if (prevNavId) {
                      navigate(prevNavId);
                    } else {
                      handleReturnToEntry();
                    }
                  }}
                  className="inline-flex items-center gap-2 rounded-lg border border-white/30 bg-black/85 px-4 py-2 text-xs font-semibold text-white transition-colors hover:border-white hover:bg-white hover:text-black whitespace-nowrap"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  {isBriefingActive
                    ? `Previous: ${NAV_LABELS[scrollMode ? ROADMAP_SCROLL_IDS[ROADMAP_SCROLL_IDS.length - 1] : state.activeNav]}`
                    : prevNavId
                    ? `Previous: ${NAV_LABELS[prevNavId]}`
                    : 'Previous: Entry Screen'}
                </button>

                <div className="hidden items-center gap-3 md:flex">
                  <span className="font-mono text-xs font-bold text-white tabular-nums">
                    {isBriefingActive ? 'Briefing Room' : `${currentIdx + 1} / ${activeList.length}`}
                  </span>
                  {!isBriefingActive && (
                    <div className="flex items-center gap-1" aria-hidden="true">
                      {activeList.map((id, i) => (
                        <button
                          key={id}
                          type="button"
                          aria-label={`Jump to ${NAV_LABELS[id]}`}
                          onClick={() => navigate(id)}
                          className={`h-1.5 rounded-full transition-all duration-150 ${
                            i === currentIdx ? 'w-5 bg-white shadow-[0_0_10px_rgba(255,255,255,0.9)]' : 'w-1.5 bg-white/35 hover:bg-white/75'
                          }`}
                        />
                      ))}
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    if (isBriefingActive) {
                      navigate('overview');
                    } else if (nextNavId) {
                      navigate(nextNavId);
                    } else if (scrollMode) {
                      toggleBriefing(true);
                    } else {
                      navigate('overview');
                    }
                  }}
                  className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-xs font-semibold text-black transition-opacity hover:opacity-90 whitespace-nowrap"
                >
                  {isBriefingActive
                    ? 'Next: Back to Top'
                    : nextNavId
                    ? `Next: ${NAV_LABELS[nextNavId]}`
                    : scrollMode
                    ? 'Next: Briefing Room'
                    : 'Next: Overview Dashboard'}
                  {isBriefingActive ? <ArrowUp className="h-3.5 w-3.5" /> : <ArrowRight className="h-3.5 w-3.5" />}
                </button>
              </div>
            );
          })()}
        </main>

        <footer className="border-t border-white/15 py-5">
          <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-3 px-6 text-xs text-zinc-300">
            <span>AI Business Intelligence &amp; Secure Edge AI Ecosystem</span>
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => navigate('settings')}
                className="hover:text-white transition-colors"
              >
                Scope &amp; Settings
              </button>
              <button
                type="button"
                onClick={handleReturnToEntry}
                className="hover:text-white transition-colors"
              >
                Switch Entry Mode
              </button>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
