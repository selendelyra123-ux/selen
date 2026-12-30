/**
 * Built-in pure TypeScript Isolation Forest anomaly detection engine.
 * Used as the active local server-side detector when no external Python FastAPI
 * gateway (`EDGE_AI_URL`) is configured.
 *
 * Implements the standard Liu et al. (2008) Isolation Forest algorithm:
 * - Builds an ensemble of random binary partitioning trees over baseline telemetry
 * - Computes average path length E(h(x)) normalized by c(n)
 * - Outputs anomaly score s(x, n) = 2^(-E(h(x)) / c(n)) scaled to 0..100
 * - Explains feature-level standard deviation deviations honestly
 */

export interface TelemetryRecord {
  device_id: string;
  zone: 'IT' | 'OT' | 'DMZ';
  packet_rate_hz: number;
  bytes_per_sec: number;
  failed_auth_count: number;
  cross_zone_attempts: number;
  latency_ms: number;
  port_entropy: number;
}

export interface TelemetryAnalysisResult {
  device_id: string;
  zone: 'IT' | 'OT' | 'DMZ';
  anomaly_score: number;
  raw_score: number;
  is_anomaly: boolean;
  classification: 'Normal' | 'Suspected Anomaly' | 'Suspicious Cross-Zone' | 'Critical Anomaly';
  severity: 'Low' | 'Medium' | 'High' | 'Critical';
  reasons: string[];
  features: Record<FeatureKey, number>;
  timestamp: string;
  engine: 'server-ts-isolation-forest' | 'python-sklearn-isolation-forest';
}

export type FeatureKey =
  | 'packet_rate_hz'
  | 'bytes_per_sec'
  | 'failed_auth_count'
  | 'cross_zone_attempts'
  | 'latency_ms'
  | 'port_entropy';

const FEATURE_KEYS: FeatureKey[] = [
  'packet_rate_hz',
  'bytes_per_sec',
  'failed_auth_count',
  'cross_zone_attempts',
  'latency_ms',
  'port_entropy',
];

interface ITreeNode {
  leaf: boolean;
  size: number;
  feature?: FeatureKey;
  split?: number;
  left?: ITreeNode;
  right?: ITreeNode;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function harmonicC(n: number): number {
  if (n <= 1) return 0;
  if (n === 2) return 1;
  return 2 * (Math.log(n - 1) + 0.5772156649) - (2 * (n - 1)) / n;
}

function gaussian(rand: () => number, mean: number, std: number): number {
  const u1 = Math.max(rand(), 1e-7);
  const u2 = rand();
  return mean + std * Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

export function generateBaselineTelemetry(count = 160, seed = 42): Record<FeatureKey, number>[] {
  const rand = mulberry32(seed);
  const rows: Record<FeatureKey, number>[] = [];
  for (let i = 0; i < count; i++) {
    rows.push({
      packet_rate_hz: Math.min(95, Math.max(10, gaussian(rand, 42, 9))),
      bytes_per_sec: Math.min(38000, Math.max(4000, gaussian(rand, 18500, 4200))),
      failed_auth_count: Math.min(2, Math.max(0, Math.round(rand() < 0.78 ? 0 : rand() < 0.9 ? 1 : 2))),
      cross_zone_attempts: Math.min(1, Math.max(0, rand() < 0.88 ? 0 : 1)),
      latency_ms: Math.min(40, Math.max(4, gaussian(rand, 16, 4))),
      port_entropy: Math.min(2.2, Math.max(0.5, gaussian(rand, 1.25, 0.25))),
    });
  }
  return rows;
}

export class IsolationForestEngine {
  private trees: ITreeNode[] = [];
  private sampleSize = 64;
  private nTrees = 48;
  private threshold = 0.61;
  private means: Record<FeatureKey, number> = {
    packet_rate_hz: 42,
    bytes_per_sec: 18500,
    failed_auth_count: 0.3,
    cross_zone_attempts: 0.12,
    latency_ms: 16,
    port_entropy: 1.25,
  };
  private stds: Record<FeatureKey, number> = {
    packet_rate_hz: 9,
    bytes_per_sec: 4200,
    failed_auth_count: 0.55,
    cross_zone_attempts: 0.32,
    latency_ms: 4,
    port_entropy: 0.25,
  };
  public trainedAt = '';
  public trainingCount = 0;

  constructor(nTrees = 48, sampleSize = 64) {
    this.nTrees = nTrees;
    this.sampleSize = sampleSize;
    this.train(generateBaselineTelemetry(160, 42));
  }

  private buildTree(rows: Record<FeatureKey, number>[], depth: number, maxDepth: number, rand: () => number): ITreeNode {
    if (depth >= maxDepth || rows.length <= 1) {
      return { leaf: true, size: rows.length };
    }
    const feature = FEATURE_KEYS[Math.floor(rand() * FEATURE_KEYS.length)];
    let min = Infinity;
    let max = -Infinity;
    for (const row of rows) {
      const v = row[feature];
      if (v < min) min = v;
      if (v > max) max = v;
    }
    if (max - min < 1e-9) {
      return { leaf: true, size: rows.length };
    }
    const split = min + rand() * (max - min);
    const leftRows: Record<FeatureKey, number>[] = [];
    const rightRows: Record<FeatureKey, number>[] = [];
    for (const row of rows) {
      if (row[feature] < split) leftRows.push(row);
      else rightRows.push(row);
    }
    return {
      leaf: false,
      size: rows.length,
      feature,
      split,
      left: this.buildTree(leftRows, depth + 1, maxDepth, rand),
      right: this.buildTree(rightRows, depth + 1, maxDepth, rand),
    };
  }

  private pathLength(row: Record<FeatureKey, number>, node: ITreeNode, depth: number): number {
    if (node.leaf || !node.feature || node.split === undefined || !node.left || !node.right) {
      return depth + harmonicC(node.size);
    }
    if (row[node.feature] < node.split) {
      return this.pathLength(row, node.left, depth + 1);
    }
    return this.pathLength(row, node.right, depth + 1);
  }

  public train(baselineRows: Record<FeatureKey, number>[]) {
    const rand = mulberry32(1337);
    const data = baselineRows.length >= 20 ? baselineRows : generateBaselineTelemetry(160, 42);
    this.trainingCount = data.length;
    for (const key of FEATURE_KEYS) {
      const vals = data.map((r) => r[key]);
      const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
      const variance = vals.reduce((a, b) => a + (b - mean) ** 2, 0) / vals.length;
      this.means[key] = mean;
      this.stds[key] = Math.max(Math.sqrt(variance), 0.15);
    }

    const subSize = Math.min(this.sampleSize, data.length);
    const maxDepth = Math.ceil(Math.log2(subSize));
    this.trees = [];
    for (let t = 0; t < this.nTrees; t++) {
      const sample: Record<FeatureKey, number>[] = [];
      for (let i = 0; i < subSize; i++) {
        sample.push(data[Math.floor(rand() * data.length)]);
      }
      this.trees.push(this.buildTree(sample, 0, maxDepth, rand));
    }
    this.trainedAt = new Date().toISOString();
    return this.getMetadata();
  }

  public getMetadata() {
    return {
      engine: 'server-ts-isolation-forest' as const,
      model: 'IsolationForest',
      n_estimators: this.nTrees,
      sample_size: this.sampleSize,
      training_count: this.trainingCount,
      threshold: this.threshold,
      trained_at: this.trainedAt,
      features: FEATURE_KEYS,
    };
  }

  public analyze(records: TelemetryRecord[]): TelemetryAnalysisResult[] {
    const now = new Date().toISOString();
    const cNorm = Math.max(harmonicC(Math.min(this.sampleSize, this.trainingCount)), 1);

    return records.map((rec) => {
      const features: Record<FeatureKey, number> = {
        packet_rate_hz: Math.max(0, Number(rec.packet_rate_hz) || 0),
        bytes_per_sec: Math.max(0, Number(rec.bytes_per_sec) || 0),
        failed_auth_count: Math.max(0, Number(rec.failed_auth_count) || 0),
        cross_zone_attempts: Math.max(0, Number(rec.cross_zone_attempts) || 0),
        latency_ms: Math.max(0, Number(rec.latency_ms) || 0),
        port_entropy: Math.max(0, Number(rec.port_entropy) || 0),
      };

      const avgPath =
        this.trees.reduce((sum, tree) => sum + this.pathLength(features, tree, 0), 0) /
        Math.max(1, this.trees.length);
      const rawScore = Math.pow(2, -avgPath / cNorm);
      const normalized = Math.max(0, Math.min(100, Math.round(((rawScore - 0.34) / 0.42) * 100)));

      const reasons: string[] = [];
      let maxZ = 0;
      for (const key of FEATURE_KEYS) {
        const z = Math.abs(features[key] - this.means[key]) / this.stds[key];
        if (z > maxZ) maxZ = z;
        if (z >= 2.5) {
          reasons.push(`${key}=${features[key].toFixed(1)} deviates ${z.toFixed(1)}σ from baseline (${this.means[key].toFixed(1)})`);
        }
      }

      const crossZone = features.cross_zone_attempts >= 2;
      const authSpike = features.failed_auth_count >= 5;
      const isAnomaly = rawScore >= this.threshold || maxZ >= 3.4 || crossZone || authSpike;

      let classification: TelemetryAnalysisResult['classification'] = 'Normal';
      let severity: TelemetryAnalysisResult['severity'] = 'Low';
      if (isAnomaly) {
        if (crossZone) {
          classification = 'Suspicious Cross-Zone';
          severity = normalized >= 72 || features.cross_zone_attempts >= 4 ? 'Critical' : 'High';
        } else if (normalized >= 76 || authSpike) {
          classification = 'Critical Anomaly';
          severity = normalized >= 86 || authSpike ? 'Critical' : 'High';
        } else {
          classification = 'Suspected Anomaly';
          severity = 'Medium';
        }
      }

      return {
        device_id: rec.device_id,
        zone: rec.zone,
        anomaly_score: normalized,
        raw_score: Number(rawScore.toFixed(4)),
        is_anomaly: isAnomaly,
        classification,
        severity,
        reasons: reasons.length > 0 ? reasons : ['Telemetry sits within learned Isolation Forest baseline bounds.'],
        features,
        timestamp: now,
        engine: 'server-ts-isolation-forest',
      };
    });
  }
}

export const defaultEdgeEngine = new IsolationForestEngine(48, 64);
