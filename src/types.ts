export type WorkspaceMode = 'startup' | 'entrepreneur' | 'security';

export type ChapterId =
  | 'team'
  | 'pipeline'
  | 'security'
  | 'analytics'
  | 'activity'
  | 'briefing';

export type NavSectionId =
  | 'overview'
  | 'agent-centre'
  | 'startup-intelligence'
  | 'business-management'
  | 'business-recovery'
  | 'edge-ai'
  | 'network-monitoring'
  | 'device-management'
  | 'risk-assessment'
  | 'threat-detection'
  | 'incidents'
  | 'reports-analytics'
  | 'notifications'
  | 'settings';

export type UserRole = 'Owner / Admin' | 'Security Operator' | 'Analyst / Viewer';

export type DivisionId = 'growth' | 'build' | 'command';

export type AgentId =
  | 'marketing'
  | 'sales'
  | 'research'
  | 'product'
  | 'webdev'
  | 'support'
  | 'finance'
  | 'operations'
  | 'strategy';

export type SecurityAgentId = 'sentinel' | 'aegis' | 'cipher' | 'veritas';

export type CentralAgentId =
  | 'ceo'
  | 'startup-mentor'
  | 'strategist'
  | 'financial-advisor'
  | 'marketing-advisor'
  | 'business-recovery'
  | 'cyber-advisor'
  | 'edge-monitor'
  | 'threat-analyst'
  | 'incident-responder';

export type AgentStatus = 'Active' | 'Monitoring' | 'Executing' | 'Standby';

export type ActivityCategory = 'agent' | 'security' | 'approval' | 'task' | 'briefing' | 'edge' | 'recovery';

export type ThreatSeverity = 'Low' | 'Medium' | 'High' | 'Critical';

export type SecurityCategory =
  | 'Fake Data'
  | 'Malicious Payload'
  | 'Data Anomaly'
  | 'Leak / Exposure';

export type ScanVerdict = 'Clean' | 'Suspicious' | 'Critical Threat';

export type NetworkZone = 'IT' | 'OT' | 'DMZ';

export type DeviceStatus = 'Online' | 'Degraded' | 'Isolated' | 'Offline';

export interface NetworkDevice {
  id: string;
  name: string;
  ipAddress: string;
  category: string;
  zone: NetworkZone;
  status: DeviceStatus;
  packetRateHz: number;
  bytesPerSec: number;
  failedAuthCount: number;
  crossZoneAttempts: number;
  latencyMs: number;
  portEntropy: number;
  lastSeen: string;
  anomalyScore: number;
  lastClassification: 'Normal' | 'Suspected Anomaly' | 'Suspicious Cross-Zone' | 'Critical Anomaly';
  isSimulated: boolean;
}

export interface NetworkLink {
  id: string;
  sourceId: string;
  targetId: string;
  protocol: string;
  suspicious: boolean;
  label: string;
}

export interface EdgeAlert {
  id: string;
  deviceId: string;
  deviceName: string;
  zone: NetworkZone;
  severity: ThreatSeverity;
  classification: 'Suspected Anomaly' | 'Suspicious Cross-Zone' | 'Critical Anomaly';
  anomalyScore: number;
  reasons: string[];
  timestamp: string;
  status: 'Open' | 'Acknowledged' | 'Resolved';
  acknowledgedBy?: string;
  engine: string;
  isSimulated: boolean;
}

export interface EdgeScanBatchRecord {
  id: string;
  device_id: string;
  zone: NetworkZone;
  anomaly_score: number;
  raw_score: number;
  is_anomaly: boolean;
  classification: 'Normal' | 'Suspected Anomaly' | 'Suspicious Cross-Zone' | 'Critical Anomaly';
  severity: ThreatSeverity;
  reasons: string[];
  timestamp: string;
  engine: string;
}

export interface RecoveryChecklistItem {
  id: string;
  label: string;
  owner: string;
  done: boolean;
}

export interface IncidentRecord {
  id: string;
  title: string;
  sourceAlertId?: string;
  deviceId?: string;
  deviceName?: string;
  severity: ThreatSeverity;
  status: 'Open' | 'Contained' | 'Recovering' | 'Resolved';
  detectedAt: string;
  explanation: string;
  businessImpact: string;
  containmentSteps: string[];
  recoveryChecklist: RecoveryChecklistItem[];
  ceoStrategy: string;
  sourceType: 'Telemetry Confirmed' | 'Simulated Telemetry' | 'Questionnaire Assessment';
}

export interface RiskQuestion {
  id: string;
  category: 'Access & Identity' | 'Data Protection' | 'OT/IT Segmentation' | 'Incident Continuity';
  prompt: string;
  weight: number;
  answer: 'yes' | 'partial' | 'no' | null;
  recommendation: string;
}

export interface StartupMilestone {
  id: string;
  phase: 'Validation' | 'Build' | 'Launch' | 'Scale';
  title: string;
  owner: string;
  done: boolean;
}

export interface CentralAgentProfile {
  id: CentralAgentId;
  group: 'business' | 'cybersecurity';
  name: string;
  title: string;
  specialty: string;
  status: AgentStatus;
  suggestedPrompts: string[];
  linkedSecurityId?: SecurityAgentId;
  linkedDeptId?: AgentId;
  portrait?: boolean;
}

export interface CentralChatMessage {
  id: string;
  agentId: CentralAgentId;
  sender: 'user' | 'agent';
  speakerName: string;
  text: string;
  timestamp: string;
  actionItems?: string[];
}

export interface BusinessRecoveryPlan {
  id: string;
  scenario: string;
  diagnosis: string;
  immediateActions: string[];
  continuitySteps: string[];
  ceoGuidance: string;
  generatedAt: string;
  source: 'Live AI' | 'Starter Template';
}

export interface AgentTask {
  id: string;
  agentId: AgentId;
  title: string;
  status: 'Queued' | 'In Progress' | 'Awaiting Approval' | 'Completed';
  priority: 'Standard' | 'High' | 'Critical';
  dueLabel: string;
  updatedAt: string;
}

export interface AgentProfile {
  id: AgentId;
  name: string;
  role: string;
  department: string;
  division: DivisionId;
  status: AgentStatus;
  focus: string;
  outputMetricLabel: string;
  outputMetricValue: string;
  capabilityScore: number;
  velocityScore: number;
  tasksCompleted: number;
  activeQueue: number;
}

export interface SecurityAgentProfile {
  id: SecurityAgentId;
  name: string;
  title: string;
  specialty: string;
  status: AgentStatus;
  scansCompleted: number;
  threatsBlocked: number;
  detectionFocus: string[];
  enabled: boolean;
}

export interface SecurityFinding {
  id: string;
  agent: SecurityAgentId | string;
  category: SecurityCategory | string;
  severity: ThreatSeverity | string;
  title: string;
  evidence: string;
  explanation: string;
  remediation: string;
}

export interface SecurityScanResult {
  id: string;
  dataType: string;
  sourceLabel: string;
  payloadPreview: string;
  verdict: ScanVerdict;
  summary: string;
  fakeDataScore: number;
  maliciousScore: number;
  integrityScore: number;
  recommendedAction: string;
  findings: SecurityFinding[];
  scannedAt: string;
}

export interface QuarantineItem {
  id: string;
  title: string;
  dataType: string;
  category: string;
  severity: ThreatSeverity | string;
  status: 'Quarantined' | 'Verified Clean' | 'Remediated';
  fakeDataScore: number;
  maliciousScore: number;
  evidence: string;
  agent: string;
  timestamp: string;
}

export interface SecurityPolicy {
  id: string;
  label: string;
  description: string;
  enabled: boolean;
}

export interface ActivityEvent {
  id: string;
  category: ActivityCategory;
  actor: string;
  actorRole: string;
  title: string;
  detail: string;
  timestamp: string;
  outcome?: string;
  read?: boolean;
}

export interface BriefingReply {
  speaker: 'Elena Vance' | 'Tomas Lind' | 'Sentinel' | 'Founder';
  role: string;
  text: string;
  timestamp: string;
}

export interface SamplePayload {
  id: string;
  label: string;
  dataType: string;
  description: string;
  payload: string;
}

export interface WorkspaceState {
  mode: WorkspaceMode;
  companyName: string;
  businessSummary: string;
  businessGoals: string[];
  userRole: UserRole;
  hasEntered: boolean;
  activeNav: NavSectionId;
  activeChapter: ChapterId;
  viewAll: boolean;
  simulationMode: boolean;
  agents: AgentProfile[];
  tasks: AgentTask[];
  securityAgents: SecurityAgentProfile[];
  securityPolicies: SecurityPolicy[];
  quarantine: QuarantineItem[];
  lastScan: SecurityScanResult | null;
  scanHistory: SecurityScanResult[];
  activity: ActivityEvent[];
  briefingMessages: BriefingReply[];
  // Integrated PS-06 Secure Edge AI & Business Recovery Ecosystem state
  devices: NetworkDevice[];
  networkLinks: NetworkLink[];
  edgeAlerts: EdgeAlert[];
  lastEdgeBatch: EdgeScanBatchRecord[];
  incidents: IncidentRecord[];
  riskQuestions: RiskQuestion[];
  startupMilestones: StartupMilestone[];
  centralMessages: CentralChatMessage[];
  recoveryPlans: BusinessRecoveryPlan[];
}
