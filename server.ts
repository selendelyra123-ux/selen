import dotenv from 'dotenv';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import {
  defaultEdgeEngine,
  generateBaselineTelemetry,
  TelemetryRecord,
} from './server/edgeDetector.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const app = express();

app.use(express.json({ limit: '1mb' }));

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

const MODEL_CANDIDATES = ['gemini-3.5-flash-lite', 'gemini-helium'] as const;

async function runInteractionWithFallback(
  ai: GoogleGenAI,
  params: {
    store?: boolean;
    system_instruction?: string;
    input: string;
    tools?: Array<Record<string, unknown>>;
    generation_config?: Record<string, unknown>;
    response_format?: Record<string, unknown>;
  },
): Promise<{ output_text?: string; steps?: Array<Record<string, unknown>> }> {
  let lastErr: unknown = null;
  for (const model of MODEL_CANDIDATES) {
    try {
      return (await ai.interactions.create({
        ...params,
        model,
      } as Parameters<GoogleGenAI['interactions']['create']>[0])) as {
        output_text?: string;
        steps?: Array<Record<string, unknown>>;
      };
    } catch (err) {
      lastErr = err;
      const msg = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
      // Retry on transient demand/quota/timeout issues with the backup model
      if (
        msg.includes('503') ||
        msg.includes('high demand') ||
        msg.includes('unavailable') ||
        msg.includes('429') ||
        msg.includes('timeout') ||
        msg.includes('not found') ||
        msg.includes('404')
      ) {
        continue;
      }
      throw err;
    }
  }
  throw lastErr;
}

function getUpstreamErrorMessage(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  const lower = raw.toLowerCase();
  if (lower.includes('api_key_invalid') || lower.includes('permission_denied') || lower.includes('403')) {
    return {
      status: 403,
      message: 'Please verify your Gemini API key in the Settings > Secrets panel.',
    };
  }
  if (lower.includes('resource_exhausted') || lower.includes('429')) {
    return {
      status: 429,
      message: 'API quota reached. Wait briefly or check your key billing settings in Settings > Secrets.',
    };
  }
  return {
    status: 502,
    message: `Unable to complete AI analysis: ${raw.slice(0, 220)}`,
  };
}

function getSafeEdgeGatewayUrl(): string | null {
  const raw = (process.env.EDGE_AI_URL || '').trim();
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    return parsed.origin + parsed.pathname.replace(/\/+$/, '');
  } catch {
    return null;
  }
}

function sanitizeTelemetryRecord(raw: unknown, idx: number): TelemetryRecord | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const deviceId = typeof r.device_id === 'string' ? r.device_id.trim().slice(0, 64) : `dev-${idx}`;
  if (!deviceId) return null;
  const zoneRaw = typeof r.zone === 'string' ? r.zone.toUpperCase() : 'IT';
  const zone: TelemetryRecord['zone'] = zoneRaw === 'OT' || zoneRaw === 'DMZ' ? zoneRaw : 'IT';
  const num = (v: unknown, min: number, max: number) => {
    const n = Number(v);
    if (!Number.isFinite(n)) return min;
    return Math.max(min, Math.min(max, n));
  };
  return {
    device_id: deviceId,
    zone,
    packet_rate_hz: num(r.packet_rate_hz, 0, 100000),
    bytes_per_sec: num(r.bytes_per_sec, 0, 1_000_000_000),
    failed_auth_count: num(r.failed_auth_count, 0, 10000),
    cross_zone_attempts: num(r.cross_zone_attempts, 0, 10000),
    latency_ms: num(r.latency_ms, 0, 60000),
    port_entropy: num(r.port_entropy, 0, 16),
  };
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

/* ---------------- PS-06 Edge AI Isolation Forest Endpoints ---------------- */

app.get('/api/edge/status', async (_req, res) => {
  const gatewayUrl = getSafeEdgeGatewayUrl();
  if (gatewayUrl) {
    try {
      const resp = await fetch(`${gatewayUrl}/health`, { signal: AbortSignal.timeout(2500) });
      if (resp.ok) {
        const meta = await resp.json();
        res.json({
          connectedGateway: true,
          mode: 'python-fastapi',
          ...meta,
        });
        return;
      }
    } catch {
      // Fall back cleanly to built-in local TS Isolation Forest metadata with explicit notice
    }
  }
  res.json({
    connectedGateway: false,
    mode: 'builtin-ts',
    gatewayConfigured: Boolean(gatewayUrl),
    ...defaultEdgeEngine.getMetadata(),
  });
});

app.post('/api/edge/analyze', async (req, res) => {
  const body = req.body ?? {};
  const rawRecords = Array.isArray(body.records) ? body.records : [];
  if (rawRecords.length === 0 || rawRecords.length > 256) {
    res.status(400).json({ error: 'Provide between 1 and 256 telemetry records to analyze.' });
    return;
  }

  const records: TelemetryRecord[] = [];
  for (let i = 0; i < rawRecords.length; i++) {
    const clean = sanitizeTelemetryRecord(rawRecords[i], i);
    if (clean) records.push(clean);
  }
  if (records.length === 0) {
    res.status(400).json({ error: 'No valid telemetry records supplied.' });
    return;
  }

  const gatewayUrl = getSafeEdgeGatewayUrl();
  if (gatewayUrl) {
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      const apiKey = (process.env.EDGE_AI_API_KEY || '').trim();
      if (apiKey) headers.Authorization = `Bearer ${apiKey}`;

      const resp = await fetch(`${gatewayUrl}/telemetry/analyze`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ records }),
        signal: AbortSignal.timeout(4500),
      });
      if (resp.ok) {
        const data = await resp.json();
        res.json(data);
        return;
      }
    } catch {
      // Fall back honestly to built-in server-side Isolation Forest engine
    }
  }

  const results = defaultEdgeEngine.analyze(records);
  res.json({
    engine: 'server-ts-isolation-forest',
    model: 'IsolationForest',
    metadata: defaultEdgeEngine.getMetadata(),
    results,
  });
});

app.post('/api/edge/retrain', (req, res) => {
  const body = req.body ?? {};
  const rawRecords = Array.isArray(body.records) ? body.records : [];
  if (rawRecords.length > 0 && rawRecords.length < 20) {
    res.status(400).json({ error: 'Provide at least 20 baseline records to retrain the Isolation Forest model.' });
    return;
  }
  if (rawRecords.length > 2000) {
    res.status(400).json({ error: 'Maximum 2,000 baseline records per retrain call.' });
    return;
  }

  const rows =
    rawRecords.length >= 20
      ? rawRecords
          .map((r: unknown, idx: number) => sanitizeTelemetryRecord(r, idx))
          .filter((r: TelemetryRecord | null): r is TelemetryRecord => r !== null)
          .map((r: TelemetryRecord) => ({
            packet_rate_hz: r.packet_rate_hz,
            bytes_per_sec: r.bytes_per_sec,
            failed_auth_count: r.failed_auth_count,
            cross_zone_attempts: r.cross_zone_attempts,
            latency_ms: r.latency_ms,
            port_entropy: r.port_entropy,
          }))
      : generateBaselineTelemetry(160, Date.now() % 10000);

  const metadata = defaultEdgeEngine.train(rows);
  res.json({ ok: true, metadata });
});

/* ---------------- Existing Industry Security Scan ---------------- */

app.post('/api/security/scan', async (req, res) => {
  try {
    const body = req.body ?? {};
    const payload = typeof body.payload === 'string' ? body.payload.trim() : '';
    const dataType = typeof body.dataType === 'string' ? body.dataType.slice(0, 60) : 'General Dataset';
    const context = typeof body.context === 'string' ? body.context.slice(0, 300) : '';

    if (!payload) {
      res.status(400).json({ error: 'Please provide data, logs, JSON, CSV, or text to scan.' });
      return;
    }
    if (payload.length > 20000) {
      res.status(400).json({ error: 'Payload exceeds the 20,000-character scan limit.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets to run live threat scans.',
      });
      return;
    }

    const interaction = await runInteractionWithFallback(ai, {
      store: false,
      system_instruction:
        'You are the Industry Security AI Shield inside Cadence, led by Sentinel (Data Integrity & Fake-Data Auditor), Aegis (Malicious Payload & Threat Hunter), Cipher (Zero-Trust & Access Guardian), and Veritas (Compliance & Audit Officer). ' +
        'Analyze the user-provided payload thoroughly and objectively for: ' +
        '(1) Fake or fabricated data (synthetic rows, impossible dates or math, inconsistent totals, spoofed domains, duplicate IDs, manipulated metrics). ' +
        '(2) Malicious data and threats (SQL injection, XSS scripts, command injection, phishing/credential harvesting, prompt injection, exposed API keys/secrets/tokens, suspicious URLs or malware markers). ' +
        '(3) Data anomalies or compliance/PII exposure. ' +
        'Assign integer scores 0-100: fakeDataScore (higher = more likely fake/manipulated), maliciousScore (higher = more malicious/dangerous), integrityScore (higher = cleaner/trustworthy). ' +
        'Be precise and evidence-backed: quote exact short snippets from the payload in "evidence". If the payload is genuinely clean, mark verdict "Clean", low risk scores, high integrityScore, and findings empty or informational.',
      input:
        `Data Type: ${dataType}\n` +
        (context ? `Company Context: ${context}\n` : '') +
        `--- PAYLOAD START ---\n${payload}\n--- PAYLOAD END ---`,
      generation_config: {
        thinking_level: 'low',
      },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            verdict: {
              type: 'string',
              enum: ['Clean', 'Suspicious', 'Critical Threat'],
            },
            summary: { type: 'string' },
            fakeDataScore: { type: 'integer' },
            maliciousScore: { type: 'integer' },
            integrityScore: { type: 'integer' },
            recommendedAction: { type: 'string' },
            findings: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  agent: {
                    type: 'string',
                    enum: ['Sentinel', 'Aegis', 'Cipher', 'Veritas'],
                  },
                  category: {
                    type: 'string',
                    enum: ['Fake Data', 'Malicious Payload', 'Data Anomaly', 'Leak / Exposure'],
                  },
                  severity: {
                    type: 'string',
                    enum: ['Low', 'Medium', 'High', 'Critical'],
                  },
                  title: { type: 'string' },
                  evidence: { type: 'string' },
                  explanation: { type: 'string' },
                  remediation: { type: 'string' },
                },
                required: ['agent', 'category', 'severity', 'title', 'evidence', 'explanation', 'remediation'],
              },
            },
          },
          required: ['verdict', 'summary', 'fakeDataScore', 'maliciousScore', 'integrityScore', 'recommendedAction', 'findings'],
        },
      },
    });

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      res.status(502).json({ error: 'The security engine returned an empty response. Please try again.' });
      return;
    }

    const parsed = JSON.parse(rawText);
    const clamp = (n: unknown, fallback: number) => {
      const num = typeof n === 'number' && Number.isFinite(n) ? Math.round(n) : fallback;
      return Math.max(0, Math.min(100, num));
    };

    res.json({
      verdict: parsed.verdict,
      summary: String(parsed.summary || ''),
      fakeDataScore: clamp(parsed.fakeDataScore, 0),
      maliciousScore: clamp(parsed.maliciousScore, 0),
      integrityScore: clamp(parsed.integrityScore, 100),
      recommendedAction: String(parsed.recommendedAction || ''),
      findings: Array.isArray(parsed.findings)
        ? parsed.findings.map((f: Record<string, unknown>, idx: number) => ({
            id: `finding-${Date.now()}-${idx}`,
            agent: String(f.agent || 'Sentinel'),
            category: String(f.category || 'Data Anomaly'),
            severity: String(f.severity || 'Medium'),
            title: String(f.title || 'Flagged record'),
            evidence: String(f.evidence || ''),
            explanation: String(f.explanation || ''),
            remediation: String(f.remediation || ''),
          }))
        : [],
      scannedAt: new Date().toISOString(),
    });
  } catch (err) {
    const mapped = getUpstreamErrorMessage(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

/* ---------------- Existing Briefing Call Room ---------------- */

app.post('/api/briefing', async (req, res) => {
  try {
    const body = req.body ?? {};
    const message = typeof body.message === 'string' ? body.message.trim() : '';
    const mode = typeof body.mode === 'string' ? body.mode.slice(0, 40) : 'Startup';
    const companyName = typeof body.companyName === 'string' ? body.companyName.slice(0, 80) : 'Cadence Venture';
    const activeTasks = Array.isArray(body.activeTasks) ? body.activeTasks.slice(0, 10) : [];
    const recentAlerts = Array.isArray(body.recentAlerts) ? body.recentAlerts.slice(0, 8) : [];

    if (!message) {
      res.status(400).json({ error: 'Please enter a question or directive for your executive board.' });
      return;
    }
    if (message.length > 2000) {
      res.status(400).json({ error: 'Message exceeds the 2,000-character limit.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets to start a live executive briefing.',
      });
      return;
    }

    const interaction = await runInteractionWithFallback(ai, {
      store: false,
      system_instruction:
        'You are running a fast, live Executive Briefing Call inside Cadence. ' +
        'Speak naturally in 1-2 short, crisp sentences per voice: Elena Vance (AI CEO — brand strategy, profit, growth), Tomas Lind (AI COO — execution, website launch, operations), and Sentinel (Security Lead — only mention security briefly when relevant to customer data, payments, or threats). ' +
        'If the founder says they want to build a brand or make a website WITHOUT sharing details yet, have Elena and Tomas ask directly for the brand name, product/service, location, target customers, and goal. ' +
        'If they DO share brand details, give a concrete step-by-step pathway to grow popularity, increase profit, and launch the website. No filler or robotic disclaimers.',
      input:
        `Company: ${companyName}\n` +
        `Operating Mode: ${mode}\n` +
        `Active Tasks: ${JSON.stringify(activeTasks)}\n` +
        `Recent Alerts: ${JSON.stringify(recentAlerts)}\n` +
        `Founder Message: ${message}`,
      generation_config: {
        thinking_level: 'low',
      },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            replies: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  speaker: {
                    type: 'string',
                    enum: ['Elena Vance', 'Tomas Lind', 'Sentinel'],
                  },
                  role: {
                    type: 'string',
                    enum: ['AI CEO', 'AI COO', 'Security Lead'],
                  },
                  text: { type: 'string' },
                },
                required: ['speaker', 'role', 'text'],
              },
            },
            actionItem: { type: 'string' },
          },
          required: ['replies', 'actionItem'],
        },
      },
    });

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      res.status(502).json({ error: 'Empty briefing response from the AI board.' });
      return;
    }
    const parsed = JSON.parse(rawText);
    res.json({
      replies: Array.isArray(parsed.replies) ? parsed.replies : [],
      actionItem: String(parsed.actionItem || ''),
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    const mapped = getUpstreamErrorMessage(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

/* ---------------- Central AI Agent Centre Chat ---------------- */

app.post('/api/agent/chat', async (req, res) => {
  try {
    const body = req.body ?? {};
    const message = typeof body.message === 'string' ? body.message.trim() : '';
    const agentName = typeof body.agentName === 'string' ? body.agentName.slice(0, 60) : 'Elena Vance';
    const agentTitle = typeof body.agentTitle === 'string' ? body.agentTitle.slice(0, 80) : 'CEO Agent';
    const agentGroup = body.agentGroup === 'cybersecurity' ? 'cybersecurity' : 'business';
    const agentSpecialty = typeof body.agentSpecialty === 'string' ? body.agentSpecialty.slice(0, 260) : '';
    const companyName = typeof body.companyName === 'string' ? body.companyName.slice(0, 80) : 'Cadence Venture';
    const userRole = typeof body.userRole === 'string' ? body.userRole.slice(0, 40) : 'Owner / Admin';
    const context = typeof body.context === 'string' ? body.context.slice(0, 1200) : '';
    const rawHistory = Array.isArray(body.history) ? body.history.slice(-10) : [];
    const historyLines = rawHistory
      .map((item: unknown) => {
        const entry = (item ?? {}) as Record<string, unknown>;
        const role = entry.sender === 'user' ? 'Founder' : String(entry.speakerName || agentName).slice(0, 40);
        const text = String(entry.text || '').trim().slice(0, 500);
        return text ? `${role}: ${text}` : '';
      })
      .filter(Boolean)
      .join('\n');

    if (!message) {
      res.status(400).json({ error: 'Please enter a message for the selected agent.' });
      return;
    }
    if (message.length > 2500) {
      res.status(400).json({ error: 'Message exceeds the 2,500-character limit.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets to chat with agents.',
      });
      return;
    }

    const isCyber = agentGroup === 'cybersecurity';
    const systemInstruction = isCyber
      ? `You are ${agentName}, the ${agentTitle} inside Cadence (Secure Edge AI). ` +
        `Specialty: ${agentSpecialty}. ` +
        `Be clear, practical, and easy to act on. Distinguish clearly between simulated risks and confirmed telemetry anomalies. ` +
        `Never claim to execute destructive hardware/network commands automatically; remind operators that destructive actions need explicit approval. ` +
        `Keep replies fast and crisp (2-4 sentences) with 2-4 concrete actionItems. Set stage="answer" and readyToBuildWebsite=false.`
      : `You are ${agentName}, the ${agentTitle} inside the founder's startup team. Specialty: ${agentSpecialty}. ` +
        `CRITICAL RULES:\n` +
        `1. Talk like a sharp, friendly, fast startup partner in plain simple English. NEVER mention "telemetry anomalies", "recordings", "destructive changes", or "admin approval" unless the user specifically asks about cybersecurity.\n` +
        `2. Follow this exact smart flow using the conversation history + latest message:\n` +
        `   - If the founder wants to BUILD A BRAND, GROW A BUSINESS, or MAKE A WEBSITE and has NOT yet provided key details (at least brand name + what product/service they sell/offer + location OR target customers):\n` +
        `     Set stage="ask_details", readyToBuildWebsite=false, and reply warmly asking 3-5 short, direct questions to collect: (a) Brand name, (b) What product/service you offer, (c) Where it is located (city/country or online), (d) Target customers, (e) Main requirement (website style, popularity, or profit goal). Put those exact questions in actionItems too so they are super easy to answer.\n` +
        `   - If the founder HAS already shared their brand details (in this message or in the conversation history):\n` +
        `     Give a concrete, exciting, easy-to-follow step-by-step pathway covering: how to build the brand, how to make it popular, and how to increase profit.\n` +
        `     Set readyToBuildWebsite=true, include a complete websiteBrief (brandName, tagline, summary, heroTitle, heroSubtitle, 4-5 sections, callToAction), and set stage="build_website" if they asked to make/build/create a website, otherwise stage="build_plan".\n` +
        `   - For any general business question (not brand/website discovery), give a sharp, direct answer in 2-4 sentences with 3 actionItems and stage="answer".`;

    const interaction = await runInteractionWithFallback(ai, {
      store: false,
      system_instruction: systemInstruction,
      input:
        `Company Workspace: ${companyName} | Role: ${userRole}\n` +
        (context ? `Business Context: ${context}\n` : '') +
        (historyLines ? `Recent Conversation:\n${historyLines}\n` : '') +
        `Latest Founder Message: ${message}`,
      generation_config: {
        thinking_level: 'low',
      },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            reply: { type: 'string' },
            actionItems: {
              type: 'array',
              items: { type: 'string' },
            },
            stage: {
              type: 'string',
              enum: ['ask_details', 'build_plan', 'build_website', 'answer'],
            },
            readyToBuildWebsite: { type: 'boolean' },
            websiteBrief: {
              type: 'object',
              properties: {
                brandName: { type: 'string' },
                tagline: { type: 'string' },
                summary: { type: 'string' },
                heroTitle: { type: 'string' },
                heroSubtitle: { type: 'string' },
                sections: { type: 'array', items: { type: 'string' } },
                callToAction: { type: 'string' },
              },
              required: ['brandName', 'tagline', 'summary', 'heroTitle', 'heroSubtitle', 'sections', 'callToAction'],
            },
          },
          required: ['reply', 'actionItems', 'stage', 'readyToBuildWebsite'],
        },
      },
    });

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      res.status(502).json({ error: 'The agent returned an empty response.' });
      return;
    }
    const parsed = JSON.parse(rawText);
    res.json({
      reply: String(parsed.reply || ''),
      actionItems: Array.isArray(parsed.actionItems) ? parsed.actionItems.slice(0, 5).map(String) : [],
      stage: String(parsed.stage || 'answer'),
      readyToBuildWebsite: Boolean(parsed.readyToBuildWebsite),
      websiteBrief:
        parsed.readyToBuildWebsite && parsed.websiteBrief
          ? {
              brandName: String(parsed.websiteBrief.brandName || companyName),
              tagline: String(parsed.websiteBrief.tagline || ''),
              summary: String(parsed.websiteBrief.summary || ''),
              heroTitle: String(parsed.websiteBrief.heroTitle || ''),
              heroSubtitle: String(parsed.websiteBrief.heroSubtitle || ''),
              sections: Array.isArray(parsed.websiteBrief.sections)
                ? parsed.websiteBrief.sections.slice(0, 6).map(String)
                : ['Hero', 'Offerings', 'About', 'Reviews', 'Contact'],
              callToAction: String(parsed.websiteBrief.callToAction || 'Get Started'),
            }
          : null,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    const mapped = getUpstreamErrorMessage(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

/* ---------------- Business Recovery & Incident Continuity Plan ---------------- */

app.post('/api/recovery/plan', async (req, res) => {
  try {
    const body = req.body ?? {};
    const scenario = typeof body.scenario === 'string' ? body.scenario.trim() : '';
    const companyName = typeof body.companyName === 'string' ? body.companyName.slice(0, 80) : 'Cadence Venture';
    const relatedAlert = typeof body.relatedAlert === 'string' ? body.relatedAlert.slice(0, 500) : '';

    if (!scenario) {
      res.status(400).json({ error: 'Describe the business setback or cybersecurity incident to plan recovery.' });
      return;
    }
    if (scenario.length > 2000) {
      res.status(400).json({ error: 'Scenario exceeds the 2,000-character limit.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets to generate AI recovery plans.',
      });
      return;
    }

    const interaction = await runInteractionWithFallback(ai, {
      store: false,
      system_instruction:
        'You coordinate the Business Recovery Agent (Phoenix), Incident Response Agent (Aegis), Cybersecurity Advisor (Veritas), and AI CEO (Elena Vance). ' +
        'Produce a clear, structured business continuity and recovery plan linking operational stabilization, cybersecurity containment, and strategic recovery.',
      input:
        `Company: ${companyName}\n` +
        `Scenario: ${scenario}\n` +
        (relatedAlert ? `Related Alert / Telemetry: ${relatedAlert}` : ''),
      generation_config: {
        thinking_level: 'low',
      },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            diagnosis: { type: 'string' },
            immediateActions: { type: 'array', items: { type: 'string' } },
            continuitySteps: { type: 'array', items: { type: 'string' } },
            ceoGuidance: { type: 'string' },
          },
          required: ['diagnosis', 'immediateActions', 'continuitySteps', 'ceoGuidance'],
        },
      },
    });

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      res.status(502).json({ error: 'Recovery planner returned an empty response.' });
      return;
    }
    const parsed = JSON.parse(rawText);
    res.json({
      diagnosis: String(parsed.diagnosis || ''),
      immediateActions: Array.isArray(parsed.immediateActions) ? parsed.immediateActions.slice(0, 6).map(String) : [],
      continuitySteps: Array.isArray(parsed.continuitySteps) ? parsed.continuitySteps.slice(0, 6).map(String) : [],
      ceoGuidance: String(parsed.ceoGuidance || ''),
      generatedAt: new Date().toISOString(),
    });
  } catch (err) {
    const mapped = getUpstreamErrorMessage(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

/* ---------------- Guided Startup Brand Builder (Interview + Plan) ---------------- */

app.post('/api/startup/brand-builder', async (req, res) => {
  try {
    const body = req.body ?? {};
    const phase = body.phase === 'build' ? 'build' : 'questions';
    const idea = typeof body.idea === 'string' ? body.idea.trim().slice(0, 1200) : '';
    const companyName = typeof body.companyName === 'string' ? body.companyName.trim().slice(0, 80) : '';
    const extraNotes = typeof body.extraNotes === 'string' ? body.extraNotes.trim().slice(0, 1000) : '';
    const requirements = Array.isArray(body.requirements)
      ? body.requirements.slice(0, 8).map((r: unknown) => String(r).slice(0, 80))
      : [];
    const answers = Array.isArray(body.answers)
      ? body.answers.slice(0, 8).map((a: unknown) => {
          const item = (a ?? {}) as Record<string, unknown>;
          return {
            question: String(item.question ?? '').slice(0, 240),
            answer: String(item.answer ?? '').slice(0, 400),
          };
        })
      : [];

    if (!idea) {
      res.status(400).json({ error: 'Tell your AI team what kind of brand or startup you want to build.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets to run the AI Brand Builder.',
      });
      return;
    }

    if (phase === 'questions') {
      const interaction = await runInteractionWithFallback(ai, {
        store: false,
        system_instruction:
          'You are the startup onboarding team inside Cadence (Elena Vance AI CEO, Vega Research, Kael Product, Lyra Marketing). ' +
          'A founder just told you what brand or startup they want to build. Ask exactly 4 short, practical, easy-to-answer questions tailored specifically to THAT industry so you have everything needed to build their website, grow revenue, and make the brand popular. ' +
          'For example, if it is a food brand, ask about the exact food/dishes being made, recipe or sourcing style, target customers & city, and ordering/delivery model. ' +
          'Assign each question to the most relevant agentId from: strategy, research, product, marketing, sales, webdev, finance, operations, support.',
        input:
          `Brand / Startup Idea: ${idea}\n` +
          (companyName ? `Working Name: ${companyName}\n` : ''),
        generation_config: {
          thinking_level: 'low',
        },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              category: { type: 'string' },
              introMessage: { type: 'string' },
              questions: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    id: { type: 'string' },
                    agentId: {
                      type: 'string',
                      enum: ['strategy', 'research', 'product', 'marketing', 'sales', 'webdev', 'finance', 'operations', 'support'],
                    },
                    agentName: { type: 'string' },
                    question: { type: 'string' },
                    placeholder: { type: 'string' },
                  },
                  required: ['id', 'agentId', 'agentName', 'question', 'placeholder'],
                },
              },
            },
            required: ['category', 'introMessage', 'questions'],
          },
        },
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({ error: 'The AI team returned an empty set of questions. Please try again.' });
        return;
      }
      const parsed = JSON.parse(rawText);
      res.json({
        category: String(parsed.category || 'Startup Venture'),
        introMessage: String(parsed.introMessage || ''),
        questions: Array.isArray(parsed.questions) ? parsed.questions.slice(0, 4) : [],
      });
      return;
    }

    // phase === 'build'
    const interaction = await runInteractionWithFallback(ai, {
      store: false,
      system_instruction:
        'You are the full AI Startup Team inside Cadence (Elena Vance CEO, Tomas Lind COO, Aurelia Strategy, Vega Research, Kael Product, Altair Web Dev, Lyra Marketing, Orion Sales, Solis Finance, Nexus Ops, Mira Support, Sentinel Security). ' +
        'Using the founder’s brand idea, answers, and chosen requirements, build a clear, exciting, immediately actionable launch plan in plain simple English (zero corporate fluff). ' +
        'Include: brandName, tagline, executiveSummary, 4 concrete growthSteps explaining how to make the brand popular and increase revenue, a practical websiteBlueprint (heroTitle, heroSubtitle, 4-5 sections, callToAction), 5-7 concrete assignedTasks distributed across relevant AI employees, 4 launch milestones (Validation, Build, Launch, Scale), and a 1-sentence securityNote explaining how customer/order/brand data will be protected.',
      input:
        `Brand Idea: ${idea}\n` +
        (companyName ? `Current Name: ${companyName}\n` : '') +
        `Owner Requirements: ${requirements.join(', ') || 'Increase revenue, build website, make brand popular'}\n` +
        `Discovery Answers: ${JSON.stringify(answers)}\n` +
        (extraNotes ? `Extra Notes: ${extraNotes}\n` : ''),
      generation_config: {
        thinking_level: 'low',
      },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            brandName: { type: 'string' },
            tagline: { type: 'string' },
            executiveSummary: { type: 'string' },
            growthSteps: { type: 'array', items: { type: 'string' } },
            websiteBlueprint: {
              type: 'object',
              properties: {
                heroTitle: { type: 'string' },
                heroSubtitle: { type: 'string' },
                sections: { type: 'array', items: { type: 'string' } },
                callToAction: { type: 'string' },
              },
              required: ['heroTitle', 'heroSubtitle', 'sections', 'callToAction'],
            },
            assignedTasks: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  agentId: {
                    type: 'string',
                    enum: ['strategy', 'research', 'product', 'marketing', 'sales', 'webdev', 'finance', 'operations', 'support'],
                  },
                  title: { type: 'string' },
                  priority: { type: 'string', enum: ['Critical', 'High', 'Standard'] },
                  why: { type: 'string' },
                },
                required: ['agentId', 'title', 'priority', 'why'],
              },
            },
            milestones: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  phase: { type: 'string', enum: ['Validation', 'Build', 'Launch', 'Scale'] },
                  title: { type: 'string' },
                },
                required: ['phase', 'title'],
              },
            },
            securityNote: { type: 'string' },
          },
          required: [
            'brandName',
            'tagline',
            'executiveSummary',
            'growthSteps',
            'websiteBlueprint',
            'assignedTasks',
            'milestones',
            'securityNote',
          ],
        },
      },
    });

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      res.status(502).json({ error: 'The AI team returned an empty brand plan. Please try again.' });
      return;
    }
    const parsed = JSON.parse(rawText);
    res.json({
      brandName: String(parsed.brandName || companyName || 'New Brand'),
      tagline: String(parsed.tagline || ''),
      executiveSummary: String(parsed.executiveSummary || ''),
      growthSteps: Array.isArray(parsed.growthSteps) ? parsed.growthSteps.slice(0, 5).map(String) : [],
      websiteBlueprint: parsed.websiteBlueprint ?? {
        heroTitle: '',
        heroSubtitle: '',
        sections: [],
        callToAction: '',
      },
      assignedTasks: Array.isArray(parsed.assignedTasks) ? parsed.assignedTasks.slice(0, 8) : [],
      milestones: Array.isArray(parsed.milestones) ? parsed.milestones.slice(0, 6) : [],
      securityNote: String(parsed.securityNote || ''),
      generatedAt: new Date().toISOString(),
    });
  } catch (err) {
    const mapped = getUpstreamErrorMessage(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

/* ---------------- Live Brand Website Generator ---------------- */

app.post('/api/startup/build-website', async (req, res) => {
  try {
    const body = req.body ?? {};
    const brandName = typeof body.brandName === 'string' ? body.brandName.trim().slice(0, 80) : '';
    const tagline = typeof body.tagline === 'string' ? body.tagline.trim().slice(0, 160) : '';
    const summary = typeof body.summary === 'string' ? body.summary.trim().slice(0, 800) : '';
    const heroTitle = typeof body.heroTitle === 'string' ? body.heroTitle.trim().slice(0, 140) : brandName;
    const heroSubtitle = typeof body.heroSubtitle === 'string' ? body.heroSubtitle.trim().slice(0, 260) : summary;
    const callToAction = typeof body.callToAction === 'string' ? body.callToAction.trim().slice(0, 60) : 'Get Started';
    const sections = Array.isArray(body.sections)
      ? body.sections.slice(0, 6).map((s: unknown) => String(s).slice(0, 80))
      : [];
    const answers = Array.isArray(body.answers)
      ? body.answers.slice(0, 6).map((a: unknown) => {
          const item = (a ?? {}) as Record<string, unknown>;
          return `${String(item.question ?? '').slice(0, 120)}: ${String(item.answer ?? '').slice(0, 200)}`;
        })
      : [];

    if (!brandName) {
      res.status(400).json({ error: 'Provide a brand name to build the website.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    const interaction = await runInteractionWithFallback(ai, {
      store: false,
      system_instruction:
        'You are Altair, the senior Web Developer AI inside Cadence. Build a stunning, complete, modern, responsive single-file HTML5 website tailored specifically to the user’s brand and product details. ' +
        'Rules: (1) Output ONLY pure HTML starting with <!DOCTYPE html> — NO markdown fences, NO commentary. ' +
        '(2) Include ALL CSS inside <style> and clean interactive JS inside <script> (mobile-friendly layout, smooth scroll nav, working order/booking/inquiry form with inline confirmation message, NO alert()). ' +
        '(3) Choose a refined, brand-appropriate color palette (warm gourmet palette for food, crisp luxury dark/gold for hospitality/hotels, fresh green for eco brands, sleek indigo/slate for tech). ' +
        '(4) DO NOT reference broken external images — use gorgeous CSS gradients, crisp inline SVG icons/geometric illustrations, and strong typographic hierarchy. ' +
        '(5) Include sticky navbar, hero section, product/service/menu cards, brand story/why choose us, customer testimonials, booking/order/contact form, and footer.',
      input:
        `Brand Name: ${brandName}\n` +
        `Tagline: ${tagline}\n` +
        `Summary: ${summary}\n` +
        `Hero Title: ${heroTitle}\n` +
        `Hero Subtitle: ${heroSubtitle}\n` +
        `Primary CTA: ${callToAction}\n` +
        `Sections to include: ${sections.join(', ') || 'Hero, Offerings, Why Us, Reviews, Contact'}\n` +
        (answers.length ? `Founder Answers:\n${answers.join('\n')}` : ''),
      generation_config: {
        thinking_level: 'low',
      },
    });

    let html = (interaction.output_text ?? '').trim();
    // Strip markdown code fences if model wrapped output
    html = html.replace(/^```(?:html)?\s*/i, '').replace(/\s*```$/i, '').trim();
    if (!html || (!html.toLowerCase().includes('<html') && !html.toLowerCase().includes('<body'))) {
      res.status(502).json({ error: 'The Web Dev agent returned an incomplete website. Please try again.' });
      return;
    }
    res.json({
      html,
      brandName,
      generatedAt: new Date().toISOString(),
    });
  } catch (err) {
    const mapped = getUpstreamErrorMessage(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

/* ---------------- Live Google Search Brand Research ---------------- */

let googleSearchCooldownUntil = 0;

app.post('/api/research/brand', async (req, res) => {
  try {
    const body = req.body ?? {};
    const query = typeof body.query === 'string' ? body.query.trim().slice(0, 300) : '';
    const goal = typeof body.goal === 'string' ? body.goal.trim().slice(0, 300) : '';

    if (!query) {
      res.status(400).json({ error: 'Enter a brand name or question to research.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    const systemInstruction =
      'You are the Brand Research & Security Desk inside Cadence (Vega Research + Elena Vance CEO + Sentinel Security). ' +
      'Provide clear, accurate, up-to-date-style guidance about the brand or business idea requested. ' +
      'Write a crisp, plain-English briefing with these exact 4 short sections using bullet points (no fluff):\n' +
      '### 1. What This Brand Is\n' +
      'What they do, founders/HQ/category, and who they serve.\n' +
      '### 2. What Is Going On & Market Position\n' +
      'Current positioning, strengths, customer sentiment, and key challenges.\n' +
      '### 3. Proper Direction (Profit, Popularity & Website)\n' +
      '3-4 practical steps to grow popularity, increase profit margins, or build a winning website for this brand.\n' +
      '### 4. Security & Brand Protection Direction\n' +
      '2-3 concrete security checks (fake websites/phishing lookalikes, payment/customer data protection, review/bot fraud defense).\n' +
      'Be honest if a brand is brand-new or private with limited public info, and focus on giving the founder a strong action plan.';

    const userInput =
      `Brand / Query to research: ${query}` +
      (goal ? `\nFounder Goal: ${goal}` : '');

    let interaction: { output_text?: string; steps?: Array<Record<string, unknown>> } | null = null;
    let liveSearchUsed = false;

    // Try live Google Search grounding first when not in cooldown, with a short timeout
    if (Date.now() > googleSearchCooldownUntil) {
      try {
        const searchCall = ai.interactions.create({
          model: 'gemini-3.5-flash-lite',
          store: false,
          system_instruction: systemInstruction,
          input: userInput,
          tools: [{ type: 'google_search' }],
          generation_config: { thinking_level: 'low' },
        } as Parameters<GoogleGenAI['interactions']['create']>[0]);
        searchCall.catch(() => undefined);

        const timeoutPromise = new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('google_search_timeout')), 5000),
        );
        interaction = (await Promise.race([searchCall, timeoutPromise])) as {
          output_text?: string;
          steps?: Array<Record<string, unknown>>;
        };
        liveSearchUsed = true;
      } catch (searchErr) {
        const msg = searchErr instanceof Error ? searchErr.message.toLowerCase() : String(searchErr).toLowerCase();
        if (msg.includes('429') || msg.includes('quota') || msg.includes('timeout')) {
          googleSearchCooldownUntil = Date.now() + 10 * 60 * 1000;
        }
      }
    }

    // Fast fallback to direct brand intelligence analysis without blocking on search quota
    if (!interaction) {
      interaction = await runInteractionWithFallback(ai, {
        store: false,
        system_instruction: systemInstruction,
        input: userInput,
        generation_config: {
          thinking_level: 'low',
        },
      });
    }

    const report = (interaction.output_text ?? '').trim();
    if (!report) {
      res.status(502).json({ error: 'Brand research returned an empty answer. Please try again.' });
      return;
    }

    // Extract deduplicated Google Search citation links when live grounding succeeded
    const sourceMap = new Map<string, { title: string; url: string }>();
    if (liveSearchUsed) {
      for (const step of interaction.steps ?? []) {
        if (step.type === 'model_output' && Array.isArray(step.content)) {
          for (const block of step.content as Array<Record<string, unknown>>) {
            if (block.type === 'text' && Array.isArray(block.annotations)) {
              for (const ann of block.annotations as Array<Record<string, unknown>>) {
                if (ann.type === 'url_citation' && typeof ann.url === 'string' && ann.url.startsWith('http')) {
                  if (!sourceMap.has(ann.url)) {
                    sourceMap.set(ann.url, {
                      url: ann.url,
                      title: typeof ann.title === 'string' && ann.title.trim() ? ann.title.trim() : ann.url,
                    });
                  }
                }
              }
            }
          }
        }
      }
    }

    res.json({
      query,
      report,
      sources: Array.from(sourceMap.values()).slice(0, 8),
      liveSearchUsed,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    const mapped = getUpstreamErrorMessage(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Cadence ecosystem server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
