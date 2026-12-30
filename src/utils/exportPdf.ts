import { jsPDF } from 'jspdf';
import { SecurityAgentId, WorkspaceState } from '../types';
import {
  createSlideBackdropDataUrl,
  LoadedCosmicAssets,
  loadAllCosmicAssets,
  renderDiamondTitleDataUrl,
} from './pptVisuals';

const W = 13.333;
const H = 7.5;
const TOTAL = 12;

const BG = '#02040a';
const CARD = '#090e1a';
const CARD_SEC = '#071929';
const WHITE = '#ffffff';
const TEXT = '#eef4fc';
const MUTED = '#b0c0d4';
const SKY = '#38bdf8';
const SKY_LIGHT = '#bae6fd';
const EMERALD = '#34d399';
const AMBER = '#fbbf24';
const ROSE = '#fb7185';
const BORDER = '#475569';

function hexRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function setTextColor(pdf: jsPDF, hex: string) {
  const [r, g, b] = hexRgb(hex);
  pdf.setTextColor(r, g, b);
}

function setDrawColor(pdf: jsPDF, hex: string) {
  const [r, g, b] = hexRgb(hex);
  pdf.setDrawColor(r, g, b);
}

function setFillColor(pdf: jsPDF, hex: string) {
  const [r, g, b] = hexRgb(hex);
  pdf.setFillColor(r, g, b);
}

function withAlpha(pdf: jsPDF, opacity: number, fn: () => void) {
  const pdfWithGState = pdf as jsPDF & {
    GState?: new (opts: { opacity: number }) => unknown;
    setGState?: (gs: unknown) => void;
  };
  if (typeof pdfWithGState.GState === 'function' && typeof pdfWithGState.setGState === 'function') {
    pdf.saveGraphicsState();
    pdfWithGState.setGState(new pdfWithGState.GState({ opacity }));
    fn();
    pdf.restoreGraphicsState();
  } else {
    fn();
  }
}

function drawCard(
  pdf: jsPDF,
  x: number,
  y: number,
  w: number,
  h: number,
  opts?: {
    fill?: string;
    border?: string;
    radius?: number;
    lineWidth?: number;
    opacity?: number;
  },
) {
  const fill = opts?.fill ?? CARD;
  const border = opts?.border ?? BORDER;
  const r = opts?.radius ?? 0.1;
  const lw = opts?.lineWidth ?? 0.014;
  const alpha = opts?.opacity ?? 0.66;

  withAlpha(pdf, alpha, () => {
    setFillColor(pdf, fill);
    pdf.roundedRect(x, y, w, h, r, r, 'F');
  });
  setDrawColor(pdf, border);
  pdf.setLineWidth(lw);
  pdf.roundedRect(x, y, w, h, r, r, 'S');
}

function addBackdrop(
  pdf: jsPDF,
  assets: LoadedCosmicAssets,
  variant: 'heroMoon' | 'planetRight' | 'moonCorner' | 'nebulaClean' | 'closingMoon',
  seed: number,
) {
  setFillColor(pdf, BG);
  pdf.rect(0, 0, W, H, 'F');
  const url = createSlideBackdropDataUrl(assets, { variant, seed });
  if (url) {
    pdf.addImage(url, 'JPEG', 0, 0, W, H, undefined, 'FAST');
  }
}

function addHeader(pdf: jsPDF, eyebrow: string, title: string, subtitle?: string) {
  withAlpha(pdf, 0.55, () => {
    setFillColor(pdf, '#64748b');
    pdf.rect(0.6, 0.34, 12.13, 0.018, 'F');
  });

  pdf.setFont('courier', 'bold');
  pdf.setFontSize(9.5);
  setTextColor(pdf, SKY_LIGHT);
  pdf.text(eyebrow.toUpperCase(), 0.6, 0.58);

  const titlePng = renderDiamondTitleDataUrl(title, {
    widthPx: 1850,
    heightPx: 108,
    fontSizePx: 54,
    align: 'left',
    style: 'boldCursive',
  });
  if (titlePng) {
    pdf.addImage(titlePng, 'PNG', 0.44, 0.62, 11.9, 0.7, undefined, 'FAST');
  } else {
    pdf.setFont('times', 'bolditalic');
    pdf.setFontSize(26);
    setTextColor(pdf, WHITE);
    pdf.text(title, 0.6, 1.06);
  }

  if (subtitle) {
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(10.8);
    setTextColor(pdf, TEXT);
    const lines = pdf.splitTextToSize(subtitle, 11.6);
    pdf.text(lines.slice(0, 2), 0.6, 1.48);
  }
}

function addFooter(pdf: jsPDF, companyName: string, pageNum: number) {
  withAlpha(pdf, 0.5, () => {
    setFillColor(pdf, '#475569');
    pdf.rect(0.6, 6.96, 12.13, 0.014, 'F');
  });
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(8.5);
  setTextColor(pdf, MUTED);
  pdf.text(`${companyName}  |  Cadence AI Business Intelligence & Secure Edge AI`, 0.6, 7.18);

  pdf.setFont('courier', 'bold');
  pdf.setFontSize(9);
  setTextColor(pdf, WHITE);
  pdf.text(`${pageNum} / ${TOTAL}`, 12.73, 7.18, { align: 'right' });
}

function addWrapped(
  pdf: jsPDF,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines?: number,
) {
  const split = pdf.splitTextToSize(text, maxWidth) as string[];
  const lines = maxLines ? split.slice(0, maxLines) : split;
  pdf.text(lines, x, y, { lineHeightFactor: lineHeight });
}

interface ChartSeries {
  name: string;
  color: string;
  values: number[];
}

function renderPowerChartDataUrl(labels: string[], series: ChartSeries[]): string {
  const cw = 1120;
  const ch = 740;
  const canvas = document.createElement('canvas');
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  ctx.clearRect(0, 0, cw, ch);

  const padL = 78;
  const padR = 40;
  const padT = 36;
  const padB = 118;
  const plotW = cw - padL - padR;
  const plotH = ch - padT - padB;
  const maxVal = 105;

  // Grid lines & Y-axis labels
  ctx.font = '600 20px "JetBrains Mono", monospace';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  for (let v = 0; v <= 100; v += 20) {
    const gy = padT + plotH - (v / maxVal) * plotH;
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.24)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash(v === 0 ? [] : [8, 8]);
    ctx.beginPath();
    ctx.moveTo(padL, gy);
    ctx.lineTo(padL + plotW, gy);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#b0c0d4';
    ctx.fillText(`${v}`, padL - 16, gy);
  }

  // X-axis labels
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#eef4fc';
  labels.forEach((lbl, i) => {
    const gx = padL + (plotW * i) / Math.max(1, labels.length - 1);
    ctx.fillText(lbl, gx, padT + plotH + 16);
  });

  // Draw glowing curves + soft area fill
  series.forEach((s) => {
    const pts = s.values.map((val, i) => ({
      x: padL + (plotW * i) / Math.max(1, labels.length - 1),
      y: padT + plotH - (Math.min(maxVal, Math.max(0, val)) / maxVal) * plotH,
    }));

    // Area gradient
    const [r, g, b] = hexRgb(s.color);
    const grad = ctx.createLinearGradient(0, padT, 0, padT + plotH);
    grad.addColorStop(0, `rgba(${r},${g},${b},0.22)`);
    grad.addColorStop(1, `rgba(${r},${g},${b},0.0)`);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, padT + plotH);
    pts.forEach((p, idx) => {
      if (idx === 0) ctx.lineTo(p.x, p.y);
      else {
        const prev = pts[idx - 1];
        const cx = (prev.x + p.x) / 2;
        ctx.bezierCurveTo(cx, prev.y, cx, p.y, p.x, p.y);
      }
    });
    ctx.lineTo(pts[pts.length - 1].x, padT + plotH);
    ctx.closePath();
    ctx.fill();

    // Glowing line stroke
    ctx.save();
    ctx.strokeStyle = s.color;
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.shadowColor = s.color;
    ctx.shadowBlur = 14;
    ctx.beginPath();
    pts.forEach((p, idx) => {
      if (idx === 0) ctx.moveTo(p.x, p.y);
      else {
        const prev = pts[idx - 1];
        const cx = (prev.x + p.x) / 2;
        ctx.bezierCurveTo(cx, prev.y, cx, p.y, p.x, p.y);
      }
    });
    ctx.stroke();

    // Diamond data points
    pts.forEach((p) => {
      ctx.fillStyle = '#02040a';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4.5, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  });

  // Legend row
  const legendCols = Math.min(2, series.length);
  const colW = plotW / legendCols;
  ctx.font = '600 19px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  series.forEach((s, idx) => {
    const col = idx % legendCols;
    const row = Math.floor(idx / legendCols);
    const lx = padL + col * colW + 10;
    const ly = ch - 52 + row * 28;
    ctx.fillStyle = s.color;
    ctx.beginPath();
    ctx.arc(lx, ly, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#eef4fc';
    ctx.fillText(s.name, lx + 16, ly);
  });

  return canvas.toDataURL('image/png');
}

export async function generateCadencePdf(state: WorkspaceState): Promise<void> {
  const assets = await loadAllCosmicAssets();

  const pdf = new jsPDF({
    orientation: 'landscape',
    unit: 'in',
    format: [W, H],
    compress: true,
  });

  pdf.setProperties({
    title: `${state.companyName} - Cadence AI & Secure Edge AI Deck`,
    subject: 'AI Business Intelligence, Voice & Video Briefing, and PS-06 Secure Edge AI',
    author: state.companyName,
  });

  const completedMilestones = state.startupMilestones.filter((m) => m.done).length;
  const startupProgress = Math.round(
    (completedMilestones / Math.max(1, state.startupMilestones.length)) * 100,
  );
  const openTasks = state.tasks.filter((t) => t.status !== 'Completed').length;
  const openAlerts = state.edgeAlerts.filter((a) => a.status === 'Open').length;
  const isolatedDevices = state.devices.filter((d) => d.status === 'Isolated').length;
  const openIncidents = state.incidents.filter((i) => i.status !== 'Resolved').length;
  const totalCompletedTasks = state.agents.reduce((s, a) => s + a.tasksCompleted, 0);
  const avgAnomaly = state.devices.length
    ? Math.round(state.devices.reduce((s, d) => s + d.anomalyScore, 0) / state.devices.length)
    : 0;
  const highRiskNodes = state.devices.filter((d) => d.anomalyScore >= 70).length;

  const answeredWeight = state.riskQuestions.reduce((s, q) => s + q.weight, 0);
  const scoredWeight = state.riskQuestions.reduce(
    (s, q) => s + (q.answer === 'yes' ? q.weight : q.answer === 'partial' ? q.weight * 0.5 : 0),
    0,
  );
  const readinessScore = Math.round((scoredWeight / Math.max(1, answeredWeight)) * 100);
  const modeLabel = state.simulationMode ? 'Simulated OT/IT Telemetry' : 'Live Edge Feed';

  /* ------------------------------------------------------------------
   * PAGE 1 — CRYSTAL MOON HERO
   * ------------------------------------------------------------------ */
  addBackdrop(pdf, assets, 'heroMoon', 101);
  pdf.addImage(assets.emblems.core, 'PNG', 0.78, 0.85, 0.92, 0.92, undefined, 'FAST');

  pdf.setFont('courier', 'bold');
  pdf.setFontSize(11);
  setTextColor(pdf, SKY_LIGHT);
  pdf.text('CADENCE  |  DIAMOND EDITION PDF', 1.82, 1.38);

  const heroTitlePng = renderDiamondTitleDataUrl('AI Business Intelligence\n& Secure Edge AI', {
    widthPx: 1620,
    heightPx: 380,
    fontSizePx: 122,
    align: 'left',
    style: 'cursive',
  });
  if (heroTitlePng) {
    pdf.addImage(heroTitlePng, 'PNG', 0.62, 1.88, 7.9, 1.95, undefined, 'FAST');
  }

  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(14);
  setTextColor(pdf, TEXT);
  addWrapped(
    pdf,
    'Real-employee AI agents guided by your AI CEO & COO — with live Owner x AI Agents voice & video conferencing, revenue execution, and industrial OT/IT cybersecurity.',
    0.82,
    4.25,
    6.95,
    1.38,
  );

  const pillars = [
    { label: '01 · Startups', sym: assets.emblems.strategy, border: WHITE },
    { label: '02 · Entrepreneurs', sym: assets.emblems.sales, border: EMERALD },
    { label: '03 · Industry Security', sym: assets.emblems.sentinel, border: SKY },
  ];
  pillars.forEach((p, idx) => {
    const px = 0.82 + idx * 2.52;
    drawCard(pdf, px, 5.2, 2.38, 0.62, { fill: CARD, border: p.border, radius: 0.08, opacity: 0.88 });
    pdf.addImage(p.sym, 'PNG', px + 0.12, 5.28, 0.46, 0.46, undefined, 'FAST');
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(10);
    setTextColor(pdf, WHITE);
    pdf.text(p.label, px + 0.64, 5.56);
  });

  pdf.setFont('courier', 'normal');
  pdf.setFontSize(9.5);
  setTextColor(pdf, MUTED);
  pdf.text(`${state.companyName}   |   ${new Date().toLocaleDateString()}   |   ${modeLabel}`, 0.82, 6.38);
  addFooter(pdf, state.companyName, 1);

  /* ------------------------------------------------------------------
   * PAGE 2 — PROBLEM & UNIFIED VISION
   * ------------------------------------------------------------------ */
  pdf.addPage();
  addBackdrop(pdf, assets, 'planetRight', 202);
  addHeader(
    pdf,
    '01 · Problem & Vision',
    'Why Founders & Industries Need One Unified OS',
    'Turning raw ideas into execution, automating growth workflows, and protecting industrial OT/IT data under one roof.',
  );

  const visionCards = [
    {
      num: '01',
      sym: assets.emblems.strategy,
      title: 'Startups Lack Direction',
      problem:
        'Founders hold great ideas but lose months guessing what to build first, how to validate buyers, and what step comes next.',
      solution:
        'AI CEO Elena Vance leads Strategy, Product, Research, and Web Dev agents to deliver a crystal-clear launch roadmap.',
      accent: WHITE,
      bg: CARD,
    },
    {
      num: '02',
      sym: assets.emblems.sales,
      title: 'Manual Growth Bottlenecks',
      problem:
        'Entrepreneurs juggle sales, marketing, finance, operations, and support alone — slowing down revenue and margins.',
      solution:
        'AI COO Tomas Lind directs employee-style AI agents that run campaigns, close pipeline, track cashflow, and enforce SLAs.',
      accent: EMERALD,
      bg: CARD,
    },
    {
      num: '03',
      sym: assets.emblems.sentinel,
      title: 'Exposed Industrial Data',
      problem:
        'OT/IT convergence exposes sensors, PLCs, gateways, and company feeds to fake data, anomalies, and cyber intrusions.',
      solution:
        'PS-06 Secure Edge AI detects anomalies with Isolation Forest and isolates forged or malicious payloads before harm.',
      accent: SKY,
      bg: CARD_SEC,
    },
  ];
  visionCards.forEach((c, i) => {
    const x = 0.6 + i * 4.13;
    drawCard(pdf, x, 1.96, 3.85, 4.5, { fill: c.bg, border: c.accent, lineWidth: 0.016 });
    pdf.addImage(c.sym, 'PNG', x + 0.25, 2.18, 0.68, 0.68, undefined, 'FAST');
    pdf.setFont('courier', 'bold');
    pdf.setFontSize(10);
    setTextColor(pdf, c.accent);
    pdf.text(`STAGE ${c.num}`, x + 1.06, 2.58);

    pdf.setFont('times', 'bolditalic');
    pdf.setFontSize(18);
    setTextColor(pdf, WHITE);
    pdf.text(c.title, x + 0.25, 3.24);

    pdf.setFont('courier', 'bold');
    pdf.setFontSize(8.8);
    setTextColor(pdf, AMBER);
    pdf.text('CHALLENGE', x + 0.25, 3.68);

    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(10.8);
    setTextColor(pdf, TEXT);
    addWrapped(pdf, c.problem, x + 0.25, 3.96, 3.35, 1.38, 4);

    pdf.setFont('courier', 'bold');
    pdf.setFontSize(8.8);
    setTextColor(pdf, EMERALD);
    pdf.text('CADENCE SOLUTION', x + 0.25, 5.1);

    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(10.8);
    setTextColor(pdf, WHITE);
    addWrapped(pdf, c.solution, x + 0.25, 5.38, 3.35, 1.38, 4);
  });
  addFooter(pdf, state.companyName, 2);

  /* ------------------------------------------------------------------
   * PAGE 3 — THREE CORE PILLARS
   * ------------------------------------------------------------------ */
  pdf.addPage();
  addBackdrop(pdf, assets, 'nebulaClean', 303);
  addHeader(
    pdf,
    '02 · Three Core Pillars',
    'Startups, Entrepreneurs & Industry Cybersecurity',
    'Realistic portraits anchor the AI CEO & AI COO — all specialized departments operate via glowing diamond AI emblems.',
  );

  const pillarCols = [
    {
      tag: '01 · STARTUPS',
      title: 'Start with Direction',
      lead: 'Elena Vance · AI CEO',
      portrait: assets.ceoPortraitUrl,
      sym: assets.emblems.strategy,
      accent: WHITE,
      bg: CARD,
      kpis: [
        ['Roadmap', `${startupProgress}%`],
        ['Milestones', `${completedMilestones}/${state.startupMilestones.length}`],
      ],
      agents: [
        { img: assets.emblems.strategy, n: 'Aurelia', r: 'Strategy' },
        { img: assets.emblems.product, n: 'Kael', r: 'Product' },
        { img: assets.emblems.research, n: 'Vega', r: 'Research' },
        { img: assets.emblems.webdev, n: 'Altair', r: 'Web Dev' },
      ],
    },
    {
      tag: '02 · ENTREPRENEURS',
      title: 'Handle Data & Growth',
      lead: 'Tomas Lind · AI COO',
      portrait: assets.cooPortraitUrl,
      sym: assets.emblems.sales,
      accent: EMERALD,
      bg: CARD,
      kpis: [
        ['Active Tasks', `${openTasks}`],
        ['Pipeline', '3.4x'],
      ],
      agents: [
        { img: assets.emblems.sales, n: 'Orion', r: 'Sales' },
        { img: assets.emblems.marketing, n: 'Lyra', r: 'Marketing' },
        { img: assets.emblems.finance, n: 'Solis', r: 'Finance' },
        { img: assets.emblems.operations, n: 'Nexus', r: 'Operations' },
      ],
    },
    {
      tag: '03 · INDUSTRY SECURITY',
      title: 'Secure Industrial Data',
      lead: 'OT/IT Edge AI & Shield',
      portrait: null,
      sym: assets.emblems.sentinel,
      accent: SKY,
      bg: CARD_SEC,
      kpis: [
        ['Protected Nodes', `${state.devices.length}`],
        ['Open Alerts', `${openAlerts}`],
      ],
      agents: [
        { img: assets.emblems.sentinel, n: 'Sentinel', r: 'Shield' },
        { img: assets.emblems.cipher, n: 'Cipher', r: 'Edge AI' },
        { img: assets.emblems.aegis, n: 'Aegis', r: 'Incidents' },
        { img: assets.emblems.veritas, n: 'Veritas', r: 'Audit' },
      ],
    },
  ];
  pillarCols.forEach((col, i) => {
    const x = 0.6 + i * 4.13;
    drawCard(pdf, x, 1.9, 3.85, 4.78, { fill: col.bg, border: col.accent, lineWidth: 0.018 });

    if (col.portrait) {
      pdf.addImage(col.portrait, 'JPEG', x + 0.03, 1.93, 3.79, 2.02, undefined, 'FAST');
    } else {
      setFillColor(pdf, '#071f33');
      pdf.rect(x + 0.03, 1.93, 3.79, 2.02, 'F');
      pdf.addImage(col.sym, 'PNG', x + 1.28, 2.02, 1.28, 1.28, undefined, 'FAST');
    }

    pdf.setFont('courier', 'bold');
    pdf.setFontSize(9);
    setTextColor(pdf, col.accent);
    pdf.text(col.tag, x + 0.22, 3.3);

    pdf.setFont('times', 'bolditalic');
    pdf.setFontSize(17);
    setTextColor(pdf, WHITE);
    pdf.text(col.title, x + 0.22, 3.58);

    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(10);
    setTextColor(pdf, TEXT);
    pdf.text(col.lead, x + 0.22, 3.84);

    col.kpis.forEach(([label, val], k) => {
      const kx = x + 0.22 + k * 1.74;
      drawCard(pdf, kx, 4.08, 1.65, 0.72, { fill: BG, border: BORDER, radius: 0.06, opacity: 0.92, lineWidth: 0.01 });
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(8.5);
      setTextColor(pdf, MUTED);
      pdf.text(label, kx + 0.1, 4.28);
      pdf.setFont('courier', 'bold');
      pdf.setFontSize(15);
      setTextColor(pdf, col.accent);
      pdf.text(val, kx + 0.1, 4.62);
    });

    col.agents.forEach((ag, j) => {
      const ac = j % 2;
      const ar = Math.floor(j / 2);
      const ax = x + 0.22 + ac * 1.74;
      const ay = 4.98 + ar * 0.76;
      drawCard(pdf, ax, ay, 1.65, 0.64, { fill: BG, border: col.accent, radius: 0.06, opacity: 0.9, lineWidth: 0.008 });
      pdf.addImage(ag.img, 'PNG', ax + 0.08, ay + 0.1, 0.44, 0.44, undefined, 'FAST');
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(9.2);
      setTextColor(pdf, WHITE);
      pdf.text(ag.n, ax + 0.58, ay + 0.28);
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(8);
      setTextColor(pdf, MUTED);
      pdf.text(ag.r, ax + 0.58, ay + 0.47);
    });
  });
  addFooter(pdf, state.companyName, 3);

  /* ------------------------------------------------------------------
   * PAGE 4 — STARTUP INTELLIGENCE HIGHLIGHTS
   * ------------------------------------------------------------------ */
  pdf.addPage();
  addBackdrop(pdf, assets, 'moonCorner', 404);
  addHeader(
    pdf,
    '03 · Startup Intelligence Highlights',
    'Turning Raw Ideas into Structured Launch Execution',
    `Live milestone progress: ${completedMilestones} of ${state.startupMilestones.length} milestones complete (${startupProgress}%).`,
  );

  drawCard(pdf, 0.6, 1.9, 12.13, 0.92, { fill: CARD, border: WHITE, radius: 0.08, lineWidth: 0.013 });
  pdf.setFont('courier', 'bold');
  pdf.setFontSize(9.5);
  setTextColor(pdf, SKY_LIGHT);
  pdf.text('VENTURE LAUNCH READINESS', 0.85, 2.2);
  pdf.setFontSize(13);
  setTextColor(pdf, WHITE);
  pdf.text(`${startupProgress}% Complete`, 12.48, 2.2, { align: 'right' });

  setFillColor(pdf, '#1e293b');
  pdf.roundedRect(0.85, 2.4, 11.63, 0.22, 0.06, 0.06, 'F');
  setFillColor(pdf, SKY);
  pdf.roundedRect(0.85, 2.4, Math.max(0.4, (11.63 * startupProgress) / 100), 0.22, 0.06, 0.06, 'F');

  drawCard(pdf, 0.6, 3.04, 6.8, 3.64, { fill: CARD, border: BORDER, lineWidth: 0.014 });
  pdf.setFont('times', 'bolditalic');
  pdf.setFontSize(17.5);
  setTextColor(pdf, WHITE);
  pdf.text('Active Startup Milestones', 0.85, 3.44);

  state.startupMilestones.slice(0, 6).forEach((m, i) => {
    const my = 3.68 + i * 0.48;
    drawCard(pdf, 0.85, my, 6.3, 0.39, {
      fill: m.done ? '#06281f' : '#0e1525',
      border: m.done ? EMERALD : '#334155',
      radius: 0.05,
      opacity: 0.94,
      lineWidth: 0.01,
    });
    pdf.setFont('helvetica', m.done ? 'bold' : 'normal');
    pdf.setFontSize(9.8);
    setTextColor(pdf, m.done ? EMERALD : TEXT);
    const label = `${m.done ? '[OK]' : '[  ]'}  [${m.phase}]  ${m.title}`;
    pdf.text(label.length > 68 ? `${label.slice(0, 65)}...` : label, 1.0, my + 0.24);
  });

  drawCard(pdf, 7.65, 3.04, 5.08, 3.64, { fill: CARD_SEC, border: SKY, lineWidth: 0.014 });
  pdf.setFont('times', 'bolditalic');
  pdf.setFontSize(17.5);
  setTextColor(pdf, WHITE);
  pdf.text('Strategic Goals & Guidance', 7.9, 3.44);

  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(10.2);
  setTextColor(pdf, TEXT);
  state.businessGoals.slice(0, 3).forEach((goal, i) => {
    addWrapped(pdf, `0${i + 1}.  ${goal}`, 7.9, 3.82 + i * 0.62, 4.55, 1.32, 2);
  });

  [
    { img: assets.emblems.strategy, label: 'Aurelia' },
    { img: assets.emblems.product, label: 'Kael' },
    { img: assets.emblems.research, label: 'Vega' },
    { img: assets.emblems.webdev, label: 'Altair' },
  ].forEach((item, idx) => {
    const ix = 7.9 + idx * 1.16;
    pdf.addImage(item.img, 'PNG', ix + 0.12, 5.66, 0.62, 0.62, undefined, 'FAST');
    pdf.setFont('courier', 'bold');
    pdf.setFontSize(8.5);
    setTextColor(pdf, WHITE);
    pdf.text(item.label, ix + 0.43, 6.46, { align: 'center' });
  });
  addFooter(pdf, state.companyName, 4);

  /* ------------------------------------------------------------------
   * PAGE 5 — NINE SPECIALIZED AI EMPLOYEES (3×3 GLOWING GRID)
   * ------------------------------------------------------------------ */
  pdf.addPage();
  addBackdrop(pdf, assets, 'nebulaClean', 505);
  addHeader(
    pdf,
    '04 · AI Workforce',
    'Nine Specialized AI Employees with Diamond Symbols',
    `Live totals: ${totalCompletedTasks} completed tasks across 9 divisions  |  ${openTasks} active deliverables in queue.`,
  );

  state.agents.slice(0, 9).forEach((agent, idx) => {
    const col = idx % 3;
    const row = Math.floor(idx / 3);
    const x = 0.6 + col * 4.13;
    const y = 1.92 + row * 1.62;
    const isGrowth =
      agent.id === 'sales' ||
      agent.id === 'marketing' ||
      agent.id === 'finance' ||
      agent.id === 'operations' ||
      agent.id === 'support';

    drawCard(pdf, x, y, 3.85, 1.4, {
      fill: CARD,
      border: isGrowth ? EMERALD : WHITE,
      radius: 0.09,
      lineWidth: 0.013,
    });
    pdf.addImage(assets.emblems[agent.id], 'PNG', x + 0.16, y + 0.22, 0.92, 0.92, undefined, 'FAST');

    pdf.setFont('times', 'bolditalic');
    pdf.setFontSize(13.5);
    setTextColor(pdf, WHITE);
    pdf.text(agent.department, x + 1.18, y + 0.4);

    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(9.2);
    setTextColor(pdf, TEXT);
    pdf.text(`${agent.name} · ${agent.role}`.slice(0, 34), x + 1.18, y + 0.64);

    pdf.setFont('courier', 'bold');
    pdf.setFontSize(8.2);
    setTextColor(pdf, agent.status === 'Executing' || agent.status === 'Active' ? EMERALD : AMBER);
    pdf.text(`${agent.status.toUpperCase()} · ${agent.tasksCompleted} done`, x + 1.18, y + 0.89);

    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(9.5);
    setTextColor(pdf, SKY_LIGHT);
    pdf.text(`${agent.outputMetricLabel}: ${agent.outputMetricValue}`, x + 1.18, y + 1.16);
  });
  addFooter(pdf, state.companyName, 5);

  /* ------------------------------------------------------------------
   * PAGE 6 — AI AGENTS ROADMAP DIAGRAM
   * ------------------------------------------------------------------ */
  pdf.addPage();
  addBackdrop(pdf, assets, 'moonCorner', 606);
  addHeader(
    pdf,
    '05 · Visual Architecture',
    'AI Agents Roadmap Diagram',
    'Command flow from AI CEO & AI COO through the Command Core into all three employee lanes and real-world outcomes.',
  );

  drawCard(pdf, 1.0, 1.84, 3.7, 0.95, { fill: CARD, border: WHITE, lineWidth: 0.017 });
  pdf.setFont('times', 'bolditalic');
  pdf.setFontSize(13.5);
  setTextColor(pdf, WHITE);
  pdf.text('Elena Vance · AI CEO', 2.85, 2.24, { align: 'center' });
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(9.5);
  setTextColor(pdf, TEXT);
  pdf.text('Startup Direction & Strategy', 2.85, 2.52, { align: 'center' });

  pdf.addImage(assets.emblems.core, 'PNG', 6.1, 1.74, 1.12, 1.12, undefined, 'FAST');

  drawCard(pdf, 8.63, 1.84, 3.7, 0.95, { fill: CARD, border: EMERALD, lineWidth: 0.017 });
  pdf.setFont('times', 'bolditalic');
  pdf.setFontSize(13.5);
  setTextColor(pdf, WHITE);
  pdf.text('Tomas Lind · AI COO', 10.48, 2.24, { align: 'center' });
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(9.5);
  setTextColor(pdf, TEXT);
  pdf.text('Employee Agents & Execution', 10.48, 2.52, { align: 'center' });

  // Connector lines
  pdf.setLineWidth(0.02);
  setDrawColor(pdf, WHITE);
  pdf.line(4.7, 2.3, 6.1, 2.3);
  setDrawColor(pdf, EMERALD);
  pdf.line(7.22, 2.3, 8.63, 2.3);
  setDrawColor(pdf, SKY);
  pdf.line(6.66, 2.84, 6.66, 3.12);
  pdf.line(2.52, 3.12, 10.8, 3.12);
  [2.52, 6.66, 10.8].forEach((lx) => pdf.line(lx, 3.12, lx, 3.4));

  const lanes = [
    {
      title: 'STAGE 01 · STARTUPS',
      color: WHITE,
      bg: CARD,
      agents: [
        { img: assets.emblems.strategy, txt: 'Aurelia · Strategy' },
        { img: assets.emblems.product, txt: 'Kael · Product' },
        { img: assets.emblems.research, txt: 'Vega · Research' },
        { img: assets.emblems.webdev, txt: 'Altair · Web Dev' },
      ],
      outcome: 'Outcome: Clear Startup Launch',
    },
    {
      title: 'STAGE 02 · ENTREPRENEURS',
      color: EMERALD,
      bg: CARD,
      agents: [
        { img: assets.emblems.sales, txt: 'Orion · Sales' },
        { img: assets.emblems.marketing, txt: 'Lyra · Marketing' },
        { img: assets.emblems.finance, txt: 'Solis · Finance' },
        { img: assets.emblems.operations, txt: 'Nexus & Mira · Ops' },
      ],
      outcome: 'Outcome: Higher Sales & Control',
    },
    {
      title: 'STAGE 03 · SECURITY',
      color: SKY,
      bg: CARD_SEC,
      agents: [
        { img: assets.emblems.sentinel, txt: 'Sentinel · Data Shield' },
        { img: assets.emblems.cipher, txt: 'Cipher · Edge AI' },
        { img: assets.emblems.aegis, txt: 'Aegis · Incidents' },
        { img: assets.emblems.veritas, txt: 'Veritas · Audit' },
      ],
      outcome: 'Outcome: Secured Industrial Data',
    },
  ];
  lanes.forEach((lane, i) => {
    const x = 0.72 + i * 4.14;
    drawCard(pdf, x, 3.4, 3.6, 2.38, { fill: lane.bg, border: lane.color, lineWidth: 0.017 });
    pdf.setFont('courier', 'bold');
    pdf.setFontSize(9.2);
    setTextColor(pdf, lane.color);
    pdf.text(lane.title, x + 0.18, 3.66);

    lane.agents.forEach((ag, j) => {
      const ay = 3.84 + j * 0.45;
      pdf.addImage(ag.img, 'PNG', x + 0.2, ay, 0.36, 0.36, undefined, 'FAST');
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(10.2);
      setTextColor(pdf, WHITE);
      pdf.text(ag.txt, x + 0.66, ay + 0.23);
    });

    setDrawColor(pdf, lane.color);
    pdf.line(x + 1.8, 5.78, x + 1.8, 6.02);
    drawCard(pdf, x, 6.02, 3.6, 0.56, { fill: '#0f172a', border: lane.color, lineWidth: 0.015 });
    pdf.setFont('times', 'bolditalic');
    pdf.setFontSize(11.5);
    setTextColor(pdf, WHITE);
    pdf.text(lane.outcome, x + 1.8, 6.35, { align: 'center' });
  });
  addFooter(pdf, state.companyName, 6);

  /* ------------------------------------------------------------------
   * PAGE 7 — SECURITY AI AGENTS PROTECTION BREAKDOWN
   * ------------------------------------------------------------------ */
  pdf.addPage();
  addBackdrop(pdf, assets, 'planetRight', 707);
  addHeader(
    pdf,
    '06 · Industry Security Shield',
    'What Data Each Security Agent Secures — and How',
    'Dedicated glowing defense agents protect incoming business feeds, OT/IT telemetry, incidents, and audit controls.',
  );

  const secCards: {
    id: SecurityAgentId;
    name: string;
    role: string;
    dataProtected: string;
    how: string;
    accent: string;
  }[] = [
    {
      id: 'sentinel',
      name: 'Sentinel',
      role: 'Data Integrity & Threat Shield',
      dataProtected: 'Invoices, CSV/JSON feeds, emails, API payloads, and business logs',
      how: 'Scans for fake or manipulated entries (forged totals, spoofed records, duplicates) and malicious patterns (injections, phishing links), routing threats to Quarantine.',
      accent: WHITE,
    },
    {
      id: 'cipher',
      name: 'Cipher',
      role: 'Edge AI Anomaly Engine',
      dataProtected: 'OT/IT network & device telemetry across OT, IT, and DMZ zones',
      how: 'Runs Isolation Forest across packet rates, bytes/sec, failed auth counts, cross-zone attempts, port entropy, and latency to detect abnormal spikes early.',
      accent: SKY,
    },
    {
      id: 'aegis',
      name: 'Aegis',
      role: 'Incident Containment & Guard',
      dataProtected: 'Critical alerts, operational workflows, and incident timelines',
      how: 'Turns flagged anomalies into structured incidents with impact notes, containment checklists, and role-gated device isolation approvals.',
      accent: AMBER,
    },
    {
      id: 'veritas',
      name: 'Veritas',
      role: 'Audit & Control Readiness',
      dataProtected: 'Security policies, quarantine audit trails, and readiness controls',
      how: 'Logs every review action, enforces integrity policies, and scores OT/IT readiness across segmentation, backups, and access hygiene.',
      accent: EMERALD,
    },
  ];
  secCards.forEach((c, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const x = 0.6 + col * 6.21;
    const y = 1.92 + row * 2.4;
    drawCard(pdf, x, y, 5.92, 2.16, { fill: CARD_SEC, border: c.accent, lineWidth: 0.016 });
    pdf.addImage(assets.emblems[c.id], 'PNG', x + 0.24, y + 0.3, 1.0, 1.0, undefined, 'FAST');

    pdf.setFont('times', 'bolditalic');
    pdf.setFontSize(18.5);
    setTextColor(pdf, WHITE);
    pdf.text(c.name, x + 1.4, y + 0.48);

    pdf.setFont('courier', 'bold');
    pdf.setFontSize(8.5);
    setTextColor(pdf, c.accent);
    pdf.text(c.role.toUpperCase(), x + 1.4, y + 0.72);

    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(9.8);
    setTextColor(pdf, WHITE);
    addWrapped(pdf, `Data Secured: ${c.dataProtected}`, x + 1.4, y + 1.0, 4.28, 1.28, 2);

    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(9.4);
    setTextColor(pdf, TEXT);
    addWrapped(pdf, c.how, x + 1.4, y + 1.48, 4.28, 1.32, 3);
  });
  addFooter(pdf, state.companyName, 7);

  /* ------------------------------------------------------------------
   * PAGE 8 — PS-06 SECURE EDGE AI ENGINE
   * ------------------------------------------------------------------ */
  pdf.addPage();
  addBackdrop(pdf, assets, 'nebulaClean', 808);
  addHeader(
    pdf,
    '07 · PS-06 Edge AI Engine',
    'Isolation Forest Monitoring for OT/IT Convergence',
    'Six live telemetry signals scored locally to detect unauthorized traffic and explain every anomaly.',
  );

  const features = [
    ['Packet Rate (Hz)', 'Spots sudden flooding or burst polling spikes on OT control buses.'],
    ['Bytes / Second', 'Flags unusual data exfiltration or unexpected payload surges.'],
    ['Failed Auth Count', 'Catches credential stuffing or repeated unauthorized logins.'],
    ['Cross-Zone Attempts', 'Detects unauthorized IT-to-OT traversal across DMZ boundaries.'],
    ['Port Entropy', 'Identifies scanning behavior and atypical service connections.'],
    ['Latency (ms)', 'Highlights network congestion, rerouting, or stalled endpoints.'],
  ];
  features.forEach(([title, desc], idx) => {
    const col = idx % 3;
    const row = Math.floor(idx / 3);
    const x = 0.6 + col * 4.13;
    const y = 1.98 + row * 1.56;
    drawCard(pdf, x, y, 3.85, 1.32, { fill: CARD_SEC, border: SKY, radius: 0.08, lineWidth: 0.013 });
    pdf.setFont('courier', 'bold');
    pdf.setFontSize(9);
    setTextColor(pdf, SKY);
    pdf.text(`0${idx + 1}`, x + 0.22, y + 0.3);
    pdf.setFont('times', 'bolditalic');
    pdf.setFontSize(14.5);
    setTextColor(pdf, WHITE);
    pdf.text(title, x + 0.22, y + 0.62);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(10);
    setTextColor(pdf, TEXT);
    addWrapped(pdf, desc, x + 0.22, y + 0.9, 3.4, 1.32, 2);
  });

  drawCard(pdf, 0.6, 5.26, 12.13, 1.15, { fill: '#0f172a', border: AMBER, radius: 0.08, lineWidth: 0.016 });
  pdf.setFont('courier', 'bold');
  pdf.setFontSize(9.5);
  setTextColor(pdf, AMBER);
  pdf.text('TRANSPARENCY & DEPLOYMENT NOTE', 0.88, 5.58);
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(10.8);
  setTextColor(pdf, WHITE);
  addWrapped(
    pdf,
    `Current mode: ${modeLabel}. Runs a local server-side TypeScript Isolation Forest (48 trees, z-score deviation reasons) with a ready-to-deploy Python FastAPI + Scikit-learn microservice (edge-ai/) connectable to real collectors via EDGE_AI_URL.`,
    0.88,
    5.92,
    11.55,
    1.35,
    2,
  );
  addFooter(pdf, state.companyName, 8);

  /* ------------------------------------------------------------------
   * PAGE 9 — UNIFIED SECURITY, FINANCE & MARKETING POWER GRAPHS
   * ------------------------------------------------------------------ */
  pdf.addPage();
  addBackdrop(pdf, assets, 'planetRight', 909);
  addHeader(
    pdf,
    '08 · Executive Telemetry Charts',
    'Unified Security, Finance & Marketing Power Graphs',
    `Live snapshot for ${state.companyName}  |  Avg Anomaly: ${avgAnomaly}/100  |  High-Risk Nodes (>=70): ${highRiskNodes}  |  Readiness: ${readinessScore}%.`,
  );

  const marketingScore = Math.min(98, 62 + Math.round(state.agents.find((a) => a.id === 'marketing')?.velocityScore ?? 82) * 0.3);
  const financeScore = Math.min(96, 58 + Math.round(state.agents.find((a) => a.id === 'finance')?.capabilityScore ?? 88) * 0.32);

  drawCard(pdf, 0.6, 1.88, 6.08, 4.72, { fill: CARD, border: SKY, lineWidth: 0.016 });
  pdf.setFont('times', 'bolditalic');
  pdf.setFontSize(15);
  setTextColor(pdf, WHITE);
  pdf.text('Unified Security · Finance · Marketing Index', 0.85, 2.24);
  const chart1 = renderPowerChartDataUrl(
    ['W1', 'W2', 'W3', 'W4', 'W5', 'Now'],
    [
      {
        name: 'Security Posture %',
        color: SKY,
        values: [78, 82, 76, 86, 89, Math.max(58, Math.round(readinessScore * 0.65 + (100 - avgAnomaly) * 0.35))],
      },
      {
        name: 'Marketing & Sales %',
        color: EMERALD,
        values: [54, 61, 67, 73, 81, Math.round(marketingScore)],
      },
      {
        name: 'Finance Health %',
        color: AMBER,
        values: [68, 70, 74, 77, 83, Math.round(financeScore)],
      },
      {
        name: 'Anomaly Pressure',
        color: ROSE,
        values: [26, 22, 39, 31, 24, Math.min(95, avgAnomaly + openAlerts * 5)],
      },
    ],
  );
  if (chart1) {
    pdf.addImage(chart1, 'PNG', 0.72, 2.42, 5.84, 3.92, undefined, 'FAST');
  }

  const spikeFactor = Math.max(1, openAlerts);
  drawCard(pdf, 6.84, 1.88, 5.89, 4.72, { fill: CARD_SEC, border: EMERALD, lineWidth: 0.016 });
  pdf.setFont('times', 'bolditalic');
  pdf.setFontSize(15);
  setTextColor(pdf, WHITE);
  pdf.text('Threat Stream & Model Confidence Trend', 7.08, 2.24);
  const chart2 = renderPowerChartDataUrl(
    ['00:00', '04:00', '08:00', '12:00', '16:00', '20:00', 'Now'],
    [
      {
        name: 'Verified Traffic',
        color: SKY,
        values: [88, 92, 81, 76, 84, 90, Math.max(45, 100 - Math.round(avgAnomaly * 0.45))],
      },
      {
        name: 'Flagged Anomalies',
        color: AMBER,
        values: [
          12,
          8,
          24 + Math.min(22, spikeFactor * 4),
          36 + Math.min(34, spikeFactor * 6),
          28 + Math.min(26, spikeFactor * 5),
          18 + Math.min(18, spikeFactor * 3),
          Math.min(95, Math.max(14, avgAnomaly + openAlerts * 6)),
        ],
      },
      {
        name: 'Edge Confidence %',
        color: EMERALD,
        values: [94, 96, 91, 89, 93, 95, Math.max(82, 98 - highRiskNodes * 3)],
      },
    ],
  );
  if (chart2) {
    pdf.addImage(chart2, 'PNG', 6.96, 2.42, 5.65, 3.92, undefined, 'FAST');
  }
  addFooter(pdf, state.companyName, 9);

  /* ------------------------------------------------------------------
   * PAGE 10 — VOICE & VIDEO CONFERENCE ROOM (OWNER x AI AGENTS)
   * ------------------------------------------------------------------ */
  pdf.addPage();
  addBackdrop(pdf, assets, 'nebulaClean', 1005);
  addHeader(
    pdf,
    '09 · Voice & Video Conference Room',
    'Live Video Conference: Owner × AI Agents',
    'Meet face-to-face with your AI CEO, AI COO & Security Lead — discuss strategy, sales, and cyber alerts over voice and video.',
  );

  const tileW = 3.65;
  const tileH = 1.92;
  const gapX = 0.22;
  const gapY = 0.2;
  const gridX = 0.6;
  const gridY = 1.92;

  const tiles: {
    name: string;
    role: string;
    badge: string;
    badgeColor: string;
    border: string;
    portrait?: string | null;
    emblem?: string;
    speaking?: boolean;
  }[] = [
    {
      name: 'Elena Vance · AI CEO',
      role: 'Strategy & Startup Direction',
      badge: 'LIVE VIDEO',
      badgeColor: EMERALD,
      border: WHITE,
      portrait: assets.ceoPortraitUrl,
      speaking: true,
    },
    {
      name: 'Tomas Lind · AI COO',
      role: 'Sales, Marketing & Finance',
      badge: 'LIVE VIDEO',
      badgeColor: EMERALD,
      border: EMERALD,
      portrait: assets.cooPortraitUrl,
    },
    {
      name: 'Sentinel · Security Lead',
      role: 'OT/IT Shield & Data Integrity',
      badge: 'AUDIO ACTIVE',
      badgeColor: SKY,
      border: SKY,
      emblem: assets.emblems.sentinel,
      speaking: true,
    },
    {
      name: state.userRole,
      role: 'Owner / Founder · Host Seat',
      badge: 'YOUR SEAT',
      badgeColor: AMBER,
      border: AMBER,
      emblem: assets.emblems.core,
    },
  ];

  tiles.forEach((tile, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const tx = gridX + col * (tileW + gapX);
    const ty = gridY + row * (tileH + gapY);

    drawCard(pdf, tx, ty, tileW, tileH, {
      fill: tile.portrait ? BG : '#061626',
      border: tile.border,
      lineWidth: tile.speaking ? 0.025 : 0.016,
      opacity: 0.94,
    });

    if (tile.portrait) {
      pdf.addImage(tile.portrait, 'JPEG', tx + 0.03, ty + 0.03, tileW - 0.06, tileH - 0.06, undefined, 'FAST');
    } else if (tile.emblem) {
      pdf.addImage(tile.emblem, 'PNG', tx + tileW / 2 - 0.56, ty + 0.24, 1.12, 1.12, undefined, 'FAST');
    }

    drawCard(pdf, tx + 0.12, ty + 0.12, 1.24, 0.25, {
      fill: '#02040a',
      border: tile.badgeColor,
      radius: 0.05,
      lineWidth: 0.01,
      opacity: 0.85,
    });
    setFillColor(pdf, tile.badgeColor);
    pdf.circle(tx + 0.25, ty + 0.245, 0.038, 'F');
    pdf.setFont('courier', 'bold');
    pdf.setFontSize(7.2);
    setTextColor(pdf, tile.badgeColor);
    pdf.text(tile.badge, tx + 0.34, ty + 0.278);

    withAlpha(pdf, 0.82, () => {
      setFillColor(pdf, '#02040a');
      pdf.roundedRect(tx + 0.08, ty + tileH - 0.5, tileW - 0.16, 0.42, 0.06, 0.06, 'F');
    });
    pdf.setFont('times', 'bolditalic');
    pdf.setFontSize(10.5);
    setTextColor(pdf, WHITE);
    pdf.text(tile.name, tx + 0.18, ty + tileH - 0.3);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(8);
    setTextColor(pdf, MUTED);
    pdf.text(tile.role, tx + 0.18, ty + tileH - 0.14);

    if (tile.speaking) {
      const barHeights = [0.09, 0.19, 0.13, 0.23, 0.11];
      setFillColor(pdf, tile.badgeColor);
      barHeights.forEach((bh, bIdx) => {
        pdf.roundedRect(tx + tileW - 0.52 + bIdx * 0.075, ty + tileH - 0.29 - bh / 2, 0.045, bh, 0.02, 0.02, 'F');
      });
    }
  });

  // Control Bar Strip
  drawCard(pdf, gridX, 6.1, tileW * 2 + gapX, 0.52, { fill: CARD, border: BORDER, radius: 0.08, lineWidth: 0.013 });
  [
    { label: 'MIC ON', color: EMERALD },
    { label: 'CAM HD', color: SKY_LIGHT },
    { label: 'SHARE SCREEN', color: WHITE },
    { label: 'RECORD', color: ROSE },
    { label: 'TRANSCRIPT', color: AMBER },
  ].forEach((ctrl, idx) => {
    const cx = gridX + 0.16 + idx * 1.46;
    drawCard(pdf, cx, 6.21, 1.32, 0.3, { fill: '#0f172a', border: ctrl.color, radius: 0.05, lineWidth: 0.01, opacity: 1 });
    pdf.setFont('courier', 'bold');
    pdf.setFontSize(7.6);
    setTextColor(pdf, ctrl.color);
    pdf.text(ctrl.label, cx + 0.66, 6.39, { align: 'center' });
  });

  // Right Panel 1: Voice & Video Capabilities
  drawCard(pdf, 8.38, 1.92, 4.35, 2.86, { fill: CARD_SEC, border: SKY, lineWidth: 0.016 });
  pdf.setFont('times', 'bolditalic');
  pdf.setFontSize(15.5);
  setTextColor(pdf, WHITE);
  pdf.text('Voice & Video Capabilities', 8.62, 2.3);
  [
    { img: assets.emblems.core, title: 'Owner x AI Board Calls', desc: 'Join live meetings with CEO, COO & leads.' },
    { img: assets.emblems.sales, title: 'Real-Time Voice Q&A', desc: 'Discuss revenue, launches & next steps aloud.' },
    { img: assets.emblems.strategy, title: 'Instant Action Capture', desc: 'Turn decisions directly into queued agent tasks.' },
    { img: assets.emblems.sentinel, title: 'Unified Security Sync', desc: 'Review live OT/IT alerts inside the same call.' },
  ].forEach((feat, idx) => {
    const fy = 2.54 + idx * 0.54;
    pdf.addImage(feat.img, 'PNG', 8.62, fy, 0.42, 0.42, undefined, 'FAST');
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(10);
    setTextColor(pdf, WHITE);
    pdf.text(feat.title, 9.14, fy + 0.16);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(8.6);
    setTextColor(pdf, TEXT);
    pdf.text(feat.desc, 9.14, fy + 0.34);
  });

  // Right Panel 2: Latest Briefing Snapshot
  drawCard(pdf, 8.38, 4.96, 4.35, 1.66, { fill: CARD, border: WHITE, lineWidth: 0.013 });
  pdf.setFont('courier', 'bold');
  pdf.setFontSize(9);
  setTextColor(pdf, SKY_LIGHT);
  pdf.text('LATEST BRIEFING SNAPSHOT', 8.62, 5.26);
  const recentMsgs = state.briefingMessages.slice(-2);
  recentMsgs.forEach((m, idx) => {
    const my = 5.5 + idx * 0.55;
    const snippet = m.text.length > 82 ? `${m.text.slice(0, 79)}...` : m.text;
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(8.5);
    setTextColor(pdf, idx === recentMsgs.length - 1 ? EMERALD : AMBER);
    pdf.text(`${m.speaker} (${m.role}):`, 8.62, my);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(8.3);
    setTextColor(pdf, TEXT);
    addWrapped(pdf, snippet, 8.62, my + 0.16, 3.88, 1.25, 2);
  });
  addFooter(pdf, state.companyName, 10);

  /* ------------------------------------------------------------------
   * PAGE 11 — 4-STEP ROADMAP & BUSINESS RECOVERY
   * ------------------------------------------------------------------ */
  pdf.addPage();
  addBackdrop(pdf, assets, 'nebulaClean', 1010);
  addHeader(
    pdf,
    '10 · Execution & Continuity',
    'Four-Step Working Roadmap & Recovery Readiness',
    'A concise flow keeping startups, entrepreneurs, and industrial defenders aligned from launch through incident recovery.',
  );

  const steps: [string, string, string, string, string][] = [
    ['STEP 01', assets.emblems.strategy, 'Startup Direction', 'Turn ideas into validated milestones with AI CEO & COO.', WHITE],
    ['STEP 02', assets.emblems.sales, 'Grow Sales & Revenue', 'Sales, Marketing & Finance agents drive growth & margins.', EMERALD],
    ['STEP 03', assets.emblems.cipher, 'Secure Industrial Data', 'Edge AI detects anomalies & shields OT/IT traffic.', SKY],
    ['STEP 04', assets.emblems.aegis, 'Recover & Scale', 'Incident playbooks & Briefing Room keep teams resilient.', AMBER],
  ];
  steps.forEach(([tag, img, title, desc, color], idx) => {
    const x = 0.6 + idx * 3.09;
    drawCard(pdf, x, 2.04, 2.86, 3.1, { fill: CARD, border: color, lineWidth: 0.016 });
    pdf.addImage(img, 'PNG', x + 0.22, 2.24, 0.66, 0.66, undefined, 'FAST');
    pdf.setFont('courier', 'bold');
    pdf.setFontSize(9.8);
    setTextColor(pdf, color);
    pdf.text(tag, x + 0.98, 2.62);
    pdf.setFont('times', 'bolditalic');
    pdf.setFontSize(16.5);
    setTextColor(pdf, WHITE);
    addWrapped(pdf, title, x + 0.22, 3.3, 2.42, 1.18, 2);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(10.5);
    setTextColor(pdf, TEXT);
    addWrapped(pdf, desc, x + 0.22, 4.02, 2.42, 1.38, 3);
    if (idx < 3) {
      pdf.setFont('courier', 'bold');
      pdf.setFontSize(14);
      setTextColor(pdf, WHITE);
      pdf.text('>', x + 2.97, 3.6, { align: 'center' });
    }
  });

  [
    ['Recovery Playbooks', `${state.recoveryPlans.length}`, EMERALD],
    ['Quarantine Items', `${state.quarantine.length}`, SKY],
    ['Isolated Devices', `${isolatedDevices}`, AMBER],
    ['Active Incidents', `${openIncidents}`, openIncidents > 0 ? ROSE : EMERALD],
  ].forEach(([label, val, color], idx) => {
    const x = 0.6 + idx * 3.09;
    drawCard(pdf, x, 5.45, 2.86, 0.96, { fill: CARD_SEC, border: BORDER, radius: 0.08, lineWidth: 0.013 });
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(9.2);
    setTextColor(pdf, MUTED);
    pdf.text(label, x + 0.22, 5.74);
    pdf.setFont('courier', 'bold');
    pdf.setFontSize(22);
    setTextColor(pdf, color);
    pdf.text(val, x + 0.22, 6.18);
  });
  addFooter(pdf, state.companyName, 11);

  /* ------------------------------------------------------------------
   * PAGE 12 — CLOSING FINALE + ALL-AGENTS & OWNER ONLINE VIDEO MEETING
   * ------------------------------------------------------------------ */
  pdf.addPage();
  addBackdrop(pdf, assets, 'closingMoon', 1111);
  pdf.addImage(assets.emblems.core, 'PNG', 6.27, 0.34, 0.78, 0.78, undefined, 'FAST');

  pdf.setFont('courier', 'bold');
  pdf.setFontSize(10.5);
  setTextColor(pdf, SKY_LIGHT);
  pdf.text('THANK YOU   ·   ALL-AGENTS ONLINE VOICE & VIDEO MEETING', W / 2, 1.32, { align: 'center' });

  const closingTitlePng = renderDiamondTitleDataUrl(state.companyName, {
    widthPx: 1800,
    heightPx: 170,
    fontSizePx: 108,
    align: 'center',
    style: 'cursive',
  });
  if (closingTitlePng) {
    pdf.addImage(closingTitlePng, 'PNG', 1.15, 1.38, 11.03, 0.96, undefined, 'FAST');
  }

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(13);
  setTextColor(pdf, TEXT);
  pdf.text(
    'Start with Direction   ·   Grow Sales with AI Employees   ·   Secure Industrial Data',
    W / 2,
    2.55,
    { align: 'center' },
  );

  // Live All-Agents & Owner Online Voice & Video Meeting Panel
  drawCard(pdf, 0.6, 2.8, 12.13, 3.92, { fill: CARD, border: SKY, radius: 0.12, lineWidth: 0.018, opacity: 0.64 });

  setFillColor(pdf, EMERALD);
  pdf.circle(0.92, 3.0, 0.055, 'F');
  pdf.setFont('courier', 'bold');
  pdf.setFontSize(9.2);
  setTextColor(pdf, WHITE);
  pdf.text('ONLINE MEETING ROOM  ·  OWNER & ALL AI AGENTS LIVE VOICE & VIDEO CALLS', 1.06, 3.04);

  setTextColor(pdf, EMERALD);
  pdf.setFontSize(8.6);
  pdf.text('16 JOINED  ·  VOICE SYNTHESIS & VIDEO ACTIVE', 12.45, 3.04, { align: 'right' });

  // Row 1: Owner + AI CEO + AI COO + Security Lead (4 featured live video tiles)
  const featuredTiles: {
    name: string;
    role: string;
    badge: string;
    color: string;
    portrait?: string | null;
    emblem?: string;
    speaking?: boolean;
  }[] = [
    {
      name: state.userRole,
      role: 'Owner / Founder · Host Seat',
      badge: 'HOST · VOICE ON',
      color: AMBER,
      emblem: assets.emblems.core,
      speaking: true,
    },
    {
      name: 'Elena Vance · AI CEO',
      role: 'Strategy & Direction',
      badge: 'LIVE VIDEO',
      color: WHITE,
      portrait: assets.ceoPortraitUrl,
      speaking: true,
    },
    {
      name: 'Tomas Lind · AI COO',
      role: 'Sales, Finance & Marketing',
      badge: 'LIVE VIDEO',
      color: EMERALD,
      portrait: assets.cooPortraitUrl,
      speaking: true,
    },
    {
      name: 'Sentinel · Security',
      role: 'OT/IT Shield & Data Guard',
      badge: 'VOICE & VIDEO',
      color: SKY,
      emblem: assets.emblems.sentinel,
      speaking: true,
    },
  ];

  const fW = 2.78;
  const fH = 1.54;
  const fGap = 0.16;
  featuredTiles.forEach((t, idx) => {
    const tx = 0.86 + idx * (fW + fGap);
    const ty = 3.24;
    drawCard(pdf, tx, ty, fW, fH, {
      fill: t.portrait ? BG : '#061626',
      border: t.color,
      radius: 0.08,
      lineWidth: 0.02,
      opacity: 0.88,
    });
    if (t.portrait) {
      pdf.addImage(t.portrait, 'JPEG', tx + 0.03, ty + 0.03, fW - 0.06, fH - 0.06, undefined, 'FAST');
    } else if (t.emblem) {
      pdf.addImage(t.emblem, 'PNG', tx + fW / 2 - 0.44, ty + 0.22, 0.88, 0.88, undefined, 'FAST');
    }

    drawCard(pdf, tx + 0.09, ty + 0.09, 1.32, 0.22, {
      fill: '#02040a',
      border: t.color,
      radius: 0.04,
      lineWidth: 0.009,
      opacity: 0.82,
    });
    setFillColor(pdf, t.color);
    pdf.circle(tx + 0.18, ty + 0.2, 0.03, 'F');
    pdf.setFont('courier', 'bold');
    pdf.setFontSize(6.6);
    setTextColor(pdf, t.color);
    pdf.text(t.badge, tx + 0.26, ty + 0.23);

    withAlpha(pdf, 0.8, () => {
      setFillColor(pdf, '#02040a');
      pdf.roundedRect(tx + 0.06, ty + fH - 0.44, fW - 0.12, 0.38, 0.05, 0.05, 'F');
    });
    pdf.setFont('times', 'bolditalic');
    pdf.setFontSize(9.2);
    setTextColor(pdf, WHITE);
    pdf.text(t.name, tx + 0.14, ty + fH - 0.27);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(7.2);
    setTextColor(pdf, MUTED);
    pdf.text(t.role, tx + 0.14, ty + fH - 0.12);

    if (t.speaking) {
      setFillColor(pdf, t.color);
      [0.07, 0.15, 0.1, 0.18, 0.08].forEach((bh, bIdx) => {
        pdf.roundedRect(tx + fW - 0.4 + bIdx * 0.06, ty + fH - 0.25 - bh / 2, 0.036, bh, 0.015, 0.015, 'F');
      });
    }
  });

  // Row 2: ALL 12 Specialized AI Agents Joined Live!
  const allAgentsRow = [
    { img: assets.emblems.strategy, name: 'Aurelia', dept: 'Strategy', color: WHITE },
    { img: assets.emblems.product, name: 'Kael', dept: 'Product', color: WHITE },
    { img: assets.emblems.research, name: 'Vega', dept: 'Research', color: WHITE },
    { img: assets.emblems.webdev, name: 'Altair', dept: 'Web Dev', color: WHITE },
    { img: assets.emblems.sales, name: 'Orion', dept: 'Sales', color: EMERALD },
    { img: assets.emblems.marketing, name: 'Lyra', dept: 'Marketing', color: EMERALD },
    { img: assets.emblems.finance, name: 'Solis', dept: 'Finance', color: EMERALD },
    { img: assets.emblems.operations, name: 'Nexus', dept: 'Ops', color: EMERALD },
    { img: assets.emblems.support, name: 'Mira', dept: 'Support', color: EMERALD },
    { img: assets.emblems.cipher, name: 'Cipher', dept: 'Edge AI', color: SKY },
    { img: assets.emblems.aegis, name: 'Aegis', dept: 'Incidents', color: SKY },
    { img: assets.emblems.veritas, name: 'Veritas', dept: 'Audit', color: SKY },
  ];
  const mW = 0.91;
  const mGap = 0.062;
  allAgentsRow.forEach((ag, idx) => {
    const ax = 0.86 + idx * (mW + mGap);
    const ay = 4.94;
    drawCard(pdf, ax, ay, mW, 0.98, {
      fill: BG,
      border: ag.color,
      radius: 0.07,
      lineWidth: 0.012,
      opacity: 0.78,
    });
    setFillColor(pdf, EMERALD);
    pdf.circle(ax + mW - 0.1, ay + 0.1, 0.036, 'F');
    pdf.addImage(ag.img, 'PNG', ax + mW / 2 - 0.24, ay + 0.12, 0.48, 0.48, undefined, 'FAST');
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(7.4);
    setTextColor(pdf, WHITE);
    pdf.text(ag.name, ax + mW / 2, ay + 0.74, { align: 'center' });
    pdf.setFont('courier', 'normal');
    pdf.setFontSize(6.2);
    setTextColor(pdf, ag.color);
    pdf.text(ag.dept, ax + mW / 2, ay + 0.89, { align: 'center' });
  });

  // Bottom Meeting Controls Dock
  drawCard(pdf, 0.86, 6.08, 11.61, 0.48, { fill: '#02040a', border: BORDER, radius: 0.08, lineWidth: 0.012, opacity: 0.86 });
  [
    { label: 'MIC ON', color: EMERALD },
    { label: 'CAM HD', color: SKY_LIGHT },
    { label: 'AI VOICE ON', color: SKY },
    { label: 'ALL AGENTS LIVE', color: WHITE },
    { label: 'SCREEN SHARE', color: WHITE },
    { label: 'RECORD CALL', color: ROSE },
    { label: 'TRANSCRIPT', color: AMBER },
  ].forEach((ctrl, idx) => {
    const cx = 1.04 + idx * 1.62;
    drawCard(pdf, cx, 6.18, 1.5, 0.28, { fill: '#0f172a', border: ctrl.color, radius: 0.05, lineWidth: 0.01, opacity: 1 });
    pdf.setFont('courier', 'bold');
    pdf.setFontSize(7.2);
    setTextColor(pdf, ctrl.color);
    pdf.text(ctrl.label, cx + 0.75, 6.35, { align: 'center' });
  });

  addFooter(pdf, state.companyName, 12);

  const safeName = state.companyName.replace(/[^a-z0-9]+/gi, '_').replace(/^_|_$/g, '') || 'Cadence';
  pdf.save(`${safeName}_Cadence_Cosmic_Deck.pdf`);
}
