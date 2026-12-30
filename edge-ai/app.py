"""
FastAPI REST service exposing the local OT/IT Edge AI Isolation Forest engine.
"""

import hmac
import os
from typing import List, Optional
import pandas as pd
from fastapi import Depends, FastAPI, Header, HTTPException
from pydantic import BaseModel, Field

from detector import EdgeAnomalyDetector

app = FastAPI(
    title="PS-06 Secure Edge AI Engine",
    version="1.0.0",
    description="Lightweight Isolation Forest anomaly detection for OT/IT convergence.",
)

detector = EdgeAnomalyDetector()
REQUIRED_KEY = os.getenv("EDGE_AI_API_KEY", "").strip()


def verify_edge_key(authorization: Optional[str] = Header(default=None)) -> None:
    if not REQUIRED_KEY:
        return
    expected = f"Bearer {REQUIRED_KEY}"
    if not authorization or not hmac.compare_digest(authorization, expected):
        raise HTTPException(status_code=401, detail="Invalid or missing Edge AI authorization token.")


class TelemetrySample(BaseModel):
    device_id: str = Field(min_length=1, max_length=64)
    zone: str = Field(default="IT", pattern="^(IT|OT|DMZ)$")
    packet_rate_hz: float = Field(ge=0, le=100000)
    bytes_per_sec: float = Field(ge=0, le=1_000_000_000)
    failed_auth_count: float = Field(ge=0, le=10000)
    cross_zone_attempts: float = Field(ge=0, le=10000)
    latency_ms: float = Field(ge=0, le=60000)
    port_entropy: float = Field(ge=0, le=16)


class AnalyzeRequest(BaseModel):
    records: List[TelemetrySample] = Field(min_length=1, max_length=256)


class TrainRequest(BaseModel):
    records: List[TelemetrySample] = Field(min_length=20, max_length=5000)


@app.get("/health")
def health() -> dict:
    return {
        "ok": True,
        "engine": "python-sklearn-isolation-forest",
        "sample_count": detector.sample_count,
        "n_estimators": detector.n_estimators,
        "contamination": detector.contamination,
        "trained_at": detector.trained_at,
    }


@app.post("/telemetry/analyze", dependencies=[Depends(verify_edge_key)])
def analyze_telemetry(body: AnalyzeRequest) -> dict:
    payload = [r.model_dump() for r in body.records]
    results = detector.analyze(payload)
    return {
        "engine": "python-sklearn-isolation-forest",
        "model": "IsolationForest",
        "results": results,
    }


@app.post("/telemetry/train", dependencies=[Depends(verify_edge_key)])
def train_model(body: TrainRequest) -> dict:
    df = pd.DataFrame([r.model_dump() for r in body.records])
    meta = detector.train(df)
    return {"ok": True, "metadata": meta}
