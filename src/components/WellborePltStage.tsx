import { useEffect, useMemo, useRef, useState } from 'react';
import { Activity, AlertTriangle, Pause, Play } from 'lucide-react';
import {
  samplePltAtDepth,
  type OperatingPointResult,
  type PltProfileResult,
  type ReservoirLayer,
} from '../physics/commingled';
import type { Locale, Translations } from '../i18n/translations';

interface WellborePltStageProps {
  layers: ReservoirLayer[];
  operating: OperatingPointResult;
  pltProfile: PltProfileResult;
  toolDepthFt: number;
  onChangeToolDepth: (depthFt: number) => void;
  t: Translations;
  locale: Locale;
  dataShow: boolean;
}

interface FlowParticle {
  x: number;
  y: number;
  phase: 'oil' | 'water';
  mode: 'wellbore' | 'entering' | 'injecting';
  layerIdx: number;
  life: number;
  speedJitter: number;
  side: -1 | 1;
}

// Coordinate geometry for the synchronized Wellbore + 2-Track PLT Blueprint (strictly LTR)
const VIEW_H = 520;
const TOP_PAD = 72; // space for wellhead schematic
const BOT_PAD = 24;
const DEPTH_SPAN_PX = VIEW_H - TOP_PAD - BOT_PAD;

const WELL_W = 292;
const CASING_CX = 136;
const CASING_HALF_W = 26;
const CEMENT_HALF_W = 37;

const LOG_W = 248;
const DEPTH_COL_W = 46;
const TRACK1_X = DEPTH_COL_W + 4;
const TRACK1_W = 104;
const TRACK2_X = TRACK1_X + TRACK1_W + 8;
const TRACK2_W = 82;

export function WellborePltStage({
  layers,
  operating,
  pltProfile,
  toolDepthFt,
  onChangeToolDepth,
  t,
  locale,
  dataShow,
}: WellborePltStageProps) {
  const [autoScan, setAutoScan] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [spinnerAngleDeg, setSpinnerAngleDeg] = useState(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const svgColumnRef = useRef<HTMLDivElement | null>(null);
  const toolDepthRef = useRef(toolDepthFt);
  toolDepthRef.current = toolDepthFt;

  const autoScanDirRef = useRef<1 | -1>(1);

  const { minDepthFt, maxDepthFt } = pltProfile;
  const depthToY = (d: number) =>
    TOP_PAD + ((d - minDepthFt) / Math.max(1, maxDepthFt - minDepthFt)) * DEPTH_SPAN_PX;
  const yToDepth = (y: number) => {
    const clamped = Math.max(TOP_PAD, Math.min(TOP_PAD + DEPTH_SPAN_PX, y));
    const frac = (clamped - TOP_PAD) / DEPTH_SPAN_PX;
    return minDepthFt + frac * (maxDepthFt - minDepthFt);
  };

  const liveToolSample = useMemo(
    () => samplePltAtDepth(pltProfile, toolDepthFt),
    [pltProfile, toolDepthFt]
  );

  // Sync Refs for 60fps Canvas + Spinner Animation Loop without restarting effect every frame
  const physicsRef = useRef({ layers, operating, pltProfile });
  physicsRef.current = { layers, operating, pltProfile };

  const autoScanRef = useRef(autoScan);
  autoScanRef.current = autoScan;
  const onChangeDepthRef = useRef(onChangeToolDepth);
  onChangeDepthRef.current = onChangeToolDepth;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = WELL_W * dpr;
    canvas.height = VIEW_H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const PARTICLE_COUNT = 130;
    const particles: FlowParticle[] = [];

    const spawnParticle = (initial = false): FlowParticle => {
      const { layers: curLayers, operating: curOp, pltProfile: curPlt } = physicsRef.current;
      const producingIndices = curOp.layers
        .map((l, idx) => ({ idx, rate: l.rate }))
        .filter((item) => item.rate > 0.5);

      const dToY = (d: number) =>
        TOP_PAD +
        ((d - curPlt.minDepthFt) / Math.max(1, curPlt.maxDepthFt - curPlt.minDepthFt)) *
          DEPTH_SPAN_PX;

      if (producingIndices.length === 0) {
        // Pure surface injection or static
        const y = initial
          ? TOP_PAD + Math.random() * DEPTH_SPAN_PX
          : TOP_PAD + 4 + Math.random() * 20;
        return {
          x: CASING_CX + (Math.random() - 0.5) * (CASING_HALF_W * 1.5),
          y,
          phase: 'water',
          mode: 'wellbore',
          layerIdx: 0,
          life: 0.4 + Math.random() * 0.6,
          speedJitter: 0.8 + Math.random() * 0.4,
          side: Math.random() < 0.5 ? -1 : 1,
        };
      }

      const totalPos = producingIndices.reduce((s, item) => s + item.rate, 0);
      let pick = Math.random() * totalPos;
      let chosenIdx = producingIndices[0].idx;
      for (const item of producingIndices) {
        pick -= item.rate;
        if (pick <= 0) {
          chosenIdx = item.idx;
          break;
        }
      }

      const layer = curLayers[chosenIdx];
      const yTop = dToY(layer.topDepthFt);
      const yBot = dToY(layer.bottomDepthFt);
      const side: -1 | 1 = Math.random() < 0.5 ? -1 : 1;

      if (initial && Math.random() < 0.65) {
        return {
          x: CASING_CX + (Math.random() - 0.5) * (CASING_HALF_W * 1.45),
          y: TOP_PAD + Math.random() * (DEPTH_SPAN_PX * 0.9),
          phase: layer.phase,
          mode: 'wellbore',
          layerIdx: chosenIdx,
          life: 0.3 + Math.random() * 0.7,
          speedJitter: 0.8 + Math.random() * 0.45,
          side,
        };
      }

      return {
        x: CASING_CX + side * (CEMENT_HALF_W + 18 + Math.random() * 44),
        y: yTop + Math.random() * Math.max(8, yBot - yTop),
        phase: layer.phase,
        mode: 'entering',
        layerIdx: chosenIdx,
        life: 1.0,
        speedJitter: 0.85 + Math.random() * 0.35,
        side,
      };
    };

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      particles.push(spawnParticle(true));
    }

    let rafId = 0;
    let lastTime = performance.now();
    let localAngle = 0;
    let frameCounter = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.004, (now - lastTime) / 1000));
      lastTime = now;

      const { layers: curLayers, operating: curOp, pltProfile: curPlt } = physicsRef.current;
      const spanDepth = Math.max(1, curPlt.maxDepthFt - curPlt.minDepthFt);
      const dToY = (d: number) =>
        TOP_PAD + ((d - curPlt.minDepthFt) / spanDepth) * DEPTH_SPAN_PX;
      const yToD = (y: number) =>
        curPlt.minDepthFt + ((y - TOP_PAD) / DEPTH_SPAN_PX) * spanDepth;

      // Auto-scan PLT depth sweep
      if (autoScanRef.current && !prefersReduced) {
        const speedFtPerSec = spanDepth * 0.17;
        let nextD = toolDepthRef.current + autoScanDirRef.current * speedFtPerSec * dt;
        if (nextD >= curPlt.maxDepthFt - 15) {
          nextD = curPlt.maxDepthFt - 15;
          autoScanDirRef.current = -1;
        } else if (nextD <= curPlt.minDepthFt + 15) {
          nextD = curPlt.minDepthFt + 15;
          autoScanDirRef.current = 1;
        }
        toolDepthRef.current = nextD;
        if (frameCounter % 2 === 0) {
          onChangeDepthRef.current(Math.round(nextD));
        }
      }

      // Update PLT impeller rotation angle from live RPS
      const toolSample = samplePltAtDepth(curPlt, toolDepthRef.current);
      if (!prefersReduced && Math.abs(toolSample.spinnerRps) > 0.02) {
        // Scale angular speed so direction and relative magnitude are immediately legible
        const degPerSec = Math.max(-520, Math.min(520, toolSample.spinnerRps * 68));
        localAngle = (localAngle + degPerSec * dt) % 360;
        if (frameCounter % 2 === 0) {
          setSpinnerAngleDeg(localAngle);
        }
      }

      // Draw Canvas Particles
      ctx.clearRect(0, 0, WELL_W, VIEW_H);

      const injectingLayers = curOp.layers
        .map((lr, idx) => ({
          idx,
          rate: lr.rate,
          yTop: dToY(curLayers[idx].topDepthFt),
          yBot: dToY(curLayers[idx].bottomDepthFt),
        }))
        .filter((l) => l.rate < -0.5);

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const depth = yToD(p.y);
        const sample = samplePltAtDepth(curPlt, depth);
        const normFlow = sample.qCumulative / Math.max(20, curPlt.maxAbsFlow);

        if (!prefersReduced) {
          if (p.mode === 'entering') {
            const targetLayer = curOp.layers[p.layerIdx];
            if (!targetLayer || targetLayer.rate <= 0.5) {
              particles[i] = spawnParticle(false);
              continue;
            }
            const enterSpeed = (28 + Math.min(70, Math.abs(targetLayer.rate) * (curPlt.maxAbsFlow < 200 ? 0.65 : 0.03))) * p.speedJitter;
            p.x -= p.side * enterSpeed * dt;
            if (Math.abs(p.x - CASING_CX) <= CASING_HALF_W - 6) {
              p.mode = 'wellbore';
              p.x = CASING_CX + p.side * (CASING_HALF_W - 7 - Math.random() * 8);
            }
          } else if (p.mode === 'injecting') {
            const inj = injectingLayers.find((l) => l.idx === p.layerIdx);
            const injSpeed = (34 + Math.min(80, Math.abs(inj?.rate ?? 40) * (curPlt.maxAbsFlow < 200 ? 0.7 : 0.04))) * p.speedJitter;
            p.x += p.side * injSpeed * dt;
            p.life -= dt * 0.9;
            if (Math.abs(p.x - CASING_CX) > CEMENT_HALF_W + 64 || p.life <= 0) {
              particles[i] = spawnParticle(false);
              continue;
            }
          } else {
            // Wellbore axial motion: +Q moves UP (-y), -Q moves DOWN (+y)
            const vy = -Math.sign(sample.qCumulative) * (16 + Math.abs(normFlow) * 115) * p.speedJitter;
            if (Math.abs(sample.qCumulative) < 0.5) {
              p.y += (Math.random() - 0.5) * 4 * dt;
              p.life -= dt * 0.35;
            } else {
              p.y += vy * dt;
            }

            // Gentle radial drift inside casing
            const drift = (CASING_CX - p.x) * 0.6 + (Math.random() - 0.5) * 18;
            p.x += drift * dt;
            p.x = Math.max(
              CASING_CX - CASING_HALF_W + 4,
              Math.min(CASING_CX + CASING_HALF_W - 4, p.x)
            );

            // Check if particle enters a thief/injecting perforation interval
            for (const inj of injectingLayers) {
              if (p.y >= inj.yTop && p.y <= inj.yBot) {
                const captureProb = Math.min(0.18, dt * 3.8);
                if (Math.random() < captureProb) {
                  p.mode = 'injecting';
                  p.layerIdx = inj.idx;
                  p.side = Math.random() < 0.5 ? -1 : 1;
                  p.life = 1.0;
                  break;
                }
              }
            }

            // Respawn if exiting top wellhead or bottom sump
            if (p.y < TOP_PAD - 14 || p.y > VIEW_H - BOT_PAD + 4 || p.life <= 0) {
              particles[i] = spawnParticle(false);
              continue;
            }
          }
        }

        // Render particle droplet with crisp vector stroke/fill
        const isReverseCrossflow =
          p.mode === 'injecting' || (p.mode === 'wellbore' && sample.qCumulative < -10);

        const fillColor =
          p.phase === 'oil' ? 'rgba(214, 128, 22, 0.92)' : 'rgba(38, 110, 212, 0.90)';

        ctx.beginPath();
        const radius = p.mode === 'injecting' ? 3.1 : 2.7;
        ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
        ctx.fillStyle = fillColor;
        ctx.fill();

        if (isReverseCrossflow) {
          ctx.lineWidth = 1.1;
          ctx.strokeStyle = 'rgba(196, 38, 38, 0.85)';
          ctx.stroke();
        }
      }

      frameCounter += 1;
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  // Pointer drag handling for the PLT depth cursor
  const updateDepthFromClientY = (clientY: number) => {
    const el = svgColumnRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const relY = ((clientY - rect.top) / rect.height) * VIEW_H;
    onChangeToolDepth(Math.round(yToDepth(relY)));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    setAutoScan(false);
    setIsDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
    updateDepthFromClientY(e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    updateDepthFromClientY(e.clientY);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    setIsDragging(false);
    e.currentTarget.releasePointerCapture(e.pointerId);
  };

  // Precompute SVG polyline paths for Track 1 (Spinner RPS & Q(z)) and Track 2 (Density & Water Holdup)
  const { qPath, rpsPath, downflowFillPath, densityPath, waterFillPath, depthTicks } =
    useMemo(() => {
      const maxQ = Math.max(25, pltProfile.maxAbsFlow * 1.15);
      const maxRps = Math.max(0.5, pltProfile.maxAbsRps * 1.15);
      const t1MidX = TRACK1_X + TRACK1_W * 0.45;
      const t1ScaleQ = (TRACK1_W * 0.44) / maxQ;
      const t1ScaleRps = (TRACK1_W * 0.44) / maxRps;

      const rhoMin = 0.72;
      const rhoMax = 1.14;

      const qPts: string[] = [];
      const rpsPts: string[] = [];
      const downflowArea: string[] = [];
      const rhoPts: string[] = [];
      const holdupPts: string[] = [];

      for (const s of pltProfile.samples) {
        const y = depthToY(s.depthFt);
        const xQ = Math.max(TRACK1_X + 2, Math.min(TRACK1_X + TRACK1_W - 2, t1MidX + s.qCumulative * t1ScaleQ));
        const xRps = Math.max(TRACK1_X + 2, Math.min(TRACK1_X + TRACK1_W - 2, t1MidX + s.spinnerRps * t1ScaleRps));
        qPts.push(`${xQ.toFixed(1)},${y.toFixed(1)}`);
        rpsPts.push(`${xRps.toFixed(1)},${y.toFixed(1)}`);

        const xDown = s.qCumulative < 0 ? xQ : t1MidX;
        downflowArea.push(`${xDown.toFixed(1)},${y.toFixed(1)}`);

        const rhoFrac = Math.max(0, Math.min(1, (s.mixtureDensityGcc - rhoMin) / (rhoMax - rhoMin)));
        const xRho = TRACK2_X + rhoFrac * TRACK2_W;
        rhoPts.push(`${xRho.toFixed(1)},${y.toFixed(1)}`);

        const xHoldup = TRACK2_X + s.waterHoldup * TRACK2_W;
        holdupPts.push(`${xHoldup.toFixed(1)},${y.toFixed(1)}`);
      }

      const firstY = depthToY(pltProfile.samples[0].depthFt);
      const lastY = depthToY(pltProfile.samples[pltProfile.samples.length - 1].depthFt);

      const downPath = `M ${t1MidX.toFixed(1)},${firstY.toFixed(1)} L ${downflowArea.join(' L ')} L ${t1MidX.toFixed(1)},${lastY.toFixed(1)} Z`;
      const waterPath = `M ${TRACK2_X.toFixed(1)},${firstY.toFixed(1)} L ${holdupPts.join(' L ')} L ${TRACK2_X.toFixed(1)},${lastY.toFixed(1)} Z`;

      const step = maxDepthFt - minDepthFt > 1000 ? 200 : 100;
      const firstTick = Math.ceil(minDepthFt / step) * step;
      const ticks: number[] = [];
      for (let d = firstTick; d <= maxDepthFt; d += step) {
        ticks.push(d);
      }

      return {
        qPath: `M ${qPts.join(' L ')}`,
        rpsPath: `M ${rpsPts.join(' L ')}`,
        downflowFillPath: downPath,
        densityPath: `M ${rhoPts.join(' L ')}`,
        waterFillPath: waterPath,
        depthTicks: ticks,
      };
    }, [pltProfile, minDepthFt, maxDepthFt]);

  const statusMeta = useMemo(() => {
    switch (operating.status) {
      case 'NORMAL_PRODUCTION':
        return {
          label: t.statusNormal,
          bg: 'var(--signal-ok-tint)',
          border: 'var(--signal-ok-ink)',
          ink: 'var(--signal-ok-ink)',
        };
      case 'CROSSFLOW_ACTIVE':
        return {
          label: t.statusCrossflow,
          bg: 'var(--signal-crimson-tint)',
          border: 'var(--signal-crimson)',
          ink: 'var(--signal-crimson-ink)',
        };
      case 'SHUT_IN_EQUILIBRIUM':
        return {
          label: t.statusShutIn,
          bg: 'var(--signal-crimson-tint)',
          border: 'var(--signal-crimson)',
          ink: 'var(--signal-crimson-ink)',
        };
      case 'SURFACE_INJECTION':
        return {
          label: t.statusInjection,
          bg: 'var(--phase-water-tint)',
          border: 'var(--phase-water)',
          ink: 'var(--phase-water-ink)',
        };
    }
  }, [operating.status, t]);

  const toolY = depthToY(toolDepthFt);
  const t1MidX = TRACK1_X + TRACK1_W * 0.45;
  const gaugeNeedleAngle = -110 + Math.min(1, operating.pwf / Math.max(4000, ...layers.map((l) => l.ps * 1.1))) * 220;

  const isCrossflowAlert =
    operating.status === 'CROSSFLOW_ACTIVE' || operating.status === 'SHUT_IN_EQUILIBRIUM';

  return (
    <section className="instrument-frame flex flex-col overflow-hidden">
      {/* Header Strip */}
      <div className="px-4 py-2.5 border-b border-[var(--border-subtle)] bg-[var(--surface-recess)] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Activity className="w-4 h-4 text-[var(--ink-primary)]" aria-hidden="true" />
          <h2 className="text-sm font-semibold text-[var(--ink-primary)] m-0">
            {t.wellboreStageTitle}
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <span
            className="inline-flex items-center gap-1.5 px-2.5 py-0.5 text-[11px] font-mono-tabular font-semibold rounded-[var(--radius-tag)] border"
            style={{
              backgroundColor: statusMeta.bg,
              borderColor: statusMeta.border,
              color: statusMeta.ink,
            }}
          >
            {isCrossflowAlert && <AlertTriangle className="w-3 h-3" aria-hidden="true" />}
            {statusMeta.label}
          </span>

          <button
            type="button"
            onClick={() => setAutoScan((v) => !v)}
            className="tactile-btn inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-[var(--radius-tag)] border border-[var(--border-frame)] bg-[var(--surface-panel)] text-[var(--ink-primary)] hover:bg-[var(--surface-recess)] cursor-pointer"
          >
            {autoScan ? (
              <>
                <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.pltStopScan}</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.pltAutoScan}</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Crossflow Telemetry Alert Banner when active */}
      {isCrossflowAlert && (
        <div
          role="status"
          className="px-4 py-2 border-b flex flex-wrap items-center justify-between gap-2 text-xs font-medium"
          style={{
            backgroundColor: 'var(--signal-crimson-tint)',
            borderColor: 'var(--signal-crimson)',
            color: 'var(--signal-crimson-ink)',
          }}
        >
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="font-mono-tabular font-bold">{t.crossflowDetectedAlert}</span>
            <span>
              {operating.status === 'SHUT_IN_EQUILIBRIUM'
                ? t.shutInSummary(
                    `${operating.pwf.toFixed(1)} psia`,
                    `${operating.internalCrossflowRate.toFixed(0)} STB/d`
                  )
                : t.crossflowSummary(`${operating.internalCrossflowRate.toFixed(0)} STB/d`)}
            </span>
          </div>
          <span className="font-mono-tabular font-semibold">
            <bdi dir="ltr">
              q_cf = {operating.internalCrossflowRate.toFixed(0)} STB/d
            </bdi>
          </span>
        </div>
      )}

      {/* Synchronized Scientific Blueprint Area (strictly LTR to protect coordinate geometry & logs) */}
      <div
        ref={svgColumnRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        className="relative flex flex-row items-stretch justify-center bg-[var(--surface-panel)] px-2 py-2 select-none touch-none cursor-ns-resize overflow-x-auto"
        style={{ direction: 'ltr' }}
        title={t.pltDragHint}
      >
        {/* Sub-Panel A: Wellbore Cutaway SVG + 60fps Particle Canvas */}
        <div className="relative shrink-0" style={{ width: WELL_W, height: VIEW_H }}>
          <svg
            viewBox={`0 0 ${WELL_W} ${VIEW_H}`}
            width={WELL_W}
            height={VIEW_H}
            style={{ direction: 'ltr' }}
            className="block"
            role="img"
            aria-label={t.wellboreStageTitle}
          >
            <defs>
              <pattern id="shale-hatch" width="10" height="8" patternUnits="userSpaceOnUse">
                <line x1="0" y1="4" x2="6" y2="4" stroke="var(--well-shale-hatch)" strokeWidth="0.9" />
                <line x1="5" y1="8" x2="10" y2="8" stroke="var(--well-shale-hatch)" strokeWidth="0.9" />
              </pattern>
              <pattern id="cement-dots" width="6" height="6" patternUnits="userSpaceOnUse">
                <circle cx="2" cy="2" r="0.7" fill="var(--well-cement-dot)" />
                <circle cx="5" cy="5" r="0.6" fill="var(--well-cement-dot)" />
              </pattern>
              <pattern id="oil-sand" width="8" height="8" patternUnits="userSpaceOnUse">
                <circle cx="2" cy="2" r="0.8" fill="var(--phase-oil)" fillOpacity="0.32" />
                <circle cx="6" cy="5" r="0.7" fill="var(--phase-oil)" fillOpacity="0.24" />
              </pattern>
              <pattern id="water-carb" width="12" height="8" patternUnits="userSpaceOnUse">
                <path
                  d="M0 4 H12 M6 0 V4 M0 4 V8"
                  fill="none"
                  stroke="var(--phase-water)"
                  strokeOpacity="0.26"
                  strokeWidth="0.7"
                />
              </pattern>
            </defs>

            {/* Background formation matrix (impermeable shale) */}
            <rect
              x="4"
              y={TOP_PAD}
              width={WELL_W - 8}
              height={DEPTH_SPAN_PX}
              fill="var(--well-shale)"
              stroke="var(--border-subtle)"
              strokeWidth="1"
            />
            <rect
              x="4"
              y={TOP_PAD}
              width={WELL_W - 8}
              height={DEPTH_SPAN_PX}
              fill="url(#shale-hatch)"
            />

            {/* Wellhead Christmas Tree & Dial Gauge */}
            <g>
              <rect
                x={CASING_CX - 34}
                y="56"
                width="68"
                height="16"
                rx="2"
                fill="var(--well-tree-dark)"
              />
              <rect
                x={CASING_CX - 14}
                y="24"
                width="28"
                height="34"
                rx="2"
                fill="var(--well-tree-mid)"
              />
              {/* Flowline wing valve */}
              <rect
                x={CASING_CX + 14}
                y="34"
                width="34"
                height="10"
                fill="var(--well-tree-mid)"
              />
              <circle cx={CASING_CX + 32} cy="39" r="5" fill="var(--surface-panel)" stroke="var(--well-tree-dark)" strokeWidth="1.5" />

              {/* Surface Pressure Dial Gauge (positioned clear of wellhead block) */}
              <g transform={`translate(${CASING_CX - 82}, 28)`}>
                <circle r="17" fill="var(--surface-panel)" stroke="var(--ink-primary)" strokeWidth="1.5" />
                <circle r="13" fill="none" stroke="var(--border-subtle)" strokeWidth="0.8" strokeDasharray="2 2" />
                <line
                  x1="0"
                  y1="0"
                  x2={Math.sin((gaugeNeedleAngle * Math.PI) / 180) * 10.5}
                  y2={-Math.cos((gaugeNeedleAngle * Math.PI) / 180) * 10.5}
                  stroke={isCrossflowAlert ? 'var(--signal-crimson)' : 'var(--ink-primary)'}
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
                <circle r="2" fill="var(--ink-primary)" />
                <text x="0" y="28" textAnchor="middle" fontSize="8.5" fontWeight="600" fontFamily="var(--font-mono)" fill="var(--ink-primary)">
                  P_wf {operating.pwf.toFixed(0)}
                </text>
              </g>

              {/* Surface Rate Readout Box */}
              <g transform={`translate(${CASING_CX + 54}, 14)`}>
                <rect
                  x="0"
                  y="0"
                  width="94"
                  height="42"
                  rx="4"
                  fill="var(--surface-recess)"
                  stroke={isCrossflowAlert ? 'var(--signal-crimson)' : 'var(--border-frame)'}
                  strokeWidth="1.2"
                />
                <text x="47" y="13" textAnchor="middle" fontSize="8" fontFamily="var(--font-mono)" fill="var(--ink-secondary)">
                  Q_total (STB/d)
                </text>
                <text
                  x="47"
                  y="31"
                  textAnchor="middle"
                  fontSize={dataShow ? '13.5' : '12.5'}
                  fontWeight="700"
                  fontFamily="var(--font-mono)"
                  fill={operating.qTotal < -0.5 ? 'var(--signal-crimson-ink)' : 'var(--ink-primary)'}
                >
                  {Math.abs(operating.qTotal) < 0.5
                    ? '0'
                    : operating.qTotal > 0
                      ? `+${operating.qTotal.toFixed(0)}`
                      : operating.qTotal.toFixed(0)}
                </text>
              </g>
            </g>

            {/* Reservoir Layers */}
            {layers.map((layer, idx) => {
              const lr = operating.layers[idx];
              const yTop = depthToY(layer.topDepthFt);
              const yBot = depthToY(layer.bottomDepthFt);
              const h = Math.max(24, yBot - yTop);
              const isOil = layer.phase === 'oil';
              const isInjecting = lr.direction === 'injecting';

              const fillBg = isOil ? 'var(--well-oil-rock)' : 'var(--well-water-rock)';
              const strokeCol = isInjecting
                ? 'var(--signal-crimson)'
                : isOil
                  ? 'var(--phase-oil)'
                  : 'var(--phase-water)';

              return (
                <g key={layer.id}>
                  {/* Reservoir formation band */}
                  <rect
                    x="4"
                    y={yTop}
                    width={WELL_W - 8}
                    height={h}
                    fill={fillBg}
                    stroke={strokeCol}
                    strokeWidth={isInjecting ? '1.6' : '1.1'}
                  />
                  <rect
                    x="4"
                    y={yTop}
                    width={WELL_W - 8}
                    height={h}
                    fill={isOil ? 'url(#oil-sand)' : 'url(#water-carb)'}
                  />
                </g>
              );
            })}

            {/* Cement Sheath */}
            <rect
              x={CASING_CX - CEMENT_HALF_W}
              y={TOP_PAD}
              width={CEMENT_HALF_W * 2}
              height={DEPTH_SPAN_PX}
              fill="var(--well-cement)"
              stroke="var(--border-frame)"
              strokeWidth="0.9"
            />
            <rect
              x={CASING_CX - CEMENT_HALF_W}
              y={TOP_PAD}
              width={CEMENT_HALF_W * 2}
              height={DEPTH_SPAN_PX}
              fill="url(#cement-dots)"
            />

            {/* Wellbore Interior & Steel Casing Walls */}
            <rect
              x={CASING_CX - CASING_HALF_W}
              y={TOP_PAD}
              width={CASING_HALF_W * 2}
              height={DEPTH_SPAN_PX}
              fill="var(--well-bore)"
            />
            <line
              x1={CASING_CX - CASING_HALF_W}
              y1={TOP_PAD}
              x2={CASING_CX - CASING_HALF_W}
              y2={TOP_PAD + DEPTH_SPAN_PX}
              stroke="var(--well-casing)"
              strokeWidth="3.2"
            />
            <line
              x1={CASING_CX + CASING_HALF_W}
              y1={TOP_PAD}
              x2={CASING_CX + CASING_HALF_W}
              y2={TOP_PAD + DEPTH_SPAN_PX}
              stroke="var(--well-casing)"
              strokeWidth="3.2"
            />

            {/* Perforation Tunnels across each Reservoir Zone */}
            {layers.map((layer, idx) => {
              const lr = operating.layers[idx];
              const yTop = depthToY(layer.topDepthFt);
              const yBot = depthToY(layer.bottomDepthFt);
              const perfCount = Math.max(4, Math.min(8, Math.floor((yBot - yTop) / 11)));
              const perfColor =
                lr.direction === 'injecting'
                  ? 'var(--signal-crimson)'
                  : layer.phase === 'oil'
                    ? 'var(--phase-oil-ink)'
                    : 'var(--phase-water-ink)';

              return (
                <g key={`perf-${layer.id}`}>
                  {Array.from({ length: perfCount }).map((_, pIdx) => {
                    const py = yTop + ((pIdx + 0.5) / perfCount) * (yBot - yTop);
                    return (
                      <g key={pIdx}>
                        {/* Left perforation cone */}
                        <polygon
                          points={`${CASING_CX - CASING_HALF_W + 1},${py - 2.2} ${CASING_CX - CEMENT_HALF_W - 8},${py} ${CASING_CX - CASING_HALF_W + 1},${py + 2.2}`}
                          fill={perfColor}
                        />
                        {/* Right perforation cone */}
                        <polygon
                          points={`${CASING_CX + CASING_HALF_W - 1},${py - 2.2} ${CASING_CX + CEMENT_HALF_W + 8},${py} ${CASING_CX + CASING_HALF_W - 1},${py + 2.2}`}
                          fill={perfColor}
                        />
                      </g>
                    );
                  })}
                </g>
              );
            })}

            {/* Wireline Cable & Draggable PLT Spinner Sonde */}
            <g>
              {/* Slickline cable */}
              <line
                x1={CASING_CX}
                y1="56"
                x2={CASING_CX}
                y2={Math.max(TOP_PAD + 4, toolY - 18)}
                stroke="oklch(24% 0.015 250)"
                strokeWidth="1.2"
                strokeDasharray="3 2"
              />
              {/* Horizontal depth scan cursor line */}
              <line
                x1="4"
                y1={toolY}
                x2={WELL_W - 4}
                y2={toolY}
                stroke="var(--signal-crimson)"
                strokeWidth="1"
                strokeDasharray="4 3"
                opacity="0.7"
              />
              {/* PLT Tool Housing */}
              <g transform={`translate(${CASING_CX}, ${toolY})`}>
                <rect
                  x="-6.5"
                  y="-19"
                  width="13"
                  height="24"
                  rx="3"
                  fill="oklch(22% 0.015 250)"
                  stroke="var(--surface-panel)"
                  strokeWidth="1.2"
                />
                {/* Centralizer bow springs */}
                <path
                  d="M-6.5,-13 C-16,-9 -16,0 -6.5,4 M6.5,-13 C16,-9 16,0 6.5,4"
                  fill="none"
                  stroke="oklch(38% 0.015 250)"
                  strokeWidth="1.2"
                />
                {/* Rotating Full-Bore Spinner Impeller */}
                <g transform={`translate(0, 11)`}>
                  <circle
                    r="8.5"
                    fill="var(--surface-panel)"
                    stroke={
                      liveToolSample.spinnerRps < -0.05
                        ? 'var(--signal-crimson)'
                        : liveToolSample.spinnerRps > 0.05
                          ? 'var(--phase-water-ink)'
                          : 'var(--ink-secondary)'
                    }
                    strokeWidth="1.4"
                  />
                  <g transform={`rotate(${spinnerAngleDeg.toFixed(1)})`}>
                    <line x1="-6" y1="0" x2="6" y2="0" stroke="var(--ink-primary)" strokeWidth="1.8" />
                    <line x1="0" y1="-6" x2="0" y2="6" stroke="var(--ink-primary)" strokeWidth="1.8" />
                    <circle r="2" fill="var(--signal-crimson)" />
                  </g>
                </g>
              </g>
            </g>

            {/* Bottom TD plug */}
            <rect
              x={CASING_CX - CASING_HALF_W}
              y={TOP_PAD + DEPTH_SPAN_PX - 6}
              width={CASING_HALF_W * 2}
              height="6"
              fill="oklch(35% 0.015 250)"
            />
          </svg>

          {/* 60fps HTML5 Particle Canvas Overlaid Pixel-for-Pixel */}
          <canvas
            ref={canvasRef}
            width={WELL_W}
            height={VIEW_H}
            className="pointer-events-none absolute inset-0"
            style={{ width: WELL_W, height: VIEW_H }}
          />

          {/* Top-layer SVG for Crisp Zone Callout Cards (always legible above flowing particles) */}
          <svg
            viewBox={`0 0 ${WELL_W} ${VIEW_H}`}
            width={WELL_W}
            height={VIEW_H}
            style={{ direction: 'ltr' }}
            className="pointer-events-none absolute inset-0 block"
            aria-hidden="true"
          >
            {layers.map((layer, idx) => {
              const lr = operating.layers[idx];
              const yTop = depthToY(layer.topDepthFt);
              const yBot = depthToY(layer.bottomDepthFt);
              const h = Math.max(24, yBot - yTop);
              const isOil = layer.phase === 'oil';
              const isInjecting = lr.direction === 'injecting';
              const isProducing = lr.direction === 'producing';
              const strokeCol = isInjecting
                ? 'var(--signal-crimson)'
                : isOil
                  ? 'var(--phase-oil)'
                  : 'var(--phase-water)';

              return (
                <g key={`lbl-${layer.id}`}>
                  {/* Left Formation Pressure & PI Tag */}
                  <g transform={`translate(7, ${yTop + h / 2})`}>
                    <rect
                      x="0"
                      y="-21"
                      width="84"
                      height="42"
                      rx="3"
                      fill="var(--surface-panel)"
                      stroke={strokeCol}
                      strokeWidth="1.1"
                    />
                    <text
                      x="5"
                      y="-9"
                      fontSize="8.5"
                      fontWeight="700"
                      fontFamily="var(--font-mono)"
                      fill={isOil ? 'var(--phase-oil-ink)' : 'var(--phase-water-ink)'}
                    >
                      {isOil ? 'OIL' : 'WATER'} Z{idx + 1}
                    </text>
                    <text x="5" y="3" fontSize="8.5" fontFamily="var(--font-mono)" fill="var(--ink-primary)">
                      p_s {layer.ps.toFixed(0)} psi
                    </text>
                    <text x="5" y="15" fontSize="8.5" fontFamily="var(--font-mono)" fill="var(--ink-secondary)">
                      J = {layer.J.toFixed(2)}
                    </text>
                  </g>

                  {/* Right Live Signed Rate Callout */}
                  <g transform={`translate(${CASING_CX + CEMENT_HALF_W + 13}, ${yTop + h / 2})`}>
                    <rect
                      x="0"
                      y="-19"
                      width="101"
                      height="38"
                      rx="3"
                      fill={isInjecting ? 'var(--signal-crimson-tint)' : 'var(--surface-panel)'}
                      stroke={strokeCol}
                      strokeWidth={isInjecting ? '1.4' : '1.1'}
                    />
                    <text
                      x="6"
                      y="-5"
                      fontSize="10.5"
                      fontWeight="700"
                      fontFamily="var(--font-mono)"
                      fill={
                        isInjecting
                          ? 'var(--signal-crimson-ink)'
                          : isOil
                            ? 'var(--phase-oil-ink)'
                            : 'var(--phase-water-ink)'
                      }
                    >
                      {Math.abs(lr.rate) < 0.5
                        ? '0'
                        : lr.rate > 0
                          ? `+${lr.rate.toFixed(0)}`
                          : lr.rate.toFixed(0)}{' '}
                      STB/d
                    </text>
                    <text
                      x="6"
                      y="10"
                      fontSize="8"
                      fontWeight="600"
                      fontFamily="var(--font-mono)"
                      fill={isInjecting ? 'var(--signal-crimson-ink)' : 'var(--ink-secondary)'}
                    >
                      {isInjecting
                        ? '← THIEF INJECT'
                        : isProducing
                          ? '→ PRODUCING'
                          : '• STATIC'}
                    </text>
                  </g>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Sub-Panel B: Compact 2-Track Synchronized Wireline PLT Log (Pure SVG) */}
        <div className="shrink-0 border-s border-[var(--border-subtle)] ps-1.5" style={{ width: LOG_W, height: VIEW_H }}>
          <svg
            viewBox={`0 0 ${LOG_W} ${VIEW_H}`}
            width={LOG_W}
            height={VIEW_H}
            style={{ direction: 'ltr' }}
            className="block"
            role="img"
            aria-label={t.pltLogTitle}
          >
            {/* Log Header Boxes */}
            <rect x="2" y="8" width={DEPTH_COL_W - 2} height="58" fill="var(--surface-recess)" stroke="var(--border-frame)" strokeWidth="1" />
            <text x={DEPTH_COL_W / 2 + 1} y="34" textAnchor="middle" fontSize="8.5" fontWeight="700" fontFamily="var(--font-mono)" fill="var(--ink-primary)">
              DEPTH
            </text>
            <text x={DEPTH_COL_W / 2 + 1} y="48" textAnchor="middle" fontSize="8" fontFamily="var(--font-mono)" fill="var(--ink-secondary)">
              (ft MD)
            </text>

            {/* Track 1 Header: Spinner RPS & Q(z) */}
            <rect x={TRACK1_X} y="8" width={TRACK1_W} height="58" fill="var(--surface-recess)" stroke="var(--border-frame)" strokeWidth="1" />
            <text x={TRACK1_X + TRACK1_W / 2} y="22" textAnchor="middle" fontSize="8.5" fontWeight="700" fontFamily="var(--font-mono)" fill="var(--ink-primary)">
              FLOW Q(z)
            </text>
            <line x1={TRACK1_X + 8} y1="28" x2={TRACK1_X + TRACK1_W - 8} y2="28" stroke="var(--ink-primary)" strokeWidth="1.8" />
            <text x={TRACK1_X + TRACK1_W / 2} y="41" textAnchor="middle" fontSize="8" fontWeight="600" fontFamily="var(--font-mono)" fill="var(--phase-water-ink)">
              SPINNER (RPS)
            </text>
            <line x1={TRACK1_X + 8} y1="46" x2={TRACK1_X + TRACK1_W - 8} y2="46" stroke="var(--phase-water)" strokeWidth="1.3" strokeDasharray="3 2" />
            <text x={TRACK1_X + 4} y="60" textAnchor="start" fontSize="7.5" fontFamily="var(--font-mono)" fill="var(--signal-crimson-ink)">
              -CF
            </text>
            <text x={t1MidX} y="60" textAnchor="middle" fontSize="7.5" fontFamily="var(--font-mono)" fill="var(--ink-secondary)">
              0
            </text>
            <text x={TRACK1_X + TRACK1_W - 4} y="60" textAnchor="end" fontSize="7.5" fontFamily="var(--font-mono)" fill="var(--ink-secondary)">
              +UP
            </text>

            {/* Track 2 Header: Fluid Density & Water Holdup */}
            <rect x={TRACK2_X} y="8" width={TRACK2_W} height="58" fill="var(--surface-recess)" stroke="var(--border-frame)" strokeWidth="1" />
            <text x={TRACK2_X + TRACK2_W / 2} y="22" textAnchor="middle" fontSize="8.5" fontWeight="700" fontFamily="var(--font-mono)" fill="var(--ink-primary)">
              DENSITY
            </text>
            <text x={TRACK2_X + TRACK2_W / 2} y="34" textAnchor="middle" fontSize="7.5" fontFamily="var(--font-mono)" fill="var(--ink-secondary)">
              (0.72–1.14)
            </text>
            <text x={TRACK2_X + TRACK2_W / 2} y="48" textAnchor="middle" fontSize="7.5" fontWeight="600" fontFamily="var(--font-mono)" fill="var(--phase-water-ink)">
              Y_w HOLDUP
            </text>
            <text x={TRACK2_X + 3} y="60" textAnchor="start" fontSize="7.5" fontFamily="var(--font-mono)" fill="var(--phase-oil-ink)">
              Oil
            </text>
            <text x={TRACK2_X + TRACK2_W - 3} y="60" textAnchor="end" fontSize="7.5" fontFamily="var(--font-mono)" fill="var(--phase-water-ink)">
              H2O
            </text>

            {/* Depth Track & Grids */}
            <rect x="2" y={TOP_PAD} width={DEPTH_COL_W - 2} height={DEPTH_SPAN_PX} fill="var(--surface-panel)" stroke="var(--border-frame)" strokeWidth="1" />
            <rect x={TRACK1_X} y={TOP_PAD} width={TRACK1_W} height={DEPTH_SPAN_PX} fill="var(--surface-panel)" stroke="var(--border-frame)" strokeWidth="1" />
            <rect x={TRACK2_X} y={TOP_PAD} width={TRACK2_W} height={DEPTH_SPAN_PX} fill="var(--phase-oil-tint)" stroke="var(--border-frame)" strokeWidth="1" />

            {/* Subtle perforation depth bands across tracks */}
            {layers.map((layer) => {
              const yT = depthToY(layer.topDepthFt);
              const h = Math.max(4, depthToY(layer.bottomDepthFt) - yT);
              return (
                <g key={`band-${layer.id}`} opacity="0.28">
                  <rect
                    x={TRACK1_X}
                    y={yT}
                    width={TRACK1_W}
                    height={h}
                    fill={layer.phase === 'oil' ? 'var(--phase-oil)' : 'var(--phase-water)'}
                  />
                </g>
              );
            })}

            {/* Horizontal depth gridlines & ticks */}
            {depthTicks.map((d) => {
              const y = depthToY(d);
              return (
                <g key={`dt-${d}`}>
                  <line x1={TRACK1_X} y1={y} x2={TRACK1_X + TRACK1_W} y2={y} stroke="var(--border-subtle)" strokeWidth="0.7" />
                  <line x1={TRACK2_X} y1={y} x2={TRACK2_X + TRACK2_W} y2={y} stroke="var(--border-subtle)" strokeWidth="0.7" />
                  <text
                    x={DEPTH_COL_W - 4}
                    y={y}
                    textAnchor="end"
                    dominantBaseline="middle"
                    fontSize="8.5"
                    fontFamily="var(--font-mono)"
                    fill="var(--ink-secondary)"
                  >
                    {d}
                  </text>
                </g>
              );
            })}

            {/* Track 1 Zero Centerline & Downflow Crimson Shaded Area */}
            <line
              x1={t1MidX}
              y1={TOP_PAD}
              x2={t1MidX}
              y2={TOP_PAD + DEPTH_SPAN_PX}
              stroke="var(--ink-secondary)"
              strokeWidth="1"
              strokeDasharray="2 2"
            />
            <path d={downflowFillPath} fill="var(--signal-crimson)" fillOpacity="0.22" />
            <path d={qPath} fill="none" stroke="var(--ink-primary)" strokeWidth="2.1" />
            <path d={rpsPath} fill="none" stroke="var(--phase-water)" strokeWidth="1.4" strokeDasharray="3.5 2.5" />

            {/* Track 2 Water Holdup Fill + Density Curve */}
            <path d={waterFillPath} fill="var(--phase-water)" fillOpacity="0.26" />
            <path d={densityPath} fill="none" stroke="var(--ink-primary)" strokeWidth="1.9" />

            {/* Live Horizontal PLT Depth Cursor synced with Wellbore Sonde */}
            <line
              x1="2"
              y1={toolY}
              x2={LOG_W - 2}
              y2={toolY}
              stroke="var(--signal-crimson)"
              strokeWidth="1.3"
            />
            <rect
              x="2"
              y={toolY - 7}
              width={DEPTH_COL_W - 2}
              height="14"
              rx="2"
              fill="var(--signal-crimson)"
            />
            <text
              x={DEPTH_COL_W / 2 + 1}
              y={toolY}
              textAnchor="middle"
              dominantBaseline="middle"
              fontSize="8"
              fontWeight="700"
              fontFamily="var(--font-mono)"
              fill="#ffffff"
            >
              {toolDepthFt.toFixed(0)}
            </text>
          </svg>
        </div>
      </div>

      {/* Live PLT Sonde Telemetry Footer */}
      <div className="px-3 py-2.5 border-t border-[var(--border-subtle)] bg-[var(--surface-recess)] grid grid-cols-2 sm:grid-cols-5 gap-2">
        <div className="flex flex-col">
          <span className="text-[11px] text-[var(--ink-secondary)]">{t.pltToolDepth}</span>
          <span className="font-mono-tabular text-xs font-semibold text-[var(--ink-primary)]">
            <bdi dir="ltr">
              {toolDepthFt.toFixed(0)} {locale === 'ar' ? 'ft' : t.unitFt}
            </bdi>
          </span>
        </div>

        <div className="flex flex-col">
          <span className="text-[11px] text-[var(--ink-secondary)]">{t.pltLocalFlow}</span>
          <span
            className="font-mono-tabular text-xs font-semibold"
            style={{
              color:
                liveToolSample.qCumulative < -5
                  ? 'var(--signal-crimson-ink)'
                  : 'var(--ink-primary)',
            }}
          >
            <bdi dir="ltr">
              {liveToolSample.qCumulative >= 0 ? '+' : ''}
              {liveToolSample.qCumulative.toFixed(0)} STB/d
            </bdi>
          </span>
        </div>

        <div className="flex flex-col">
          <span className="text-[11px] text-[var(--ink-secondary)]">{t.pltSpinnerRps}</span>
          <span
            className="font-mono-tabular text-xs font-semibold"
            style={{
              color:
                liveToolSample.spinnerRps < -0.05
                  ? 'var(--signal-crimson-ink)'
                  : liveToolSample.spinnerRps > 0.05
                    ? 'var(--phase-water-ink)'
                    : 'var(--ink-secondary)',
            }}
          >
            <bdi dir="ltr">
              {liveToolSample.spinnerRps >= 0 ? '+' : ''}
              {liveToolSample.spinnerRps.toFixed(2)} RPS
            </bdi>
          </span>
        </div>

        <div className="flex flex-col">
          <span className="text-[11px] text-[var(--ink-secondary)]">{t.pltFluidDensity}</span>
          <span className="font-mono-tabular text-xs font-semibold text-[var(--ink-primary)]">
            <bdi dir="ltr">{liveToolSample.mixtureDensityGcc.toFixed(2)} g/cc</bdi>
          </span>
        </div>

        <div className="flex flex-col">
          <span className="text-[11px] text-[var(--ink-secondary)]">{t.pltWaterHoldup}</span>
          <span className="font-mono-tabular text-xs font-semibold text-[var(--phase-water-ink)]">
            <bdi dir="ltr">{(liveToolSample.waterHoldup * 100).toFixed(0)}%</bdi>
          </span>
        </div>
      </div>
    </section>
  );
}
