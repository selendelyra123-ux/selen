"""
PS-06: Secure Edge AI Framework for OT/IT Convergence
Lightweight Isolation Forest anomaly detection module using Scikit-learn & Pandas.
Runs locally on an edge gateway or industrial host.
"""

from datetime import datetime, timezone
from typing import Dict, List, Tuple
import numpy as np
import pandas as pd
from sklearn.ensemble import IsolationForest
from sklearn.preprocessing import StandardScaler

FEATURE_COLUMNS = [
    "packet_rate_hz",
    "bytes_per_sec",
    "failed_auth_count",
    "cross_zone_attempts",
    "latency_ms",
    "port_entropy",
]


def generate_baseline_telemetry(samples: int = 180, seed: int = 42) -> pd.DataFrame:
    """Generates representative normal OT/IT baseline telemetry for demonstration training."""
    rng = np.random.default_rng(seed)
    return pd.DataFrame(
        {
            "packet_rate_hz": rng.normal(42, 9, samples).clip(10, 95),
            "bytes_per_sec": rng.normal(18500, 4200, samples).clip(4000, 38000),
            "failed_auth_count": rng.poisson(0.25, samples).clip(0, 2),
            "cross_zone_attempts": rng.poisson(0.15, samples).clip(0, 1),
            "latency_ms": rng.normal(16, 4, samples).clip(4, 40),
            "port_entropy": rng.normal(1.25, 0.25, samples).clip(0.5, 2.2),
        }
    )


class EdgeAnomalyDetector:
    def __init__(self, contamination: float = 0.08, n_estimators: int = 100, random_state: int = 42):
        self.contamination = contamination
        self.n_estimators = n_estimators
        self.random_state = random_state
        self.scaler = StandardScaler()
        self.model = IsolationForest(
            n_estimators=n_estimators,
            contamination=contamination,
            random_state=random_state,
        )
        self.feature_means: Dict[str, float] = {}
        self.feature_stds: Dict[str, float] = {}
        self.trained_at: str = ""
        self.sample_count: int = 0
        self.train(generate_baseline_telemetry())

    def train(self, df: pd.DataFrame) -> Dict[str, object]:
        data = df[FEATURE_COLUMNS].astype(float)
        scaled = self.scaler.fit_transform(data)
        self.model.fit(scaled)
        self.feature_means = {col: float(data[col].mean()) for col in FEATURE_COLUMNS}
        self.feature_stds = {col: float(max(data[col].std(), 1e-6)) for col in FEATURE_COLUMNS}
        self.sample_count = int(len(data))
        self.trained_at = datetime.now(timezone.utc).isoformat()
        return {
            "sample_count": self.sample_count,
            "n_estimators": self.n_estimators,
            "contamination": self.contamination,
            "trained_at": self.trained_at,
        }

    def _explain_deviations(self, row: Dict[str, float]) -> Tuple[List[str], float]:
        reasons: List[str] = []
        max_z = 0.0
        for col in FEATURE_COLUMNS:
            val = float(row[col])
            mean = self.feature_means[col]
            std = self.feature_stds[col]
            z = abs(val - mean) / std
            if z > max_z:
                max_z = z
            if z >= 2.6:
                reasons.append(f"{col}={val:.2f} deviates {z:.1f}x std from baseline ({mean:.1f})")
        return reasons, max_z

    def analyze(self, records: List[Dict[str, object]]) -> List[Dict[str, object]]:
        if not records:
            return []
        df = pd.DataFrame([{col: float(r.get(col, 0.0)) for col in FEATURE_COLUMNS} for r in records])
        scaled = self.scaler.transform(df)
        raw_preds = self.model.predict(scaled)          # -1 = anomaly, 1 = normal
        raw_scores = -self.model.score_samples(scaled)  # higher = more anomalous

        results: List[Dict[str, object]] = []
        now_iso = datetime.now(timezone.utc).isoformat()
        for idx, rec in enumerate(records):
            row = df.iloc[idx].to_dict()
            reasons, max_z = self._explain_deviations(row)
            cross_zone = float(row["cross_zone_attempts"]) >= 2
            raw_score = float(raw_scores[idx])
            normalized_score = int(np.clip((raw_score - 0.32) / 0.45 * 100, 0, 100))
            is_anomaly = bool(raw_preds[idx] == -1 or max_z >= 3.2 or cross_zone)

            if is_anomaly and (normalized_score >= 78 or cross_zone or float(row["failed_auth_count"]) >= 6):
                classification = "Suspicious Cross-Zone" if cross_zone else "Critical Anomaly"
                severity = "Critical" if (cross_zone and normalized_score >= 70) or normalized_score >= 88 else "High"
            elif is_anomaly:
                classification = "Suspected Anomaly"
                severity = "Medium"
            else:
                classification = "Normal"
                severity = "Low"

            results.append(
                {
                    "device_id": str(rec.get("device_id", f"dev-{idx}")),
                    "zone": str(rec.get("zone", "IT")),
                    "anomaly_score": normalized_score,
                    "is_anomaly": is_anomaly,
                    "classification": classification,
                    "severity": severity,
                    "reasons": reasons or ["Within learned Isolation Forest baseline bounds."],
                    "features": row,
                    "timestamp": now_iso,
                    "engine": "python-sklearn-isolation-forest",
                }
            )
        return results
