# PS-06 Secure Edge AI Engine (Python + FastAPI + Scikit-learn)

This logically separated microservice runs a lightweight **Isolation Forest** anomaly detection model locally on an edge gateway or industrial workstation.

## Quick Start (Docker)

```bash
cd edge-ai
export EDGE_AI_API_KEY="replace-with-random-secret"
docker compose up --build
```

Then configure the web application's backend environment variables (in **Settings > Secrets**):

- `EDGE_AI_URL=http://localhost:8001`
- `EDGE_AI_API_KEY=replace-with-random-secret`

When `EDGE_AI_URL` is configured, Cadence forwards OT/IT telemetry analyses directly to this Python FastAPI + Scikit-learn container. When omitted, Cadence runs its built-in server-side TypeScript Isolation Forest engine automatically so all features remain functional in preview.
