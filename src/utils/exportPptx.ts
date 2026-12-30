import PptxGenJS from 'pptxgenjs';
import { SecurityAgentId, WorkspaceState } from '../types';
import {
  createSlideBackdropDataUrl,
  LoadedCosmicAssets,
  loadAllCosmicAssets,
  renderDiamondTitleDataUrl,
} from './pptVisuals';

const BG = '02040A';
const CARD = '090E1A';
const CARD_SEC = '071929';
const WHITE = 'FFFFFF';
const TEXT = 'EEF4FC';
const MUTED = 'B0C0D4';
const SKY = '38BDF8';
const SKY_LIGHT = 'BAE6FD';
const EMERALD = '34D399';
const AMBER = 'FBBF24';
const ROSE = 'FB7185';
const BORDER = '475569';

const DIAMOND_GLOW: PptxGenJS.ShadowProps = {
  type: 'outer',
  color: 'FFFFFF',
  blur: 10,
  offset: 0,
  angle: 0,
  opacity: 0.65,
};

function applyBackdrop(
  slide: PptxGenJS.Slide,
  assets: LoadedCosmicAssets,
  variant: 'heroMoon' | 'planetRight' | 'moonCorner' | 'nebulaClean' | 'closingMoon',
  seed: number,
) {
  slide.background = { color: BG };
  const dataUrl = createSlideBackdropDataUrl(assets, { variant, seed });
  if (dataUrl) {
    slide.addImage({
      data: dataUrl,
      x: 0,
      y: 0,
      w: 13.333,
      h: 7.5,
    });
  }
}

function addHeader(
  slide: PptxGenJS.Slide,
  eyebrow: string,
  title: string,
  subtitle?: string,
) {
  slide.addShape('rect', {
    x: 0.6,
    y: 0.34,
    w: 12.1,
    h: 0.02,
    fill: { color: '64748B', transparency: 30 },
  });
  slide.addText(eyebrow.toUpperCase(), {
    x: 0.6,
    y: 0.44,
    w: 9.0,
    h: 0.26,
    fontFace: 'Consolas',
    fontSize: 9.5,
    bold: true,
    color: SKY_LIGHT,
  });
  const titlePng = renderDiamondTitleDataUrl(title, {
    widthPx: 1850,
    heightPx: 108,
    fontSizePx: 54,
    align: 'left',
    style: 'boldCursive',
  });
  if (titlePng) {
    slide.addImage({
      data: titlePng,
      x: 0.44,
      y: 0.62,
      w: 11.9,
      h: 0.7,
    });
  } else {
    slide.addText(title, {
      x: 0.6,
      y: 0.7,
      w: 11.9,
      h: 0.56,
      fontFace: 'Georgia',
      italic: true,
      bold: true,
      fontSize: 28,
      color: WHITE,
      shadow: DIAMOND_GLOW,
    });
  }
  if (subtitle) {
    slide.addText(subtitle, {
      x: 0.6,
      y: 1.26,
      w: 10.6,
      h: 0.34,
      fontFace: 'Calibri',
      fontSize: 11.5,
      color: TEXT,
    });
  }
}

function addFooter(slide: PptxGenJS.Slide, companyName: string, pageNum: number, total: number) {
  slide.addShape('rect', {
    x: 0.6,
    y: 6.96,
    w: 12.1,
    h: 0.015,
    fill: { color: '475569', transparency: 40 },
  });
  slide.addText(`${companyName}  ·  Cadence AI Business Intelligence & Secure Edge AI`, {
    x: 0.6,
    y: 7.03,
    w: 9.5,
    h: 0.26,
    fontFace: 'Calibri',
    fontSize: 8.5,
    color: MUTED,
  });
  slide.addText(`${pageNum} / ${total}`, {
    x: 11.4,
    y: 7.03,
    w: 1.3,
    h: 0.26,
    align: 'right',
    fontFace: 'Consolas',
    fontSize: 9,
    bold: true,
    color: WHITE,
  });
}

export async function generateCadenceDeck(state: WorkspaceState): Promise<void> {
  const assets = await loadAllCosmicAssets();

  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_WIDE'; // 13.333 x 7.5 in
  pptx.author = state.companyName;
  pptx.company = state.companyName;
  pptx.title = `${state.companyName} — Cadence AI & Secure Edge AI Deck`;
  pptx.subject = 'AI Business Intelligence, Startup Intelligence & PS-06 Secure Edge AI';

  const TOTAL = 13;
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
   * SLIDE 1 — CINEMATIC CRYSTAL MOON HERO
   * ------------------------------------------------------------------ */
  {
    const s = pptx.addSlide();
    applyBackdrop(s, assets, 'heroMoon', 101);

    // Glowing Command Core emblem above eyebrow
    s.addImage({
      data: assets.emblems.core,
      x: 0.78,
      y: 0.85,
      w: 0.92,
      h: 0.92,
    });

    s.addText('CADENCE  ·  DIAMOND EDITION DECK', {
      x: 1.82,
      y: 1.15,
      w: 6.5,
      h: 0.32,
      fontFace: 'Consolas',
      fontSize: 11,
      bold: true,
      color: SKY_LIGHT,
    });

    const heroTitlePng = renderDiamondTitleDataUrl(
      'AI Business Intelligence\n& Secure Edge AI',
      {
        widthPx: 1620,
        heightPx: 380,
        fontSizePx: 122,
        align: 'left',
        style: 'cursive',
      },
    );
    if (heroTitlePng) {
      s.addImage({
        data: heroTitlePng,
        x: 0.62,
        y: 1.88,
        w: 7.9,
        h: 1.95,
      });
    } else {
      s.addText('AI Business Intelligence\n& Secure Edge AI', {
        x: 0.82,
        y: 2.02,
        w: 7.7,
        h: 1.85,
        fontFace: 'Georgia',
        italic: true,
        bold: true,
        fontSize: 46,
        color: WHITE,
        shadow: DIAMOND_GLOW,
      });
    }

    s.addText(
      'Real-employee AI agents guided by your AI CEO & COO — giving startups clear direction, accelerating sales & finance, and securing industrial OT/IT data.',
      {
        x: 0.82,
        y: 4.02,
        w: 7.1,
        h: 0.9,
        fontFace: 'Calibri',
        fontSize: 14.5,
        color: TEXT,
      },
    );

    const pillars = [
      { label: '01 · Startups', sym: assets.emblems.strategy, border: WHITE },
      { label: '02 · Entrepreneurs', sym: assets.emblems.sales, border: EMERALD },
      { label: '03 · Industry Security', sym: assets.emblems.sentinel, border: SKY },
    ];
    pillars.forEach((p, idx) => {
      const px = 0.82 + idx * 2.52;
      s.addShape('roundRect', {
        x: px,
        y: 5.18,
        w: 2.38,
        h: 0.62,
        rectRadius: 0.08,
        fill: { color: CARD, transparency: 15 },
        line: { color: p.border, width: 1.1 },
      });
      s.addImage({
        data: p.sym,
        x: px + 0.12,
        y: 5.25,
        w: 0.46,
        h: 0.46,
      });
      s.addText(p.label, {
        x: px + 0.62,
        y: 5.18,
        w: 1.66,
        h: 0.62,
        valign: 'middle',
        fontFace: 'Calibri',
        bold: true,
        fontSize: 10.5,
        color: WHITE,
      });
    });

    s.addText(
      `${state.companyName}   ·   ${new Date().toLocaleDateString()}   ·   ${modeLabel}`,
      {
        x: 0.82,
        y: 6.24,
        w: 8.0,
        h: 0.3,
        fontFace: 'Consolas',
        fontSize: 9.5,
        color: MUTED,
      },
    );
    addFooter(s, state.companyName, 1, TOTAL);
  }

  /* ------------------------------------------------------------------
   * SLIDE 2 — PROBLEM & UNIFIED VISION (WITH REAL RINGED PLANET)
   * ------------------------------------------------------------------ */
  {
    const s = pptx.addSlide();
    applyBackdrop(s, assets, 'planetRight', 202);
    addHeader(
      s,
      '01 · Problem & Vision',
      'Why Founders & Industries Need One Unified OS',
      'Turning raw ideas into execution, automating growth workflows, and protecting industrial OT/IT data under one roof.',
    );

    const cards = [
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

    cards.forEach((c, i) => {
      const x = 0.6 + i * 4.13;
      s.addShape('roundRect', {
        x,
        y: 1.92,
        w: 3.85,
        h: 4.55,
        rectRadius: 0.1,
        fill: { color: c.bg, transparency: 34 },
        line: { color: c.accent, width: 1.2 },
      });
      s.addImage({ data: c.sym, x: x + 0.25, y: 2.14, w: 0.68, h: 0.68 });
      s.addText(`STAGE ${c.num}`, {
        x: x + 1.05,
        y: 2.34,
        w: 2.5,
        h: 0.28,
        fontFace: 'Consolas',
        fontSize: 10.5,
        bold: true,
        color: c.accent,
      });
      s.addText(c.title, {
        x: x + 0.25,
        y: 2.94,
        w: 3.35,
        h: 0.48,
        fontFace: 'Georgia',
        italic: true,
        bold: true,
        fontSize: 19,
        color: WHITE,
        shadow: DIAMOND_GLOW,
      });
      s.addText('CHALLENGE', {
        x: x + 0.25,
        y: 3.56,
        w: 3.35,
        h: 0.24,
        fontFace: 'Consolas',
        fontSize: 9,
        bold: true,
        color: AMBER,
      });
      s.addText(c.problem, {
        x: x + 0.25,
        y: 3.82,
        w: 3.35,
        h: 1.05,
        fontFace: 'Calibri',
        fontSize: 11.2,
        color: TEXT,
      });
      s.addText('CADENCE SOLUTION', {
        x: x + 0.25,
        y: 4.98,
        w: 3.35,
        h: 0.24,
        fontFace: 'Consolas',
        fontSize: 9,
        bold: true,
        color: EMERALD,
      });
      s.addText(c.solution, {
        x: x + 0.25,
        y: 5.24,
        w: 3.35,
        h: 1.05,
        fontFace: 'Calibri',
        fontSize: 11.2,
        color: WHITE,
      });
    });

    addFooter(s, state.companyName, 2, TOTAL);
  }

  /* ------------------------------------------------------------------
   * SLIDE 3 — THREE STARTING COLUMNS (WITH REAL CEO/COO PORTRAITS & SYMBOLS)
   * ------------------------------------------------------------------ */
  {
    const s = pptx.addSlide();
    applyBackdrop(s, assets, 'nebulaClean', 303);
    addHeader(
      s,
      '02 · Three Core Pillars',
      'Startups, Entrepreneurs & Industry Cybersecurity',
      'Realistic portraits anchor the AI CEO & AI COO — all specialized departments operate via glowing diamond AI emblems.',
    );

    const cols = [
      {
        tag: '01 · STARTUPS',
        title: 'Start with Direction',
        lead: 'Elena Vance · AI CEO',
        portrait: assets.ceoPortraitUrl,
        sym: assets.emblems.strategy,
        border: WHITE,
        accent: WHITE,
        bg: CARD,
        kpi1: ['Roadmap', `${startupProgress}%`],
        kpi2: ['Milestones', `${completedMilestones}/${state.startupMilestones.length}`],
        agents: [
          { img: assets.emblems.strategy, name: 'Aurelia · Strategy' },
          { img: assets.emblems.product, name: 'Kael · Product' },
          { img: assets.emblems.research, name: 'Vega · Research' },
          { img: assets.emblems.webdev, name: 'Altair · Web Dev' },
        ],
      },
      {
        tag: '02 · ENTREPRENEURS',
        title: 'Handle Data & Growth',
        lead: 'Tomas Lind · AI COO',
        portrait: assets.cooPortraitUrl,
        sym: assets.emblems.sales,
        border: EMERALD,
        accent: EMERALD,
        bg: CARD,
        kpi1: ['Active Tasks', `${openTasks}`],
        kpi2: ['Pipeline', '3.4×'],
        agents: [
          { img: assets.emblems.sales, name: 'Orion · Sales' },
          { img: assets.emblems.marketing, name: 'Lyra · Marketing' },
          { img: assets.emblems.finance, name: 'Solis · Finance' },
          { img: assets.emblems.operations, name: 'Nexus · Operations' },
        ],
      },
      {
        tag: '03 · INDUSTRY SECURITY',
        title: 'Secure Industrial Data',
        lead: 'OT/IT Edge AI & Shield',
        portrait: null,
        sym: assets.emblems.sentinel,
        border: SKY,
        accent: SKY,
        bg: CARD_SEC,
        kpi1: ['Protected Nodes', `${state.devices.length}`],
        kpi2: ['Open Alerts', `${openAlerts}`],
        agents: [
          { img: assets.emblems.sentinel, name: 'Sentinel · Shield' },
          { img: assets.emblems.cipher, name: 'Cipher · Edge AI' },
          { img: assets.emblems.aegis, name: 'Aegis · Incidents' },
          { img: assets.emblems.veritas, name: 'Veritas · Audit' },
        ],
      },
    ];

    cols.forEach((col, i) => {
      const x = 0.6 + i * 4.13;
      s.addShape('roundRect', {
        x,
        y: 1.88,
        w: 3.85,
        h: 4.82,
        rectRadius: 0.1,
        fill: { color: col.bg, transparency: 34 },
        line: { color: col.border, width: 1.3 },
      });

      if (col.portrait) {
        s.addImage({
          data: col.portrait,
          x: x + 0.03,
          y: 1.91,
          w: 3.79,
          h: 2.02,
        });
      } else {
        s.addShape('rect', {
          x: x + 0.03,
          y: 1.91,
          w: 3.79,
          h: 2.02,
          fill: { color: '071F33' },
        });
        s.addImage({
          data: col.sym,
          x: x + 1.28,
          y: 2.0,
          w: 1.28,
          h: 1.28,
        });
      }

      s.addText(col.tag, {
        x: x + 0.22,
        y: 3.12,
        w: 3.4,
        h: 0.24,
        fontFace: 'Consolas',
        bold: true,
        fontSize: 9.5,
        color: col.accent,
      });
      s.addText(col.title, {
        x: x + 0.22,
        y: 3.33,
        w: 3.4,
        h: 0.36,
        fontFace: 'Georgia',
        italic: true,
        bold: true,
        fontSize: 18,
        color: WHITE,
        shadow: DIAMOND_GLOW,
      });
      s.addText(col.lead, {
        x: x + 0.22,
        y: 3.66,
        w: 3.4,
        h: 0.24,
        fontFace: 'Calibri',
        fontSize: 10.5,
        color: TEXT,
      });

      // 2 KPI tiles
      [col.kpi1, col.kpi2].forEach(([label, val], k) => {
        const kx = x + 0.22 + k * 1.74;
        s.addShape('roundRect', {
          x: kx,
          y: 4.08,
          w: 1.65,
          h: 0.72,
          rectRadius: 0.06,
          fill: { color: BG, transparency: 10 },
          line: { color: BORDER, width: 0.9 },
        });
        s.addText(label, {
          x: kx + 0.1,
          y: 4.14,
          w: 1.45,
          h: 0.2,
          fontFace: 'Calibri',
          fontSize: 8.8,
          color: MUTED,
        });
        s.addText(val, {
          x: kx + 0.1,
          y: 4.35,
          w: 1.45,
          h: 0.36,
          fontFace: 'Consolas',
          bold: true,
          fontSize: 16,
          color: col.accent,
        });
      });

      // 2x2 glowing emblem chips
      col.agents.forEach((ag, j) => {
        const ac = j % 2;
        const ar = Math.floor(j / 2);
        const ax = x + 0.22 + ac * 1.74;
        const ay = 4.98 + ar * 0.76;
        s.addShape('roundRect', {
          x: ax,
          y: ay,
          w: 1.65,
          h: 0.64,
          rectRadius: 0.06,
          fill: { color: BG, transparency: 12 },
          line: { color: col.border, width: 0.7, transparency: 35 },
        });
        s.addImage({
          data: ag.img,
          x: ax + 0.07,
          y: ay + 0.09,
          w: 0.44,
          h: 0.44,
        });
        s.addText(ag.name.replace(' · ', '\n'), {
          x: ax + 0.54,
          y: ay + 0.06,
          w: 1.06,
          h: 0.52,
          valign: 'middle',
          fontFace: 'Calibri',
          fontSize: 8.8,
          bold: true,
          color: WHITE,
        });
      });
    });

    addFooter(s, state.companyName, 3, TOTAL);
  }

  /* ------------------------------------------------------------------
   * SLIDE 4 — STARTUP INTELLIGENCE HIGHLIGHTS (NEW!)
   * ------------------------------------------------------------------ */
  {
    const s = pptx.addSlide();
    applyBackdrop(s, assets, 'moonCorner', 404);
    addHeader(
      s,
      '03 · Startup Intelligence Highlights',
      'Turning Raw Ideas into Structured Launch Execution',
      `Live milestone progress: ${completedMilestones} of ${state.startupMilestones.length} milestones complete (${startupProgress}%).`,
    );

    // Progress bar card
    s.addShape('roundRect', {
      x: 0.6,
      y: 1.88,
      w: 12.1,
      h: 0.92,
      rectRadius: 0.08,
      fill: { color: CARD, transparency: 32 },
      line: { color: WHITE, width: 1.0 },
    });
    s.addText('VENTURE LAUNCH READINESS', {
      x: 0.85,
      y: 2.02,
      w: 4.5,
      h: 0.24,
      fontFace: 'Consolas',
      fontSize: 9.5,
      bold: true,
      color: SKY_LIGHT,
    });
    s.addText(`${startupProgress}% Complete`, {
      x: 9.9,
      y: 2.0,
      w: 2.5,
      h: 0.3,
      align: 'right',
      fontFace: 'Consolas',
      fontSize: 13,
      bold: true,
      color: WHITE,
    });
    s.addShape('roundRect', {
      x: 0.85,
      y: 2.38,
      w: 11.6,
      h: 0.24,
      rectRadius: 0.08,
      fill: { color: '1E293B' },
    });
    s.addShape('roundRect', {
      x: 0.85,
      y: 2.38,
      w: Math.max(0.4, (11.6 * startupProgress) / 100),
      h: 0.24,
      rectRadius: 0.08,
      fill: { color: SKY },
    });

    // Left: Launch Phases Checklist (live milestones grouped)
    s.addShape('roundRect', {
      x: 0.6,
      y: 3.02,
      w: 6.8,
      h: 3.65,
      rectRadius: 0.1,
      fill: { color: CARD, transparency: 32 },
      line: { color: BORDER, width: 1.1 },
    });
    s.addText('Active Startup Milestones', {
      x: 0.85,
      y: 3.18,
      w: 6.2,
      h: 0.38,
      fontFace: 'Georgia',
      italic: true,
      bold: true,
      fontSize: 18,
      color: WHITE,
      shadow: DIAMOND_GLOW,
    });

    const visibleMilestones = state.startupMilestones.slice(0, 6);
    visibleMilestones.forEach((m, i) => {
      const my = 3.68 + i * 0.48;
      s.addShape('roundRect', {
        x: 0.85,
        y: my,
        w: 6.3,
        h: 0.39,
        rectRadius: 0.05,
        fill: { color: m.done ? '06281F' : '0E1525' },
        line: { color: m.done ? EMERALD : '334155', width: 0.8 },
      });
      s.addText(`${m.done ? '✓' : '○'}  [${m.phase}]  ${m.title}`, {
        x: 1.0,
        y: my,
        w: 5.95,
        h: 0.39,
        valign: 'middle',
        fontFace: 'Calibri',
        fontSize: 10.2,
        color: m.done ? EMERALD : TEXT,
      });
    });

    // Right: Strategic Goals + Startup Agents Strip
    s.addShape('roundRect', {
      x: 7.65,
      y: 3.02,
      w: 5.05,
      h: 3.65,
      rectRadius: 0.1,
      fill: { color: CARD_SEC, transparency: 32 },
      line: { color: SKY, width: 1.1 },
    });
    s.addText('Strategic Goals & Guidance', {
      x: 7.9,
      y: 3.18,
      w: 4.5,
      h: 0.38,
      fontFace: 'Georgia',
      italic: true,
      bold: true,
      fontSize: 18,
      color: WHITE,
      shadow: DIAMOND_GLOW,
    });
    state.businessGoals.slice(0, 3).forEach((goal, i) => {
      s.addText(`0${i + 1}.  ${goal}`, {
        x: 7.9,
        y: 3.68 + i * 0.62,
        w: 4.55,
        h: 0.56,
        fontFace: 'Calibri',
        fontSize: 10.5,
        color: TEXT,
      });
    });

    // Startup Intelligence Employee Symbol Row
    const startupEmblems = [
      { img: assets.emblems.strategy, label: 'Aurelia' },
      { img: assets.emblems.product, label: 'Kael' },
      { img: assets.emblems.research, label: 'Vega' },
      { img: assets.emblems.webdev, label: 'Altair' },
    ];
    startupEmblems.forEach((item, idx) => {
      const ix = 7.9 + idx * 1.16;
      s.addImage({ data: item.img, x: ix + 0.12, y: 5.64, w: 0.62, h: 0.62 });
      s.addText(item.label, {
        x: ix,
        y: 6.26,
        w: 0.88,
        h: 0.25,
        align: 'center',
        fontFace: 'Consolas',
        fontSize: 8.5,
        bold: true,
        color: WHITE,
      });
    });

    addFooter(s, state.companyName, 4, TOTAL);
  }

  /* ------------------------------------------------------------------
   * SLIDE 5 — 9 SPECIALIZED AI EMPLOYEE AGENTS (GLOWING 3×3 SYMBOL GRID!)
   * ------------------------------------------------------------------ */
  {
    const s = pptx.addSlide();
    applyBackdrop(s, assets, 'nebulaClean', 505);
    addHeader(
      s,
      '04 · AI Workforce',
      'Nine Specialized AI Employees with Diamond Symbols',
      `Live totals: ${totalCompletedTasks} completed tasks across 9 divisions · ${openTasks} active deliverables in queue.`,
    );

    state.agents.slice(0, 9).forEach((agent, idx) => {
      const col = idx % 3;
      const row = Math.floor(idx / 3);
      const x = 0.6 + col * 4.13;
      const y = 1.9 + row * 1.62;
      const isGrowth =
        agent.id === 'sales' ||
        agent.id === 'marketing' ||
        agent.id === 'finance' ||
        agent.id === 'operations' ||
        agent.id === 'support';

      s.addShape('roundRect', {
        x,
        y,
        w: 3.85,
        h: 1.4,
        rectRadius: 0.09,
        fill: { color: CARD, transparency: 34 },
        line: { color: isGrowth ? EMERALD : WHITE, width: 1.0, transparency: 20 },
      });
      s.addImage({
        data: assets.emblems[agent.id],
        x: x + 0.16,
        y: y + 0.22,
        w: 0.92,
        h: 0.92,
      });
      s.addText(agent.department, {
        x: x + 1.18,
        y: y + 0.16,
        w: 2.52,
        h: 0.3,
        fontFace: 'Georgia',
        italic: true,
        bold: true,
        fontSize: 13.5,
        color: WHITE,
      });
      s.addText(`${agent.name}  ·  ${agent.role}`, {
        x: x + 1.18,
        y: y + 0.45,
        w: 2.52,
        h: 0.24,
        fontFace: 'Calibri',
        fontSize: 9.8,
        color: TEXT,
      });
      s.addText(`${agent.status.toUpperCase()}  ·  ${agent.tasksCompleted} done`, {
        x: x + 1.18,
        y: y + 0.72,
        w: 2.52,
        h: 0.22,
        fontFace: 'Consolas',
        bold: true,
        fontSize: 8.8,
        color: agent.status === 'Executing' || agent.status === 'Active' ? EMERALD : AMBER,
      });
      s.addText(`${agent.outputMetricLabel}: ${agent.outputMetricValue}`, {
        x: x + 1.18,
        y: y + 0.98,
        w: 2.52,
        h: 0.26,
        fontFace: 'Calibri',
        bold: true,
        fontSize: 10,
        color: SKY_LIGHT,
      });
    });

    addFooter(s, state.companyName, 5, TOTAL);
  }

  /* ------------------------------------------------------------------
   * SLIDE 6 — VISUAL AI AGENTS ROADMAP DIAGRAM (GLOWING EMBLEMS + WIRES)
   * ------------------------------------------------------------------ */
  {
    const s = pptx.addSlide();
    applyBackdrop(s, assets, 'moonCorner', 606);
    addHeader(
      s,
      '05 · Visual Architecture',
      'AI Agents Roadmap Diagram',
      'Command flow from AI CEO & AI COO through the Command Core into all three employee lanes and real-world outcomes.',
    );

    // Tier 1 Executives
    s.addShape('roundRect', { x: 1.0, y: 1.82, w: 3.7, h: 0.95, rectRadius: 0.08, fill: { color: CARD, transparency: 32 }, line: { color: WHITE, width: 1.3 } });
    s.addText('Elena Vance · AI CEO\nStartup Direction & Strategy', {
      x: 1.1, y: 1.82, w: 3.5, h: 0.95, align: 'center', valign: 'middle', fontFace: 'Georgia', italic: true, bold: true, fontSize: 13.5, color: WHITE, shadow: DIAMOND_GLOW,
    });

    s.addImage({ data: assets.emblems.core, x: 6.1, y: 1.72, w: 1.12, h: 1.12 });

    s.addShape('roundRect', { x: 8.6, y: 1.82, w: 3.7, h: 0.95, rectRadius: 0.08, fill: { color: CARD, transparency: 32 }, line: { color: EMERALD, width: 1.3 } });
    s.addText('Tomas Lind · AI COO\nEmployee Agents & Execution', {
      x: 8.7, y: 1.82, w: 3.5, h: 0.95, align: 'center', valign: 'middle', fontFace: 'Georgia', italic: true, bold: true, fontSize: 13.5, color: WHITE, shadow: DIAMOND_GLOW,
    });

    s.addShape('line', { x: 4.7, y: 2.28, w: 1.4, h: 0, line: { color: WHITE, width: 1.4, dashType: 'dash' } });
    s.addShape('line', { x: 7.22, y: 2.28, w: 1.38, h: 0, line: { color: EMERALD, width: 1.4, dashType: 'dash' } });

    s.addShape('line', { x: 6.66, y: 2.82, w: 0, h: 0.28, line: { color: SKY, width: 1.5 } });
    s.addShape('line', { x: 2.52, y: 3.1, w: 8.28, h: 0, line: { color: SKY, width: 1.5, dashType: 'dash' } });
    [2.52, 6.66, 10.8].forEach((lx) => {
      s.addShape('line', { x: lx, y: 3.1, w: 0, h: 0.28, line: { color: SKY, width: 1.5 } });
    });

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
      s.addShape('roundRect', {
        x, y: 3.38, w: 3.6, h: 2.38, rectRadius: 0.09, fill: { color: lane.bg, transparency: 34 }, line: { color: lane.color, width: 1.25 },
      });
      s.addText(lane.title, {
        x: x + 0.18, y: 3.5, w: 3.24, h: 0.25, fontFace: 'Consolas', bold: true, fontSize: 9.5, color: lane.color,
      });

      lane.agents.forEach((ag, j) => {
        const ay = 3.82 + j * 0.45;
        s.addImage({ data: ag.img, x: x + 0.2, y: ay, w: 0.36, h: 0.36 });
        s.addText(ag.txt, {
          x: x + 0.66, y: ay, w: 2.75, h: 0.36, valign: 'middle', fontFace: 'Calibri', bold: true, fontSize: 10.5, color: WHITE,
        });
      });

      s.addShape('line', { x: x + 1.8, y: 5.76, w: 0, h: 0.26, line: { color: lane.color, width: 1.3, dashType: 'dash' } });
      s.addShape('roundRect', {
        x, y: 6.02, w: 3.6, h: 0.56, rectRadius: 0.08, fill: { color: '0F172A' }, line: { color: lane.color, width: 1.1 },
      });
      s.addText(lane.outcome, {
        x, y: 6.02, w: 3.6, h: 0.56, align: 'center', valign: 'middle', fontFace: 'Georgia', italic: true, bold: true, fontSize: 11.8, color: WHITE,
      });
    });

    addFooter(s, state.companyName, 6, TOTAL);
  }

  /* ------------------------------------------------------------------
   * SLIDE 7 — HOW SECURITY AI AGENTS PROTECT YOUR DATA (4 GLOWING CARDS)
   * ------------------------------------------------------------------ */
  {
    const s = pptx.addSlide();
    applyBackdrop(s, assets, 'planetRight', 707);
    addHeader(
      s,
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
      const x = 0.6 + col * 6.18;
      const y = 1.9 + row * 2.4;
      s.addShape('roundRect', {
        x, y, w: 5.92, h: 2.15, rectRadius: 0.1, fill: { color: CARD_SEC, transparency: 32 }, line: { color: c.accent, width: 1.2 },
      });
      s.addImage({ data: assets.emblems[c.id], x: x + 0.24, y: y + 0.28, w: 1.0, h: 1.0 });
      s.addText(c.name, {
        x: x + 1.4, y: y + 0.2, w: 4.25, h: 0.34, fontFace: 'Georgia', italic: true, bold: true, fontSize: 19, color: WHITE, shadow: DIAMOND_GLOW,
      });
      s.addText(c.role.toUpperCase(), {
        x: x + 1.4, y: y + 0.54, w: 4.25, h: 0.22, fontFace: 'Consolas', bold: true, fontSize: 8.8, color: c.accent,
      });
      s.addText(`Data Secured: ${c.dataProtected}`, {
        x: x + 1.4, y: y + 0.82, w: 4.25, h: 0.44, fontFace: 'Calibri', bold: true, fontSize: 10.2, color: WHITE,
      });
      s.addText(c.how, {
        x: x + 1.4, y: y + 1.28, w: 4.25, h: 0.72, fontFace: 'Calibri', fontSize: 9.8, color: TEXT,
      });
    });

    addFooter(s, state.companyName, 7, TOTAL);
  }

  /* ------------------------------------------------------------------
   * SLIDE 8 — PS-06 SECURE EDGE AI ENGINE
   * ------------------------------------------------------------------ */
  {
    const s = pptx.addSlide();
    applyBackdrop(s, assets, 'nebulaClean', 808);
    addHeader(
      s,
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
      const y = 1.95 + row * 1.56;
      s.addShape('roundRect', {
        x, y, w: 3.85, h: 1.32, rectRadius: 0.08, fill: { color: CARD_SEC, transparency: 34 }, line: { color: SKY, width: 0.95, transparency: 25 },
      });
      s.addText(`0${idx + 1}`, {
        x: x + 0.22, y: y + 0.16, w: 0.8, h: 0.22, fontFace: 'Consolas', bold: true, fontSize: 9, color: SKY,
      });
      s.addText(title, {
        x: x + 0.22, y: y + 0.36, w: 3.4, h: 0.32, fontFace: 'Georgia', italic: true, bold: true, fontSize: 15, color: WHITE,
      });
      s.addText(desc, {
        x: x + 0.22, y: y + 0.7, w: 3.4, h: 0.5, fontFace: 'Calibri', fontSize: 10.6, color: TEXT,
      });
    });

    s.addShape('roundRect', {
      x: 0.6, y: 5.25, w: 12.1, h: 1.15, rectRadius: 0.08, fill: { color: '0F172A', transparency: 12 }, line: { color: AMBER, width: 1.15 },
    });
    s.addText('TRANSPARENCY & DEPLOYMENT NOTE', {
      x: 0.88, y: 5.4, w: 11.5, h: 0.24, fontFace: 'Consolas', bold: true, fontSize: 9.5, color: AMBER,
    });
    s.addText(
      `Current mode: ${modeLabel}. Runs a local server-side TypeScript Isolation Forest (48 trees, z-score deviation reasons) with a ready-to-deploy Python FastAPI + Scikit-learn microservice (edge-ai/) connectable to real collectors via EDGE_AI_URL.`,
      {
        x: 0.88, y: 5.68, w: 11.5, h: 0.56, fontFace: 'Calibri', fontSize: 11, color: WHITE,
      },
    );

    addFooter(s, state.companyName, 8, TOTAL);
  }

  /* ------------------------------------------------------------------
   * SLIDE 9 — TWO HIGH-IMPACT NATIVE EDITABLE CYBERSECURITY GRAPHS
   * ------------------------------------------------------------------ */
  {
    const s = pptx.addSlide();
    applyBackdrop(s, assets, 'planetRight', 909);
    addHeader(
      s,
      '08 · Executive Telemetry Charts',
      'Industrial Cybersecurity Analytics & Radar Trends',
      `Live editable charts from ${state.companyName} · Avg Anomaly: ${avgAnomaly}/100 · High-Risk Nodes (≥70): ${highRiskNodes} · Readiness: ${readinessScore}%.`,
    );

    // Chart 1 (Left): Unified Security · Finance · Marketing Power Index
    s.addShape('roundRect', {
      x: 0.6, y: 1.85, w: 6.1, h: 4.7, rectRadius: 0.1, fill: { color: CARD, transparency: 32 }, line: { color: SKY, width: 1.15, transparency: 15 },
    });
    s.addText('Unified Security · Finance · Marketing Index', {
      x: 0.85, y: 2.0, w: 5.6, h: 0.34, fontFace: 'Georgia', italic: true, bold: true, fontSize: 15, color: WHITE, shadow: DIAMOND_GLOW,
    });

    const marketingScore = Math.min(98, 62 + Math.round(state.agents.find((a) => a.id === 'marketing')?.velocityScore ?? 82) * 0.3);
    const financeScore = Math.min(96, 58 + Math.round(state.agents.find((a) => a.id === 'finance')?.capabilityScore ?? 88) * 0.32);

    s.addChart(
      'line',
      [
        {
          name: 'Security Posture %',
          labels: ['W1', 'W2', 'W3', 'W4', 'W5', 'Now'],
          values: [78, 82, 76, 86, 89, Math.max(58, Math.round(readinessScore * 0.65 + (100 - avgAnomaly) * 0.35))],
        },
        {
          name: 'Marketing & Sales %',
          labels: ['W1', 'W2', 'W3', 'W4', 'W5', 'Now'],
          values: [54, 61, 67, 73, 81, Math.round(marketingScore)],
        },
        {
          name: 'Finance Health %',
          labels: ['W1', 'W2', 'W3', 'W4', 'W5', 'Now'],
          values: [68, 70, 74, 77, 83, Math.round(financeScore)],
        },
        {
          name: 'Anomaly Pressure',
          labels: ['W1', 'W2', 'W3', 'W4', 'W5', 'Now'],
          values: [26, 22, 39, 31, 24, Math.min(95, avgAnomaly + openAlerts * 5)],
        },
      ],
      {
        x: 0.72,
        y: 2.4,
        w: 5.85,
        h: 3.95,
        chartColors: [SKY, EMERALD, AMBER, ROSE],
        showTitle: false,
        showLegend: true,
        legendPos: 'b',
        legendColor: TEXT,
        legendFontSize: 8.2,
        lineSmooth: true,
        lineSize: 2.6,
        valAxisMinVal: 0,
        valAxisMaxVal: 105,
        catAxisLabelColor: TEXT,
        catAxisLabelFontSize: 9,
        valAxisLabelColor: MUTED,
        valAxisLabelFontSize: 8.5,
        valGridLine: { color: '334155', size: 0.75 },
        catGridLine: { style: 'none' },
      },
    );

    // Chart 2 (Right): Multi-Series Threat Stream & Edge Confidence Line Chart
    s.addShape('roundRect', {
      x: 6.75, y: 1.85, w: 5.95, h: 4.7, rectRadius: 0.1, fill: { color: CARD_SEC, transparency: 34 }, line: { color: EMERALD, width: 1.0, transparency: 25 },
    });
    s.addText('Threat Stream & Model Confidence Trend', {
      x: 7.0, y: 2.0, w: 5.4, h: 0.34, fontFace: 'Georgia', italic: true, bold: true, fontSize: 15, color: WHITE,
    });

    const spikeFactor = Math.max(1, openAlerts);
    s.addChart(
      'line',
      [
        {
          name: 'Verified Traffic',
          labels: ['00:00', '04:00', '08:00', '12:00', '16:00', '20:00', 'Now'],
          values: [88, 92, 81, 76, 84, 90, Math.max(45, 100 - Math.round(avgAnomaly * 0.45))],
        },
        {
          name: 'Flagged Anomalies',
          labels: ['00:00', '04:00', '08:00', '12:00', '16:00', '20:00', 'Now'],
          values: [12, 8, 24 + Math.min(22, spikeFactor * 4), 36 + Math.min(34, spikeFactor * 6), 28 + Math.min(26, spikeFactor * 5), 18 + Math.min(18, spikeFactor * 3), Math.min(95, Math.max(14, avgAnomaly + openAlerts * 6))],
        },
        {
          name: 'Edge Confidence %',
          labels: ['00:00', '04:00', '08:00', '12:00', '16:00', '20:00', 'Now'],
          values: [94, 96, 91, 89, 93, 95, Math.max(82, 98 - highRiskNodes * 3)],
        },
      ],
      {
        x: 6.87,
        y: 2.4,
        w: 5.7,
        h: 3.95,
        chartColors: [SKY, AMBER, EMERALD],
        showTitle: false,
        showLegend: true,
        legendPos: 'b',
        legendColor: TEXT,
        legendFontSize: 8.5,
        lineSmooth: true,
        lineSize: 2.5,
        valAxisMinVal: 0,
        valAxisMaxVal: 105,
        catAxisLabelColor: TEXT,
        catAxisLabelFontSize: 8.5,
        valAxisLabelColor: MUTED,
        valAxisLabelFontSize: 8.5,
        valGridLine: { color: '334155', size: 0.75 },
        catGridLine: { style: 'none' },
      },
    );

    addFooter(s, state.companyName, 9, TOTAL);
  }

  /* ------------------------------------------------------------------
   * SLIDE 10 — VOICE & VIDEO CONFERENCE ROOM (OWNER × AI AGENTS)
   * ------------------------------------------------------------------ */
  {
    const s = pptx.addSlide();
    applyBackdrop(s, assets, 'nebulaClean', 1005);
    addHeader(
      s,
      '09 · Voice & Video Conference Room',
      'Live Video Conference: Owner × AI Agents',
      'Meet face-to-face with your AI CEO, AI COO & Security Lead — discuss strategy, sales, and cyber alerts over voice and video.',
    );

    // 2×2 Live Video Conference Tiles on the left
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
        name: `${state.userRole}`,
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

      s.addShape('roundRect', {
        x: tx,
        y: ty,
        w: tileW,
        h: tileH,
        rectRadius: 0.1,
        fill: { color: tile.portrait ? BG : '061626', transparency: 8 },
        line: { color: tile.border, width: tile.speaking ? 1.8 : 1.15 },
      });

      if (tile.portrait) {
        s.addImage({
          data: tile.portrait,
          x: tx + 0.03,
          y: ty + 0.03,
          w: tileW - 0.06,
          h: tileH - 0.06,
        });
      } else if (tile.emblem) {
        s.addImage({
          data: tile.emblem,
          x: tx + tileW / 2 - 0.56,
          y: ty + 0.24,
          w: 1.12,
          h: 1.12,
        });
      }

      // Badge top-left
      s.addShape('roundRect', {
        x: tx + 0.12,
        y: ty + 0.12,
        w: 1.24,
        h: 0.24,
        rectRadius: 0.05,
        fill: { color: '02040A', transparency: 15 },
        line: { color: tile.badgeColor, width: 0.8 },
      });
      s.addText(`●  ${tile.badge}`, {
        x: tx + 0.16,
        y: ty + 0.12,
        w: 1.16,
        h: 0.24,
        valign: 'middle',
        fontFace: 'Consolas',
        bold: true,
        fontSize: 7.5,
        color: tile.badgeColor,
      });

      // Bottom speaker nameplate strip
      s.addShape('roundRect', {
        x: tx + 0.08,
        y: ty + tileH - 0.5,
        w: tileW - 0.16,
        h: 0.42,
        rectRadius: 0.06,
        fill: { color: '02040A', transparency: 18 },
      });
      s.addText(tile.name, {
        x: tx + 0.18,
        y: ty + tileH - 0.48,
        w: 2.55,
        h: 0.22,
        fontFace: 'Georgia',
        italic: true,
        bold: true,
        fontSize: 10.5,
        color: WHITE,
      });
      s.addText(tile.role, {
        x: tx + 0.18,
        y: ty + tileH - 0.28,
        w: 2.55,
        h: 0.18,
        fontFace: 'Calibri',
        fontSize: 8.2,
        color: MUTED,
      });

      // Animated-style speaking equalizer bars
      if (tile.speaking) {
        const barHeights = [0.09, 0.19, 0.13, 0.23, 0.11];
        barHeights.forEach((bh, bIdx) => {
          s.addShape('roundRect', {
            x: tx + tileW - 0.52 + bIdx * 0.075,
            y: ty + tileH - 0.29 - bh / 2,
            w: 0.045,
            h: bh,
            rectRadius: 0.02,
            fill: { color: tile.badgeColor },
          });
        });
      }
    });

    // Sleek Call Control Bar beneath the 2×2 video grid
    s.addShape('roundRect', {
      x: gridX,
      y: 6.1,
      w: tileW * 2 + gapX,
      h: 0.52,
      rectRadius: 0.08,
      fill: { color: CARD, transparency: 10 },
      line: { color: BORDER, width: 1.0 },
    });
    const callControls = [
      { label: 'MIC ON', color: EMERALD },
      { label: 'CAM HD', color: SKY_LIGHT },
      { label: 'SHARE SCREEN', color: WHITE },
      { label: 'RECORD', color: ROSE },
      { label: 'TRANSCRIPT', color: AMBER },
    ];
    callControls.forEach((ctrl, idx) => {
      const cx = gridX + 0.16 + idx * 1.46;
      s.addShape('roundRect', {
        x: cx,
        y: 6.21,
        w: 1.32,
        h: 0.3,
        rectRadius: 0.05,
        fill: { color: '0F172A' },
        line: { color: ctrl.color, width: 0.85 },
      });
      s.addText(ctrl.label, {
        x: cx,
        y: 6.21,
        w: 1.32,
        h: 0.3,
        align: 'center',
        valign: 'middle',
        fontFace: 'Consolas',
        bold: true,
        fontSize: 7.8,
        color: ctrl.color,
      });
    });

    // Right Panel 1: Voice & Video Capabilities
    s.addShape('roundRect', {
      x: 8.38,
      y: 1.92,
      w: 4.32,
      h: 2.86,
      rectRadius: 0.1,
      fill: { color: CARD_SEC, transparency: 32 },
      line: { color: SKY, width: 1.15 },
    });
    s.addText('Voice & Video Capabilities', {
      x: 8.62,
      y: 2.08,
      w: 3.85,
      h: 0.34,
      fontFace: 'Georgia',
      italic: true,
      bold: true,
      fontSize: 16,
      color: WHITE,
      shadow: DIAMOND_GLOW,
    });
    const callFeatures = [
      { img: assets.emblems.core, title: 'Owner × AI Board Calls', desc: 'Join live meetings with CEO, COO & leads.' },
      { img: assets.emblems.sales, title: 'Real-Time Voice Q&A', desc: 'Discuss revenue, launches & next steps aloud.' },
      { img: assets.emblems.strategy, title: 'Instant Action Capture', desc: 'Turn decisions directly into queued agent tasks.' },
      { img: assets.emblems.sentinel, title: 'Unified Security Sync', desc: 'Review live OT/IT alerts inside the same call.' },
    ];
    callFeatures.forEach((feat, idx) => {
      const fy = 2.52 + idx * 0.54;
      s.addImage({ data: feat.img, x: 8.62, y: fy, w: 0.42, h: 0.42 });
      s.addText(feat.title, {
        x: 9.14,
        y: fy - 0.02,
        w: 3.35,
        h: 0.22,
        fontFace: 'Calibri',
        bold: true,
        fontSize: 10.2,
        color: WHITE,
      });
      s.addText(feat.desc, {
        x: 9.14,
        y: fy + 0.19,
        w: 3.35,
        h: 0.22,
        fontFace: 'Calibri',
        fontSize: 8.8,
        color: TEXT,
      });
    });

    // Right Panel 2: Latest Executive Briefing Transcript
    s.addShape('roundRect', {
      x: 8.38,
      y: 4.96,
      w: 4.32,
      h: 1.66,
      rectRadius: 0.1,
      fill: { color: CARD, transparency: 32 },
      line: { color: WHITE, width: 0.95, transparency: 25 },
    });
    s.addText('Latest Briefing Snapshot', {
      x: 8.62,
      y: 5.08,
      w: 3.85,
      h: 0.28,
      fontFace: 'Consolas',
      bold: true,
      fontSize: 9,
      color: SKY_LIGHT,
    });
    const recentMsgs = state.briefingMessages.slice(-2);
    recentMsgs.forEach((m, idx) => {
      const my = 5.4 + idx * 0.56;
      const snippet = m.text.length > 82 ? `${m.text.slice(0, 79)}…` : m.text;
      s.addText(`${m.speaker} (${m.role}):`, {
        x: 8.62,
        y: my,
        w: 3.85,
        h: 0.18,
        fontFace: 'Calibri',
        bold: true,
        fontSize: 8.5,
        color: idx === recentMsgs.length - 1 ? EMERALD : AMBER,
      });
      s.addText(snippet, {
        x: 8.62,
        y: my + 0.17,
        w: 3.85,
        h: 0.34,
        fontFace: 'Calibri',
        fontSize: 8.4,
        color: TEXT,
      });
    });

    addFooter(s, state.companyName, 10, TOTAL);
  }

  /* ------------------------------------------------------------------
   * SLIDE 11 — DIRECT WORK ASSIGNMENT & DAILY STANDUP VIDEO CALLS
   * ------------------------------------------------------------------ */
  {
    const s = pptx.addSlide();
    applyBackdrop(s, assets, 'moonCorner', 1055);
    addHeader(
      s,
      '10 · Execution Loop & Daily Meetings',
      'Assign Work Directly & Review Progress on Video Call',
      'After giving direction for your brand, assign real jobs straight to AI employees — like building your website or driving global sales — then review today’s work on a live video call.',
    );

    const execSteps = [
      {
        tag: 'STEP 01 · OWNER DIRECTS',
        sym: assets.emblems.core,
        title: 'Set Brand & Mission',
        desc: 'Give direction once — e.g., build an eco / global brand, launch product, and hit growth targets.',
        color: AMBER,
      },
      {
        tag: 'STEP 02 · BUILD WEBSITE',
        sym: assets.emblems.webdev,
        title: 'Direct Web Dev & Product',
        desc: 'Assign Altair (Web Dev) & Kael (Product) directly: "Build my brand website & launch pages."',
        color: WHITE,
      },
      {
        tag: 'STEP 03 · GLOBAL SALES',
        sym: assets.emblems.sales,
        title: 'Run Sales & Marketing',
        desc: 'Assign Orion (Sales) & Lyra (Marketing): "Run global campaigns, outreach & revenue pipeline."',
        color: EMERALD,
      },
      {
        tag: 'STEP 04 · VIDEO MEETING',
        sym: assets.emblems.sentinel,
        title: 'Daily Standup Call',
        desc: 'Join a live voice & video call to ask "What did you do today?", approve work & check security.',
        color: SKY,
      },
    ];

    execSteps.forEach((st, idx) => {
      const x = 0.6 + idx * 3.08;
      s.addShape('roundRect', {
        x,
        y: 1.9,
        w: 2.86,
        h: 2.28,
        rectRadius: 0.1,
        fill: { color: CARD, transparency: 32 },
        line: { color: st.color, width: 1.25 },
      });
      s.addImage({ data: st.sym, x: x + 0.18, y: 2.08, w: 0.58, h: 0.58 });
      s.addText(st.tag, {
        x: x + 0.84,
        y: 2.24,
        w: 1.88,
        h: 0.24,
        fontFace: 'Consolas',
        bold: true,
        fontSize: 7.4,
        color: st.color,
      });
      s.addText(st.title, {
        x: x + 0.18,
        y: 2.78,
        w: 2.5,
        h: 0.34,
        fontFace: 'Georgia',
        italic: true,
        bold: true,
        fontSize: 13.5,
        color: WHITE,
        shadow: DIAMOND_GLOW,
      });
      s.addText(st.desc, {
        x: x + 0.18,
        y: 3.16,
        w: 2.5,
        h: 0.88,
        fontFace: 'Calibri',
        fontSize: 9.8,
        color: TEXT,
      });
      if (idx < 3) {
        s.addText('→', {
          x: x + 2.86,
          y: 2.82,
          w: 0.22,
          h: 0.42,
          align: 'center',
          fontFace: 'Calibri',
          bold: true,
          fontSize: 16,
          color: WHITE,
        });
      }
    });

    // Bottom Left: Live Assigned Tasks Queue from Workspace
    s.addShape('roundRect', {
      x: 0.6,
      y: 4.38,
      w: 6.45,
      h: 2.34,
      rectRadius: 0.1,
      fill: { color: CARD, transparency: 32 },
      line: { color: EMERALD, width: 1.15 },
    });
    s.addText('Live Tasks Assigned to AI Employees', {
      x: 0.85,
      y: 4.52,
      w: 5.95,
      h: 0.3,
      fontFace: 'Georgia',
      italic: true,
      bold: true,
      fontSize: 14.5,
      color: WHITE,
      shadow: DIAMOND_GLOW,
    });

    const liveTasks = state.tasks.slice(0, 4);
    liveTasks.forEach((task, i) => {
      const ty = 4.9 + i * 0.42;
      const agent = state.agents.find((a) => a.id === task.agentId);
      const badgeColor =
        task.status === 'Completed' ? EMERALD : task.priority === 'Critical' ? ROSE : SKY_LIGHT;
      s.addShape('roundRect', {
        x: 0.85,
        y: ty,
        w: 5.95,
        h: 0.34,
        rectRadius: 0.05,
        fill: { color: '0B1324', transparency: 20 },
        line: { color: '334155', width: 0.7 },
      });
      const shortTitle = task.title.length > 44 ? `${task.title.slice(0, 41)}…` : task.title;
      s.addText(`${agent ? agent.name : task.agentId}:  ${shortTitle}`, {
        x: 0.98,
        y: ty,
        w: 4.35,
        h: 0.34,
        valign: 'middle',
        fontFace: 'Calibri',
        fontSize: 9.2,
        color: TEXT,
      });
      s.addText(task.status.toUpperCase(), {
        x: 5.38,
        y: ty,
        w: 1.32,
        h: 0.34,
        align: 'right',
        valign: 'middle',
        fontFace: 'Consolas',
        bold: true,
        fontSize: 7.5,
        color: badgeColor,
      });
    });

    // Bottom Right: Today's Standup Video Call Agenda
    s.addShape('roundRect', {
      x: 7.28,
      y: 4.38,
      w: 5.45,
      h: 2.34,
      rectRadius: 0.1,
      fill: { color: CARD_SEC, transparency: 32 },
      line: { color: SKY, width: 1.15 },
    });
    s.addText("Inside Today's Owner × AI Video Call", {
      x: 7.53,
      y: 4.52,
      w: 4.95,
      h: 0.3,
      fontFace: 'Georgia',
      italic: true,
      bold: true,
      fontSize: 14.5,
      color: WHITE,
      shadow: DIAMOND_GLOW,
    });
    const agendaItems = [
      ['01', 'Ask every AI employee: "What did you complete today?"', WHITE],
      ['02', 'Review brand website builds, product & marketing progress', EMERALD],
      ['03', 'Approve finished tasks & assign tomorrow’s global sales goals', AMBER],
      ['04', 'Verify OT/IT data security alerts live with Sentinel & Cipher', SKY_LIGHT],
    ];
    agendaItems.forEach(([num, text, color], idx) => {
      const ay = 4.92 + idx * 0.41;
      s.addText(num, {
        x: 7.53,
        y: ay,
        w: 0.36,
        h: 0.3,
        valign: 'middle',
        fontFace: 'Consolas',
        bold: true,
        fontSize: 9.5,
        color,
      });
      s.addText(text, {
        x: 7.9,
        y: ay,
        w: 4.6,
        h: 0.3,
        valign: 'middle',
        fontFace: 'Calibri',
        fontSize: 9.8,
        color: TEXT,
      });
    });

    addFooter(s, state.companyName, 11, TOTAL);
  }

  /* ------------------------------------------------------------------
   * SLIDE 12 — 4-STEP ROADMAP & BUSINESS RECOVERY
   * ------------------------------------------------------------------ */
  {
    const s = pptx.addSlide();
    applyBackdrop(s, assets, 'nebulaClean', 1010);
    addHeader(
      s,
      '11 · Execution & Continuity',
      'Four-Step Working Roadmap & Recovery Readiness',
      'A concise flow keeping startups, entrepreneurs, and industrial defenders aligned from launch through incident recovery.',
    );

    const steps = [
      ['STEP 01', assets.emblems.strategy, 'Startup Direction', 'Turn ideas into validated milestones with AI CEO & COO.', WHITE],
      ['STEP 02', assets.emblems.sales, 'Grow Sales & Revenue', 'Sales, Marketing & Finance agents drive growth & margins.', EMERALD],
      ['STEP 03', assets.emblems.cipher, 'Secure Industrial Data', 'Edge AI detects anomalies & shields OT/IT traffic.', SKY],
      ['STEP 04', assets.emblems.aegis, 'Recover & Scale', 'Incident playbooks & Briefing Room keep teams resilient.', AMBER],
    ];

    steps.forEach(([tag, img, title, desc, color], idx) => {
      const x = 0.6 + idx * 3.08;
      s.addShape('roundRect', {
        x, y: 2.02, w: 2.86, h: 3.1, rectRadius: 0.1, fill: { color: CARD, transparency: 34 }, line: { color, width: 1.2 },
      });
      s.addImage({ data: img, x: x + 0.22, y: 2.22, w: 0.66, h: 0.66 });
      s.addText(tag, {
        x: x + 0.98, y: 2.42, w: 1.65, h: 0.26, fontFace: 'Consolas', bold: true, fontSize: 10, color,
      });
      s.addText(title, {
        x: x + 0.22, y: 3.05, w: 2.42, h: 0.62, fontFace: 'Georgia', italic: true, bold: true, fontSize: 17.5, color: WHITE, shadow: DIAMOND_GLOW,
      });
      s.addText(desc, {
        x: x + 0.22, y: 3.76, w: 2.42, h: 1.1, fontFace: 'Calibri', fontSize: 11, color: TEXT,
      });
      if (idx < 3) {
        s.addText('→', {
          x: x + 2.86, y: 3.35, w: 0.22, h: 0.45, align: 'center', fontFace: 'Calibri', bold: true, fontSize: 16, color: WHITE,
        });
      }
    });

    const summaryStats = [
      ['Recovery Playbooks', `${state.recoveryPlans.length}`, EMERALD],
      ['Quarantine Items', `${state.quarantine.length}`, SKY],
      ['Isolated Devices', `${isolatedDevices}`, AMBER],
      ['Active Incidents', `${openIncidents}`, openIncidents > 0 ? ROSE : EMERALD],
    ];
    summaryStats.forEach(([label, val, color], idx) => {
      const x = 0.6 + idx * 3.08;
      s.addShape('roundRect', {
        x, y: 5.45, w: 2.86, h: 0.96, rectRadius: 0.08, fill: { color: CARD_SEC, transparency: 34 }, line: { color: BORDER, width: 1 },
      });
      s.addText(label, {
        x: x + 0.22, y: 5.58, w: 2.4, h: 0.22, fontFace: 'Calibri', fontSize: 9.5, color: MUTED,
      });
      s.addText(val, {
        x: x + 0.22, y: 5.82, w: 2.4, h: 0.44, fontFace: 'Consolas', bold: true, fontSize: 22, color,
      });
    });

    addFooter(s, state.companyName, 12, TOTAL);
  }

  /* ------------------------------------------------------------------
   * SLIDE 13 — CLOSING FINALE + ALL-AGENTS & OWNER ONLINE VIDEO MEETING
   * ------------------------------------------------------------------ */
  {
    const s = pptx.addSlide();
    applyBackdrop(s, assets, 'closingMoon', 1111);

    // Signature Closing Finale Header (preserved in full!)
    s.addImage({
      data: assets.emblems.core,
      x: 6.27,
      y: 0.34,
      w: 0.78,
      h: 0.78,
    });

    s.addText('THANK YOU   ·   ALL-AGENTS ONLINE VOICE & VIDEO MEETING', {
      x: 1.0,
      y: 1.14,
      w: 11.33,
      h: 0.28,
      align: 'center',
      fontFace: 'Consolas',
      bold: true,
      fontSize: 10.5,
      color: SKY_LIGHT,
    });

    const closingTitlePng = renderDiamondTitleDataUrl(`${state.companyName}`, {
      widthPx: 1800,
      heightPx: 170,
      fontSizePx: 108,
      align: 'center',
      style: 'cursive',
    });
    if (closingTitlePng) {
      s.addImage({
        data: closingTitlePng,
        x: 1.15,
        y: 1.38,
        w: 11.03,
        h: 0.96,
      });
    } else {
      s.addText(`${state.companyName}`, {
        x: 1.0,
        y: 1.44,
        w: 11.33,
        h: 0.85,
        align: 'center',
        fontFace: 'Georgia',
        italic: true,
        bold: true,
        fontSize: 42,
        color: WHITE,
        shadow: DIAMOND_GLOW,
      });
    }

    s.addText('Start with Direction   ·   Grow Sales with AI Employees   ·   Secure Industrial Data', {
      x: 1.0,
      y: 2.34,
      w: 11.33,
      h: 0.34,
      align: 'center',
      fontFace: 'Calibri',
      bold: true,
      fontSize: 13,
      color: TEXT,
    });

    // Live All-Agents & Owner Online Voice & Video Meeting Panel
    s.addShape('roundRect', {
      x: 0.6,
      y: 2.8,
      w: 12.13,
      h: 3.92,
      rectRadius: 0.12,
      fill: { color: CARD, transparency: 34 },
      line: { color: SKY, width: 1.3 },
    });

    // Meeting Header Bar
    s.addShape('roundRect', {
      x: 0.86,
      y: 2.94,
      w: 0.12,
      h: 0.12,
      rectRadius: 0.06,
      fill: { color: EMERALD },
    });
    s.addText('ONLINE MEETING ROOM  ·  OWNER & ALL AI AGENTS LIVE VOICE & VIDEO CALLS', {
      x: 1.06,
      y: 2.88,
      w: 7.6,
      h: 0.24,
      fontFace: 'Consolas',
      bold: true,
      fontSize: 9.2,
      color: WHITE,
    });
    s.addText('16 JOINED  ·  VOICE SYNTHESIS & VIDEO ACTIVE', {
      x: 8.4,
      y: 2.88,
      w: 4.05,
      h: 0.24,
      align: 'right',
      fontFace: 'Consolas',
      bold: true,
      fontSize: 8.6,
      color: EMERALD,
    });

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
      s.addShape('roundRect', {
        x: tx,
        y: ty,
        w: fW,
        h: fH,
        rectRadius: 0.08,
        fill: { color: t.portrait ? BG : '061626', transparency: 12 },
        line: { color: t.color, width: 1.45 },
      });
      if (t.portrait) {
        s.addImage({
          data: t.portrait,
          x: tx + 0.03,
          y: ty + 0.03,
          w: fW - 0.06,
          h: fH - 0.06,
        });
      } else if (t.emblem) {
        s.addImage({
          data: t.emblem,
          x: tx + fW / 2 - 0.44,
          y: ty + 0.22,
          w: 0.88,
          h: 0.88,
        });
      }
      // Badge
      s.addShape('roundRect', {
        x: tx + 0.09,
        y: ty + 0.09,
        w: 1.3,
        h: 0.21,
        rectRadius: 0.04,
        fill: { color: '02040A', transparency: 18 },
        line: { color: t.color, width: 0.7 },
      });
      s.addText(`● ${t.badge}`, {
        x: tx + 0.13,
        y: ty + 0.09,
        w: 1.22,
        h: 0.21,
        valign: 'middle',
        fontFace: 'Consolas',
        bold: true,
        fontSize: 6.8,
        color: t.color,
      });
      // Nameplate
      s.addShape('roundRect', {
        x: tx + 0.06,
        y: ty + fH - 0.44,
        w: fW - 0.12,
        h: 0.38,
        rectRadius: 0.05,
        fill: { color: '02040A', transparency: 20 },
      });
      s.addText(t.name, {
        x: tx + 0.14,
        y: ty + fH - 0.42,
        w: 1.98,
        h: 0.19,
        fontFace: 'Georgia',
        italic: true,
        bold: true,
        fontSize: 9.2,
        color: WHITE,
      });
      s.addText(t.role, {
        x: tx + 0.14,
        y: ty + fH - 0.24,
        w: 1.98,
        h: 0.16,
        fontFace: 'Calibri',
        fontSize: 7.4,
        color: MUTED,
      });
      // Equalizer voice wave bars
      if (t.speaking) {
        [0.07, 0.15, 0.1, 0.18, 0.08].forEach((bh, bIdx) => {
          s.addShape('roundRect', {
            x: tx + fW - 0.4 + bIdx * 0.06,
            y: ty + fH - 0.25 - bh / 2,
            w: 0.036,
            h: bh,
            rectRadius: 0.015,
            fill: { color: t.color },
          });
        });
      }
    });

    // Row 2: ALL 12 Specialized AI Agents Joined Live in the Online Meeting!
    const allAgentsRow: { img: string; name: string; dept: string; color: string }[] = [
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
      s.addShape('roundRect', {
        x: ax,
        y: ay,
        w: mW,
        h: 0.98,
        rectRadius: 0.07,
        fill: { color: BG, transparency: 20 },
        line: { color: ag.color, width: 0.85 },
      });
      // Tiny active voice green dot
      s.addShape('roundRect', {
        x: ax + mW - 0.14,
        y: ay + 0.07,
        w: 0.075,
        h: 0.075,
        rectRadius: 0.04,
        fill: { color: EMERALD },
      });
      s.addImage({
        data: ag.img,
        x: ax + mW / 2 - 0.24,
        y: ay + 0.12,
        w: 0.48,
        h: 0.48,
      });
      s.addText(ag.name, {
        x: ax + 0.02,
        y: ay + 0.61,
        w: mW - 0.04,
        h: 0.17,
        align: 'center',
        fontFace: 'Calibri',
        bold: true,
        fontSize: 7.4,
        color: WHITE,
      });
      s.addText(ag.dept, {
        x: ax + 0.02,
        y: ay + 0.77,
        w: mW - 0.04,
        h: 0.16,
        align: 'center',
        fontFace: 'Consolas',
        fontSize: 6.2,
        color: ag.color,
      });
    });

    // Bottom Meeting Controls Dock
    s.addShape('roundRect', {
      x: 0.86,
      y: 6.08,
      w: 11.61,
      h: 0.48,
      rectRadius: 0.08,
      fill: { color: '02040A', transparency: 14 },
      line: { color: BORDER, width: 0.9 },
    });
    const finalControls = [
      { label: 'MIC ON', color: EMERALD },
      { label: 'CAM HD', color: SKY_LIGHT },
      { label: 'AI VOICE ON', color: SKY },
      { label: 'ALL AGENTS LIVE', color: WHITE },
      { label: 'SCREEN SHARE', color: WHITE },
      { label: 'RECORD CALL', color: ROSE },
      { label: 'TRANSCRIPT', color: AMBER },
    ];
    finalControls.forEach((ctrl, idx) => {
      const cx = 1.04 + idx * 1.62;
      s.addShape('roundRect', {
        x: cx,
        y: 6.18,
        w: 1.5,
        h: 0.28,
        rectRadius: 0.05,
        fill: { color: '0F172A' },
        line: { color: ctrl.color, width: 0.8 },
      });
      s.addText(ctrl.label, {
        x: cx,
        y: 6.18,
        w: 1.5,
        h: 0.28,
        align: 'center',
        valign: 'middle',
        fontFace: 'Consolas',
        bold: true,
        fontSize: 7.4,
        color: ctrl.color,
      });
    });

    addFooter(s, state.companyName, 13, TOTAL);
  }

  const safeName = state.companyName.replace(/[^a-z0-9]+/gi, '_').replace(/^_|_$/g, '') || 'Cadence';
  await pptx.writeFile({ fileName: `${safeName}_Cadence_Cosmic_Deck.pptx` });
}
