"use client";

import { useEffect, useRef } from "react";

interface BottomNavCatsProps {
  activeTabIndex: number;
  tabCount: number;
}

type LazyPoseKey = "walk" | "sit" | "stretch" | "sleep";
type PoseKey = LazyPoseKey | "play" | "tumble";
type YarnColorKey = "coral" | "gold" | "mint";

interface Vec2 {
  x: number;
  y: number;
}

interface CatParticle {
  kind: "heart" | "sparkle" | "z";
  ox: number;
  oy: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  scale: number;
}

interface YarnPalette {
  light: string;
  mid: string;
  dark: string;
  strandLight: string;
  strandDark: string;
  rim: string;
}

interface YarnState {
  active: boolean;
  opacity: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  radiusCanon: number;
  activeTimer: number;
  cooldown: number;
  colorKey: YarnColorKey;
  trail: Vec2[];
}

interface CatProfile {
  id: "ginger" | "fluffy";
  name: string;
  fluff: number;
  sleepStyle: "sprawl" | "loaf";
  tailStyle: "ringed" | "plume";
  tailFluff: number;
  frontSockHeight: number;
  hindSockHeight: number;
  bibSize: number;
  cheekFluff: number;
  earTuftLen: number;
  noseBridge: string | null;
  eyeOutline: "soft" | "crisp";
  furTop: string;
  furMid: string;
  furBot: string;
  furDark: string;
  stripe: string;
  stripeAlpha: number;
  earInner: string;
  earTip: string;
  creamTop: string;
  creamBot: string;
  pawWhite: string;
  pawShade: string;
  nose: string;
  eyeRim: string;
  irisLight: string;
  irisMid: string;
  irisOuter: string;
  rimGlow: string;
}

interface CatState {
  profile: CatProfile;
  x: number;
  minX: number;
  maxX: number;
  vx: number;
  dir: 1 | -1;
  facingScale: number;
  walkPhase: number;
  timeOffset: number;
  userTargetX: number | null;
  lookBias: number;
  activePose: PoseKey;
  autoStage: PoseKey;
  autoTimer: number;
  autoStepCount: number;
  greetTimer: number;
  greetCooldown: number;
  tumbleActive: boolean;
  tumbleProgress: number;
  tumblePause: number;
  tumbleSparkled: boolean;
  batPhase: number;
  batCooldown: number;
  batStruck: boolean;
  weights: Record<PoseKey, number>;
  blinkAmount: number;
  blinkTimer: number;
  doubleBlinkQueued: boolean;
  resolvedBlink: number;
  earTwitchL: number;
  earTwitchR: number;
  earTimer: number;
  petTimer: number;
  petIntensity: number;
  stretchPhase: number;
  tailHistoryTilt: number;
  particles: CatParticle[];
  zzzTimer: number;
}

interface CanvasMetrics {
  width: number;
  height: number;
  dpr: number;
}

const CAT_HEIGHT_PX = 30;
const SPEED_MUL = 0.5;
const CANVAS_HEIGHT_PX = 84;
const SHOW_RIM = true;
const SHOW_PARTICLES = true;
const GROUND_PAW_Y = -1.65;

const LAZY_DURATIONS: Record<LazyPoseKey, [number, number]> = {
  walk: [3.0, 5.4],
  sit: [5.5, 9.0],
  stretch: [3.8, 5.0],
  sleep: [7.5, 13.0],
};

const YARN_COLORS: Record<YarnColorKey, YarnPalette> = {
  coral: {
    light: "#f6a59c",
    mid: "#e87d72",
    dark: "#a6453c",
    strandLight: "rgba(255, 224, 218, 0.72)",
    strandDark: "rgba(105, 30, 24, 0.56)",
    rim: "rgba(255, 204, 196, 0.78)",
  },
  gold: {
    light: "#fff0ad",
    mid: "#f5d565",
    dark: "#ad801e",
    strandLight: "rgba(255, 250, 224, 0.78)",
    strandDark: "rgba(128, 86, 12, 0.55)",
    rim: "rgba(255, 238, 165, 0.8)",
  },
  mint: {
    light: "#8be6bf",
    mid: "#38c186",
    dark: "#176b48",
    strandLight: "rgba(218, 255, 238, 0.72)",
    strandDark: "rgba(11, 68, 43, 0.58)",
    rim: "rgba(165, 245, 210, 0.75)",
  },
};

const CAT_PROFILES: Record<"ginger" | "fluffy", CatProfile> = {
  ginger: {
    id: "ginger",
    name: "Laranja",
    fluff: 0,
    sleepStyle: "sprawl",
    tailStyle: "ringed",
    tailFluff: 0.96,
    frontSockHeight: 0.65,
    hindSockHeight: 0.28,
    bibSize: 0.35,
    cheekFluff: 0,
    earTuftLen: 0.25,
    noseBridge: null,
    eyeOutline: "soft",
    furTop: "#f7be78",
    furMid: "#e59643",
    furBot: "#c77127",
    furDark: "#aa5a18",
    stripe: "#b55a18",
    stripeAlpha: 0.45,
    earInner: "#efb3ad",
    earTip: "#c46d24",
    creamTop: "#fbf7ef",
    creamBot: "#f1e4d0",
    pawWhite: "#fcf9f3",
    pawShade: "#e7dac6",
    nose: "#dc766a",
    eyeRim: "#421e0a",
    irisLight: "#ffe999",
    irisMid: "#df9222",
    irisOuter: "#b86812",
    rimGlow: "rgba(253, 224, 130, 0.72)",
  },
  fluffy: {
    id: "fluffy",
    name: "Rajado",
    fluff: 1,
    sleepStyle: "loaf",
    tailStyle: "plume",
    tailFluff: 1.65,
    frontSockHeight: 0.25,
    hindSockHeight: 0.22,
    bibSize: 1.0,
    cheekFluff: 1.0,
    earTuftLen: 1.0,
    noseBridge: "#b3804e",
    eyeOutline: "crisp",
    furTop: "#7f6e56",
    furMid: "#5b4f41",
    furBot: "#2c2622",
    furDark: "#241f1c",
    stripe: "#171413",
    stripeAlpha: 0.68,
    earInner: "#d99b96",
    earTip: "#231e1b",
    creamTop: "#fcfcfa",
    creamBot: "#e3e5ea",
    pawWhite: "#fcfcfa",
    pawShade: "#d9dce2",
    nose: "#be6c62",
    eyeRim: "#151211",
    irisLight: "#e0efd4",
    irisMid: "#a3bf93",
    irisOuter: "#637d57",
    rimGlow: "rgba(245, 213, 101, 0.64)",
  },
};

const clamp = (v: number, min: number, max: number) =>
  Math.max(min, Math.min(max, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smoothstep = (t: number) => {
  const x = clamp(t, 0, 1);
  return x * x * (3 - 2 * x);
};
const randRange = ([a, b]: [number, number]) => a + Math.random() * (b - a);

function createCatState(
  profile: CatProfile,
  init: {
    x: number;
    dir: 1 | -1;
    autoStage: LazyPoseKey;
    autoTimer: number;
    walkPhase: number;
    timeOffset: number;
    stepOffset: number;
  }
): CatState {
  return {
    profile,
    x: init.x,
    minX: 36,
    maxX: 330,
    vx: 0,
    dir: init.dir,
    facingScale: init.dir,
    walkPhase: init.walkPhase,
    timeOffset: init.timeOffset,
    userTargetX: null,
    lookBias: 0,
    activePose: init.autoStage,
    autoStage: init.autoStage,
    autoTimer: init.autoTimer,
    autoStepCount: init.stepOffset,
    greetTimer: 0,
    greetCooldown: 0,
    tumbleActive: false,
    tumbleProgress: 0,
    tumblePause: 0,
    tumbleSparkled: false,
    batPhase: 0,
    batCooldown: 0,
    batStruck: false,
    weights: {
      walk: init.autoStage === "walk" ? 1 : 0,
      sit: init.autoStage === "sit" ? 1 : 0,
      stretch: init.autoStage === "stretch" ? 1 : 0,
      sleep: init.autoStage === "sleep" ? 1 : 0,
      play: 0,
      tumble: 0,
    },
    blinkAmount: 0,
    blinkTimer: 1.5 + Math.random() * 2.8,
    doubleBlinkQueued: false,
    resolvedBlink: 0,
    earTwitchL: 0,
    earTwitchR: 0,
    earTimer: 1.4 + Math.random() * 2.5,
    petTimer: 0,
    petIntensity: 0,
    stretchPhase: 0,
    tailHistoryTilt: 0,
    particles: [],
    zzzTimer: 0.4 + Math.random() * 0.8,
  };
}

function createYarnState(width: number): YarnState {
  const cx = Math.max(40, width * 0.5);
  return {
    active: false,
    opacity: 0,
    x: cx,
    y: 0,
    vx: 58,
    vy: 0,
    angle: 0,
    radiusCanon: 6.2,
    activeTimer: 0,
    cooldown: 7.5 + Math.random() * 5,
    colorKey: "coral",
    trail: [
      { x: cx, y: 1 },
      { x: cx - 3, y: 0.8 },
      { x: cx - 6, y: 0.4 },
      { x: cx - 9, y: 0.9 },
      { x: cx - 12, y: 0.3 },
    ],
  };
}

function solveIK2D(
  ax: number,
  ay: number,
  tx: number,
  ty: number,
  L1: number,
  L2: number,
  bendSign: 1 | -1
) {
  const dx = tx - ax;
  const dy = ty - ay;
  const rawDist = Math.hypot(dx, dy);
  const minD = Math.abs(L1 - L2) + 0.08;
  const maxD = L1 + L2 - 0.08;
  const dist = clamp(rawDist, minD, maxD);

  const baseAngle = Math.atan2(dy, dx);
  const cosA = clamp(
    (L1 * L1 + dist * dist - L2 * L2) / (2 * L1 * dist),
    -1,
    1
  );
  const angleA = Math.acos(cosA);
  const jointAngle = baseAngle + bendSign * angleA;

  const jx = ax + Math.cos(jointAngle) * L1;
  const jy = ay + Math.sin(jointAngle) * L1;
  const endScale = rawDist > maxD && rawDist > 0.001 ? maxD / rawDist : 1;
  const ex = ax + dx * endScale;
  const ey = ay + dy * endScale;
  return { jx, jy, ex, ey };
}

function getPawCycleOffset(
  phase: number,
  stanceRatio: number,
  strideLen: number,
  liftH: number
) {
  const u = ((phase % 1) + 1) % 1;
  const travel = strideLen * stanceRatio;
  if (u < stanceRatio) {
    const t = u / stanceRatio;
    return {
      x: lerp(travel * 0.5, -travel * 0.5, t),
      y: 0,
      swing: 0,
    };
  }
  const t = (u - stanceRatio) / (1 - stanceRatio);
  const sx = smoothstep(t);
  const lift = Math.sin(Math.PI * t);
  return {
    x: lerp(-travel * 0.5, travel * 0.5, sx),
    y: -liftH * lift,
    swing: lift,
  };
}

function spawnPetParticles(cat: CatState, count: number) {
  if (!SHOW_PARTICLES) return;
  const baseOy = cat.weights.sleep > 0.5 ? -16 : -28;
  for (let i = 0; i < count; i++) {
    const kind = i % 3 === 0 ? "sparkle" : "heart";
    cat.particles.push({
      kind,
      ox: (Math.random() - 0.5) * 20,
      oy: baseOy - Math.random() * 8,
      vx: (Math.random() - 0.5) * 10,
      vy: -13 - Math.random() * 10,
      life: 0,
      maxLife: 1.0 + Math.random() * 0.5,
      scale: 0.7 + Math.random() * 0.38,
    });
  }
}

function spawnSleepZ(cat: CatState) {
  if (!SHOW_PARTICLES) return;
  const noseX = cat.profile.sleepStyle === "sprawl" ? 16 : 12;
  const noseY = cat.profile.sleepStyle === "sprawl" ? -10 : -16;
  cat.particles.push({
    kind: "z",
    ox: noseX * cat.facingScale + (Math.random() - 0.5) * 4,
    oy: noseY,
    vx: 3.0 * cat.facingScale + (Math.random() - 0.5) * 2.5,
    vy: -11 - Math.random() * 3.5,
    life: 0,
    maxLife: 1.9,
    scale: 0.78 + Math.random() * 0.3,
  });
}

function spawnPlaySparkles(
  cat: CatState,
  ox: number,
  oy: number,
  count = 3
) {
  if (!SHOW_PARTICLES) return;
  for (let i = 0; i < count; i++) {
    cat.particles.push({
      kind: "sparkle",
      ox: ox + (Math.random() - 0.5) * 14,
      oy: oy - Math.random() * 6,
      vx: (Math.random() - 0.5) * 14,
      vy: -14 - Math.random() * 10,
      life: 0,
      maxLife: 0.72 + Math.random() * 0.35,
      scale: 0.68 + Math.random() * 0.32,
    });
  }
}

function triggerTumble(cat: CatState, delayPause = 0) {
  if (cat.x > cat.maxX - 58) cat.dir = -1;
  else if (cat.x < cat.minX + 58) cat.dir = 1;
  cat.tumbleActive = true;
  cat.tumbleProgress = 0;
  cat.tumblePause = delayPause;
  cat.tumbleSparkled = false;
  cat.userTargetX = null;
  cat.greetTimer = 0;
  cat.batPhase = 0;
  cat.batStruck = false;
}

function pickYarnColor(): YarnColorKey {
  const r = Math.random();
  if (r < 0.65) return "coral";
  if (r < 0.85) return "gold";
  return "mint";
}

function spawnYarn(
  yarn: YarnState,
  width: number,
  startX?: number,
  dirHint?: 1 | -1,
  duration?: number
) {
  const yMin = 30;
  const yMax = Math.max(140, width - 30);
  const dir: 1 | -1 = dirHint || (Math.random() < 0.5 ? 1 : -1);
  yarn.active = true;
  yarn.colorKey = pickYarnColor();
  yarn.x = clamp(
    startX !== undefined ? startX : width * (0.38 + Math.random() * 0.24),
    yMin,
    yMax
  );
  yarn.y = 14;
  yarn.vx = dir * (58 + Math.random() * 28);
  yarn.vy = 26;
  yarn.activeTimer = duration ?? 9.0 + Math.random() * 4.5;
  const scalePx = CAT_HEIGHT_PX / 46;
  const seg = 4.2 * scalePx;
  yarn.trail = [];
  for (let i = 0; i < 5; i++) {
    yarn.trail.push({
      x: yarn.x - dir * (i + 1) * seg,
      y: i === 0 ? 4 : 0.6,
    });
  }
}

function batYarn(
  cat: CatState,
  other: CatState,
  yarn: YarnState,
  width: number,
  impulseScale = 1
) {
  let targetDir: 1 | -1 = cat.dir;
  if (yarn.x < 54) {
    targetDir = 1;
  } else if (yarn.x > width - 54) {
    targetDir = -1;
  } else if (
    other.activePose !== "sleep" &&
    Math.abs(other.x - cat.x) > 42
  ) {
    targetDir = other.x >= cat.x ? 1 : -1;
  }
  cat.dir = targetDir;
  const speedFactor = clamp(SPEED_MUL * 1.45, 0.72, 1.4);
  yarn.vx = targetDir * (96 + Math.random() * 48) * speedFactor * impulseScale;
  yarn.vy = (54 + Math.random() * 42) * impulseScale;
  yarn.active = true;
  if (yarn.activeTimer < 3.0) {
    yarn.activeTimer = 4.5;
  }
  spawnPlaySparkles(cat, 18 * cat.facingScale, -7, 2);
}

function stepYarn(
  yarn: YarnState,
  dt: number,
  width: number,
  globalTime: number
) {
  const wantVisible = yarn.active;
  yarn.opacity = lerp(
    yarn.opacity,
    wantVisible ? 1 : 0,
    Math.min(1, dt * (wantVisible ? 8.5 : 3.2))
  );

  if (yarn.active) {
    yarn.activeTimer -= dt * Math.max(0.55, SPEED_MUL);
    if (yarn.activeTimer <= 0) {
      yarn.active = false;
      yarn.cooldown = 14 + Math.random() * 10;
    }
  } else {
    yarn.cooldown = Math.max(0, yarn.cooldown - dt * Math.max(0.6, SPEED_MUL));
  }

  if (yarn.opacity <= 0.01 && !yarn.active) return;

  const tDt =
    dt * lerp(0.72, 1.35, clamp((SPEED_MUL - 0.2) / 1.3, 0, 1));
  const scalePx = CAT_HEIGHT_PX / 46;
  const radiusPx = Math.max(3, yarn.radiusCanon * scalePx);
  const minX = 28;
  const maxX = Math.max(140, width - 28);

  yarn.vy -= 420 * tDt;
  yarn.x += yarn.vx * tDt;
  yarn.y += yarn.vy * tDt;

  if (yarn.y <= 0) {
    yarn.y = 0;
    if (yarn.vy < -22) {
      yarn.vy = -yarn.vy * 0.46;
    } else {
      yarn.vy = 0;
    }
    yarn.vx *= Math.exp(-1.35 * tDt);
  } else {
    yarn.vx *= Math.exp(-0.22 * tDt);
  }

  if (yarn.x <= minX) {
    yarn.x = minX;
    yarn.vx = Math.abs(yarn.vx) * 0.74 + 14;
  } else if (yarn.x >= maxX) {
    yarn.x = maxX;
    yarn.vx = -Math.abs(yarn.vx) * 0.74 - 14;
  }

  yarn.angle += (yarn.vx * tDt) / radiusPx;

  const segLen = 4.2 * scalePx;
  const anchorDir = Math.abs(yarn.vx) > 2 ? Math.sign(yarn.vx) : 1;
  const t0x = yarn.x - anchorDir * radiusPx * 0.35;
  const t0y = Math.max(0.7, yarn.y + radiusPx * 0.14);
  if (yarn.trail.length !== 5) {
    yarn.trail = Array.from({ length: 5 }, (_, i) => ({
      x: t0x - anchorDir * (i + 1) * segLen,
      y: 0.6,
    }));
  }
  yarn.trail[0].x = lerp(yarn.trail[0].x, t0x, Math.min(1, dt * 18));
  yarn.trail[0].y = lerp(yarn.trail[0].y, t0y, Math.min(1, dt * 18));
  for (let i = 1; i < yarn.trail.length; i++) {
    const prev = yarn.trail[i - 1];
    const cur = yarn.trail[i];
    const wave = Math.sin(globalTime * 4.5 + i * 1.15) * 0.65 * scalePx;
    const restY = Math.max(
      0.5 * scalePx,
      prev.y * 0.25 + wave + 0.5 * scalePx
    );
    const dx = cur.x - prev.x;
    const dy = cur.y - prev.y;
    const dist = Math.hypot(dx, dy) || 1;
    if (dist > segLen) {
      const k = segLen / dist;
      cur.x = prev.x + dx * k;
      cur.y = lerp(prev.y + dy * k, restY, Math.min(1, dt * 7));
    } else {
      cur.y = lerp(cur.y, restY, Math.min(1, dt * 7));
    }
  }
}

function drawYarnBall(
  ctx: CanvasRenderingContext2D,
  drawX: number,
  groundY: number,
  elevationCanon: number,
  scalePx: number,
  yarn: YarnState,
  showRim: boolean,
  phoneScale: number
) {
  if (yarn.opacity <= 0.01) return;
  const pal = YARN_COLORS[yarn.colorKey] || YARN_COLORS.coral;
  const microBoost =
    scalePx < 0.7 ? clamp(0.75 / Math.max(0.28, scalePx), 1, 1.85) : 1;
  const R = yarn.radiusCanon;

  ctx.save();
  ctx.globalAlpha = clamp(yarn.opacity, 0, 1);
  ctx.translate(drawX, groundY);
  ctx.scale(scalePx, scalePx);

  const liftFactor = clamp(elevationCanon / 18, 0, 1);
  const shadowRx = R * lerp(1.12, 0.65, liftFactor);
  const shadowAlpha = lerp(0.48, 0.14, liftFactor);
  const shGrad = ctx.createRadialGradient(0, 0, 0.5, 0, 0, shadowRx);
  shGrad.addColorStop(0, `rgba(0, 0, 0, ${shadowAlpha.toFixed(2)})`);
  shGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = shGrad;
  ctx.beginPath();
  ctx.ellipse(0, 0.1, shadowRx, 1.45, 0, 0, Math.PI * 2);
  ctx.fill();

  if (yarn.trail.length >= 2) {
    const pts = yarn.trail.map((pt) => ({
      x: (pt.x - yarn.x) / Math.max(0.1, phoneScale),
      y: -pt.y / Math.max(0.1, phoneScale),
    }));
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = pal.dark;
    ctx.lineWidth = 1.45 * microBoost;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) {
      const p0 = pts[i - 1];
      const p1 = pts[i];
      ctx.quadraticCurveTo(
        p0.x,
        p0.y,
        (p0.x + p1.x) * 0.5,
        (p0.y + p1.y) * 0.5
      );
    }
    const last = pts[pts.length - 1];
    ctx.lineTo(last.x, last.y);
    ctx.stroke();

    ctx.strokeStyle = pal.mid;
    ctx.lineWidth = 0.95 * microBoost;
    ctx.stroke();
    ctx.restore();
  }

  const cy = -R - elevationCanon;
  ctx.translate(0, cy);
  ctx.rotate(yarn.angle);

  ctx.beginPath();
  ctx.arc(0, 0, R, 0, Math.PI * 2);
  const ballGrad = ctx.createRadialGradient(
    -R * 0.34,
    -R * 0.36,
    R * 0.15,
    0,
    0,
    R * 1.05
  );
  ballGrad.addColorStop(0, pal.light);
  ballGrad.addColorStop(0.55, pal.mid);
  ballGrad.addColorStop(1, pal.dark);
  ctx.fillStyle = ballGrad;
  ctx.fill();

  ctx.save();
  ctx.clip();
  const strandSpecs = [
    { rot: -0.78, rx: R * 1.15, ry: R * 0.42, dy: -1.1 },
    { rot: 0.42, rx: R * 1.15, ry: R * 0.48, dy: 0.4 },
    { rot: 1.35, rx: R * 1.1, ry: R * 0.36, dy: -0.5 },
    { rot: -0.15, rx: R * 1.08, ry: R * 0.28, dy: 1.5 },
  ];
  for (const sp of strandSpecs) {
    ctx.save();
    ctx.rotate(sp.rot);
    ctx.strokeStyle = pal.strandDark;
    ctx.lineWidth = 0.85 * microBoost;
    ctx.beginPath();
    ctx.ellipse(0, sp.dy, sp.rx, sp.ry, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = pal.strandLight;
    ctx.lineWidth = 0.48 * microBoost;
    ctx.beginPath();
    ctx.ellipse(
      0,
      sp.dy - 0.55,
      sp.rx * 0.96,
      sp.ry * 0.9,
      0,
      0,
      Math.PI * 2
    );
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();

  if (showRim) {
    ctx.strokeStyle = pal.rim;
    ctx.lineWidth = 0.78 * microBoost;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(0, 0, R - 0.35, -Math.PI * 0.85, -Math.PI * 0.25);
    ctx.stroke();
  }

  ctx.strokeStyle = "rgba(18, 10, 12, 0.28)";
  ctx.lineWidth = 0.55 * microBoost;
  ctx.beginPath();
  ctx.arc(0, 0, R, 0, Math.PI * 2);
  ctx.stroke();

  ctx.restore();
}

function drawOrganicLimb(
  ctx: CanvasRenderingContext2D,
  points: Vec2[],
  radii: number[],
  profile: CatProfile,
  isFar: boolean,
  pawAngle: number,
  liftAmount: number,
  isHind: boolean,
  showBeans: boolean
) {
  const n = points.length;
  const leftSide: Vec2[] = [];
  const rightSide: Vec2[] = [];

  for (let i = 0; i < n; i++) {
    const p = points[i];
    const prev = points[Math.max(0, i - 1)];
    const next = points[Math.min(n - 1, i + 1)];
    let tx = next.x - prev.x;
    let ty = next.y - prev.y;
    const len = Math.hypot(tx, ty) || 1;
    tx /= len;
    ty /= len;
    const nx = -ty;
    const ny = tx;
    const r = radii[i];
    leftSide.push({ x: p.x + nx * r, y: p.y + ny * r });
    rightSide.push({ x: p.x - nx * r, y: p.y - ny * r });
  }

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(leftSide[0].x, leftSide[0].y);
  for (let i = 1; i < n; i++) {
    const p0 = leftSide[i - 1];
    const p1 = leftSide[i];
    ctx.quadraticCurveTo(
      p0.x,
      p0.y,
      (p0.x + p1.x) * 0.5,
      (p0.y + p1.y) * 0.5
    );
  }
  ctx.lineTo(leftSide[n - 1].x, leftSide[n - 1].y);

  const end = points[n - 1];
  const rEnd = radii[n - 1];
  ctx.arc(
    end.x,
    end.y,
    rEnd,
    Math.atan2(leftSide[n - 1].y - end.y, leftSide[n - 1].x - end.x),
    Math.atan2(rightSide[n - 1].y - end.y, rightSide[n - 1].x - end.x),
    true
  );

  for (let i = n - 1; i >= 1; i--) {
    const p0 = rightSide[i];
    const p1 = rightSide[i - 1];
    ctx.quadraticCurveTo(
      p0.x,
      p0.y,
      (p0.x + p1.x) * 0.5,
      (p0.y + p1.y) * 0.5
    );
  }
  ctx.closePath();

  const grad = ctx.createLinearGradient(
    points[0].x,
    points[0].y,
    end.x,
    end.y
  );
  if (isFar) {
    grad.addColorStop(0, profile.furDark);
    grad.addColorStop(0.7, profile.furBot);
    grad.addColorStop(1, profile.furDark);
  } else {
    grad.addColorStop(0, profile.furMid);
    grad.addColorStop(0.65, profile.furTop);
    grad.addColorStop(1, profile.furMid);
  }
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.save();
  ctx.clip();

  ctx.fillStyle = profile.stripe;
  ctx.globalAlpha = (isFar ? 0.34 : 0.48) * (profile.stripeAlpha / 0.54);
  const midPt = points[Math.min(1, n - 1)];
  ctx.beginPath();
  ctx.ellipse(midPt.x, midPt.y, radii[1] * 1.15, 1.05, 0.22, 0, Math.PI * 2);
  ctx.fill();
  if (isHind) {
    ctx.beginPath();
    ctx.ellipse(
      lerp(points[0].x, points[1].x, 0.48),
      lerp(points[0].y, points[1].y, 0.48),
      radii[0] * 0.9,
      1.15,
      -0.25,
      0,
      Math.PI * 2
    );
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(
      lerp(points[1].x, points[2].x, 0.55),
      lerp(points[1].y, points[2].y, 0.55),
      radii[1] * 0.9,
      1.0,
      0.15,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  const sockH = isHind ? profile.hindSockHeight : profile.frontSockHeight;
  ctx.fillStyle = isFar ? profile.pawShade : profile.pawWhite;
  if (sockH > 0.45) {
    const sleevePt = points[n - 2];
    const sleeveStart = {
      x: lerp(sleevePt.x, end.x, 0.25),
      y: lerp(sleevePt.y, end.y, 0.25),
    };
    ctx.beginPath();
    ctx.ellipse(
      (sleeveStart.x + end.x) * 0.5,
      (sleeveStart.y + end.y) * 0.5,
      Math.hypot(end.x - sleeveStart.x, end.y - sleeveStart.y) * 0.62 + 3.2,
      4.5,
      Math.atan2(end.y - sleeveStart.y, end.x - sleeveStart.x),
      0,
      Math.PI * 2
    );
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.ellipse(end.x, end.y + 0.1, 4.8, 3.8, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();

  ctx.save();
  ctx.translate(end.x + 1.25, end.y - 0.12);
  ctx.rotate(pawAngle);

  ctx.fillStyle = isFar ? profile.pawShade : profile.pawWhite;
  ctx.beginPath();
  ctx.ellipse(0.55, -0.22, 3.2, 1.85, -0.02, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = isFar
    ? "rgba(80, 42, 18, 0.3)"
    : "rgba(110, 56, 24, 0.28)";
  ctx.lineWidth = 0.5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(1.05, -1.2);
  ctx.quadraticCurveTo(1.55, -0.1, 1.35, 0.95);
  ctx.moveTo(2.2, -0.9);
  ctx.quadraticCurveTo(2.6, 0.0, 2.4, 0.85);
  ctx.stroke();

  if ((liftAmount > 0.32 || showBeans) && !isFar) {
    const beanAlpha = showBeans
      ? 0.85
      : clamp((liftAmount - 0.32) * 1.4, 0, 0.8);
    ctx.fillStyle = profile.nose;
    ctx.globalAlpha = beanAlpha;
    ctx.beginPath();
    ctx.ellipse(0.3, 0.9, 1.15, 0.58, 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.restore();

  ctx.strokeStyle = "rgba(35, 18, 8, 0.15)";
  ctx.lineWidth = 0.5;
  ctx.stroke();

  ctx.restore();
}

function drawDetailedTail(
  ctx: CanvasRenderingContext2D,
  nodes: Vec2[],
  profile: CatProfile,
  showRim: boolean,
  microBoost: number
) {
  if (nodes.length < 3) return;
  const n = nodes.length;
  const left: Vec2[] = [];
  const right: Vec2[] = [];
  const tf = profile.tailFluff;

  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const p = nodes[i];
    const prev = nodes[Math.max(0, i - 1)];
    const next = nodes[Math.min(n - 1, i + 1)];
    let tx = next.x - prev.x;
    let ty = next.y - prev.y;
    const len = Math.hypot(tx, ty) || 1;
    tx /= len;
    ty /= len;
    const nx = -ty;
    const ny = tx;
    const baseR =
      profile.tailStyle === "plume"
        ? (3.6 + Math.sin(t * Math.PI) * 1.35 - t * 1.1) * tf * 0.78
        : (3.4 - t * 1.05 + Math.sin(t * Math.PI) * 0.4) * tf;
    left.push({ x: p.x + nx * baseR, y: p.y + ny * baseR });
    right.push({ x: p.x - nx * baseR, y: p.y - ny * baseR });
  }

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(left[0].x, left[0].y);
  for (let i = 1; i < n; i++) {
    const p0 = left[i - 1];
    const p1 = left[i];
    ctx.quadraticCurveTo(
      p0.x,
      p0.y,
      (p0.x + p1.x) * 0.5,
      (p0.y + p1.y) * 0.5
    );
  }
  ctx.lineTo(left[n - 1].x, left[n - 1].y);

  const tip = nodes[n - 1];
  const prevTip = nodes[n - 2];
  const tipAng = Math.atan2(tip.y - prevTip.y, tip.x - prevTip.x);
  const tipR = profile.tailStyle === "plume" ? 3.1 : 2.35;
  ctx.arc(
    tip.x,
    tip.y,
    tipR,
    tipAng + Math.PI * 0.5,
    tipAng - Math.PI * 0.5,
    true
  );

  for (let i = n - 1; i >= 1; i--) {
    const p0 = right[i];
    const p1 = right[i - 1];
    ctx.quadraticCurveTo(
      p0.x,
      p0.y,
      (p0.x + p1.x) * 0.5,
      (p0.y + p1.y) * 0.5
    );
  }
  const root = nodes[0];
  const nextRoot = nodes[1];
  const rootAng = Math.atan2(nextRoot.y - root.y, nextRoot.x - root.x);
  const rootR = Math.hypot(left[0].x - root.x, left[0].y - root.y);
  ctx.arc(
    root.x,
    root.y,
    rootR,
    rootAng - Math.PI * 0.5,
    rootAng + Math.PI * 0.5,
    true
  );
  ctx.closePath();

  const tailGrad = ctx.createLinearGradient(
    nodes[0].x,
    nodes[0].y,
    tip.x,
    tip.y
  );
  if (profile.tailStyle === "plume") {
    tailGrad.addColorStop(0, "#c8bca4");
    tailGrad.addColorStop(0.35, "#877c6d");
    tailGrad.addColorStop(0.7, "#4b4644");
    tailGrad.addColorStop(1, "#1e1b1d");
    ctx.strokeStyle = "rgba(38, 32, 28, 0.36)";
    ctx.lineWidth = 1.4 * microBoost;
    ctx.stroke();
  } else {
    tailGrad.addColorStop(0, profile.furBot);
    tailGrad.addColorStop(0.55, profile.furMid);
    tailGrad.addColorStop(1, profile.furTop);
  }
  ctx.fillStyle = tailGrad;
  ctx.fill();

  ctx.save();
  ctx.clip();

  if (profile.tailStyle === "plume") {
    const sheenGrad = ctx.createLinearGradient(
      nodes[0].x,
      nodes[0].y - 5,
      tip.x,
      tip.y + 4
    );
    sheenGrad.addColorStop(0, "rgba(235, 224, 202, 0.25)");
    sheenGrad.addColorStop(0.55, "rgba(130, 118, 102, 0.08)");
    sheenGrad.addColorStop(1, "rgba(15, 13, 14, 0.35)");
    ctx.fillStyle = sheenGrad;
    ctx.fillRect(-60, -60, 120, 120);
  } else {
    ctx.fillStyle = profile.stripe;
    ctx.globalAlpha = clamp(profile.stripeAlpha + (microBoost - 1) * 0.14, 0.42, 0.7);
    for (const idxF of [1.6, 2.8, 4.0, 5.2, 6.3]) {
      const i0 = Math.floor(idxF);
      const i1 = Math.min(n - 1, i0 + 1);
      const f = idxF - i0;
      const rx = lerp(nodes[i0].x, nodes[i1].x, f);
      const ry = lerp(nodes[i0].y, nodes[i1].y, f);
      const ang = Math.atan2(
        nodes[i1].y - nodes[i0].y,
        nodes[i1].x - nodes[i0].x
      );
      ctx.save();
      ctx.translate(rx, ry);
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.ellipse(0, 0, 1.3, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = profile.creamTop;
    ctx.beginPath();
    ctx.arc(tip.x, tip.y, 3.0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  if (showRim) {
    let leftY = 0;
    let rightY = 0;
    for (let i = 1; i < n; i++) {
      leftY += left[i].y;
      rightY += right[i].y;
    }
    const topEdge = leftY <= rightY ? left : right;
    ctx.strokeStyle = profile.rimGlow;
    ctx.lineWidth = 0.85 * microBoost;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(topEdge[1].x, topEdge[1].y);
    for (let i = 2; i < n; i++) {
      const p0 = topEdge[i - 1];
      const p1 = topEdge[i];
      ctx.quadraticCurveTo(
        p0.x,
        p0.y,
        (p0.x + p1.x) * 0.5,
        (p0.y + p1.y) * 0.5
      );
    }
    ctx.stroke();
  }

  ctx.restore();
}

function drawEar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  tilt: number,
  scaleX: number,
  scaleY: number,
  profile: CatProfile,
  isFar: boolean,
  showRim: boolean,
  microBoost: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(scaleX, scaleY);

  ctx.beginPath();
  ctx.moveTo(-4.1, 1.2);
  ctx.quadraticCurveTo(-3.2, -5.8, -0.3, -9.2);
  ctx.quadraticCurveTo(0.3, -9.8, 0.9, -9.0);
  ctx.quadraticCurveTo(3.4, -5.0, 4.2, 1.6);
  ctx.closePath();

  const earGrad = ctx.createLinearGradient(0, -9.5, 0, 1.5);
  earGrad.addColorStop(0, profile.earTip);
  earGrad.addColorStop(0.3, isFar ? profile.furDark : profile.furMid);
  earGrad.addColorStop(1, isFar ? profile.furBot : profile.furTop);
  ctx.fillStyle = earGrad;
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(-2.2, 0.6);
  ctx.quadraticCurveTo(-1.4, -4.4, 0.1, -6.9);
  ctx.quadraticCurveTo(1.7, -4.0, 2.3, 0.6);
  ctx.closePath();
  ctx.fillStyle = isFar ? "#b6746f" : profile.earInner;
  ctx.fill();

  ctx.save();
  ctx.strokeStyle = profile.creamTop;
  ctx.lineCap = "round";
  if (profile.earTuftLen > 0.7) {
    ctx.globalAlpha = isFar ? 0.65 : 0.88;
    ctx.lineWidth = 0.34 * microBoost;
    ctx.beginPath();
    ctx.moveTo(-1.4, 0.4);
    ctx.quadraticCurveTo(0.4, -0.4, 2.7, -0.8);
    ctx.moveTo(-1.2, -0.8);
    ctx.quadraticCurveTo(0.7, -1.7, 2.9, -2.2);
    ctx.moveTo(-0.9, -2.1);
    ctx.quadraticCurveTo(0.6, -2.9, 2.4, -3.5);
    ctx.stroke();
  } else if (!isFar) {
    ctx.lineWidth = 0.6 * microBoost;
    ctx.beginPath();
    ctx.moveTo(-1.8, 0.4);
    ctx.quadraticCurveTo(-0.4, -0.9, 0.6, -1.1);
    ctx.moveTo(-1.2, 1.0);
    ctx.quadraticCurveTo(0.2, -0.1, 1.1, -0.2);
    ctx.stroke();
  }
  ctx.restore();

  if (!isFar && showRim) {
    ctx.strokeStyle = profile.rimGlow;
    ctx.lineWidth = 0.72 * microBoost;
    ctx.beginPath();
    ctx.moveTo(-3.8, 0.2);
    ctx.quadraticCurveTo(-2.8, -5.6, 0.1, -9.0);
    ctx.stroke();
  }
  ctx.restore();
}

function drawCatEye(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  blink: number,
  happy: number,
  sleepy: number,
  lookX: number,
  profile: CatProfile,
  petIntensity: number,
  microBoost: number
) {
  ctx.save();
  ctx.translate(x, y);

  if (happy > 0.35) {
    ctx.strokeStyle = profile.eyeRim;
    ctx.lineWidth = 1.3 * microBoost;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-rx, 0.5);
    ctx.quadraticCurveTo(0, -ry * 1.4, rx, 0.6);
    ctx.stroke();
    ctx.restore();
    return;
  }

  const effectiveSleep = Math.max(blink, sleepy);
  if (effectiveSleep > 0.72) {
    ctx.strokeStyle = profile.eyeRim;
    ctx.lineWidth = 1.1 * microBoost;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-rx * 0.95, 0.1);
    ctx.quadraticCurveTo(0, ry * 0.75, rx * 0.95, 0.05);
    ctx.stroke();
    ctx.restore();
    return;
  }

  const openFactor = clamp(1 - effectiveSleep * 0.85, 0.25, 1);

  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry * openFactor, -0.05, 0, Math.PI * 2);
  const irisGrad = ctx.createRadialGradient(
    0,
    ry * 0.3,
    0.25,
    0,
    0,
    Math.max(rx, ry) * 1.05
  );
  irisGrad.addColorStop(0, profile.irisLight);
  irisGrad.addColorStop(0.55, profile.irisMid);
  irisGrad.addColorStop(1, profile.irisOuter);
  ctx.fillStyle = irisGrad;
  ctx.fill();

  ctx.save();
  ctx.clip();

  const pupilW = rx * lerp(0.4, 0.64, petIntensity);
  const pupilH = ry * openFactor * 0.85;
  ctx.fillStyle = "#140b06";
  ctx.beginPath();
  ctx.ellipse(lookX * 0.4, 0.05, pupilW, pupilH, 0, 0, Math.PI * 2);
  ctx.fill();

  if (openFactor < 0.95) {
    const lidDrop = lerp(-ry * 1.05, ry * 0.25, 1 - openFactor);
    ctx.fillStyle = profile.furMid;
    ctx.beginPath();
    ctx.moveTo(-rx - 1, -ry - 1);
    ctx.lineTo(rx + 1, -ry - 1);
    ctx.lineTo(rx + 1, lidDrop);
    ctx.quadraticCurveTo(0, lidDrop + 0.8, -rx - 1, lidDrop);
    ctx.closePath();
    ctx.fill();
  }

  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(
    -rx * 0.34 + lookX * 0.2,
    -ry * 0.3 * openFactor,
    0.8,
    0,
    Math.PI * 2
  );
  ctx.fill();

  ctx.globalAlpha = 0.82;
  ctx.beginPath();
  ctx.arc(rx * 0.34, ry * 0.32 * openFactor, 0.36, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  ctx.restore();

  if (profile.eyeOutline === "crisp") {
    ctx.strokeStyle = profile.eyeRim;
    ctx.lineWidth = 0.72 * microBoost;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry * openFactor, -0.05, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    ctx.strokeStyle = "rgba(65, 25, 6, 0.22)";
    ctx.lineWidth = 0.45 * microBoost;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry * openFactor, -0.05, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = profile.eyeRim;
    ctx.lineWidth = 0.88 * microBoost;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.ellipse(
      0,
      0,
      rx,
      ry * openFactor,
      -0.05,
      Math.PI * 1.08,
      Math.PI * 1.94
    );
    ctx.stroke();
  }

  ctx.restore();
}

function drawDetailedCat(
  ctx: CanvasRenderingContext2D,
  anchorX: number,
  groundY: number,
  scalePx: number,
  cat: CatState,
  globalTime: number
) {
  const profile = cat.profile;
  const microBoost =
    scalePx < 0.7 ? clamp(0.75 / Math.max(0.28, scalePx), 1, 1.85) : 1;
  const w = cat.weights;
  const speedMag = Math.abs(cat.vx);
  const moveRatio = clamp(speedMag / 34, 0, 1);
  const tLocal = globalTime + cat.timeOffset;
  const breath = Math.sin(tLocal * (1.8 + w.sleep * -0.7));
  const purrVib =
    cat.petIntensity > 0.05
      ? Math.sin(globalTime * 40) * 0.2 * cat.petIntensity
      : 0;

  const strideLen = 25;
  const stanceRatio = 0.64;
  const liftH = 4.4;
  const walkBob =
    w.walk *
    Math.sin(cat.walkPhase * Math.PI * 4) *
    -0.65 *
    (0.2 + 0.8 * moveRatio);

  const pBL = getPawCycleOffset(
    cat.walkPhase + 0.0,
    stanceRatio,
    strideLen,
    liftH
  );
  const pFL = getPawCycleOffset(
    cat.walkPhase + 0.25,
    stanceRatio,
    strideLen,
    liftH
  );
  const pBR = getPawCycleOffset(
    cat.walkPhase + 0.5,
    stanceRatio,
    strideLen,
    liftH
  );
  const pFR = getPawCycleOffset(
    cat.walkPhase + 0.75,
    stanceRatio,
    strideLen,
    liftH
  );
  const gaitAmp = clamp(w.walk, 0, 1) * clamp(moveRatio * 1.4, 0.0, 1.0);

  const walkPose = {
    hipX: -13.0,
    hipY: -19.4 + walkBob * 0.7 + breath * 0.25,
    shoulderX: 10.2,
    shoulderY: -19.0 + walkBob + breath * 0.35,
    headX: 17.4,
    headY: -27.8 + walkBob * 0.8 + breath * 0.3,
    headPitch: 0.03 + cat.petIntensity * -0.13,
    flPawX: 10.6 + pFL.x * gaitAmp,
    flPawY: GROUND_PAW_Y + pFL.y * gaitAmp,
    flLift: pFL.swing * gaitAmp,
    frPawX: 11.4 + pFR.x * gaitAmp,
    frPawY: GROUND_PAW_Y + pFR.y * gaitAmp,
    frLift: pFR.swing * gaitAmp,
    blPawX: -13.6 + pBL.x * gaitAmp,
    blPawY: GROUND_PAW_Y + pBL.y * gaitAmp,
    blLift: pBL.swing * gaitAmp,
    brPawX: -12.8 + pBR.x * gaitAmp,
    brPawY: GROUND_PAW_Y + pBR.y * gaitAmp,
    brLift: pBR.swing * gaitAmp,
    backDip: 0,
  };

  const sitPose = {
    hipX: -10.2,
    hipY: -10.6 + breath * 0.2,
    shoulderX: 5.5,
    shoulderY: -23.8 + breath * 0.35,
    headX: 11.0,
    headY: -34.2 + breath * 0.35,
    headPitch:
      -0.03 + Math.sin(tLocal * 0.8) * 0.035 + cat.petIntensity * -0.11,
    flPawX: 11.4,
    flPawY: GROUND_PAW_Y,
    flLift: 0,
    frPawX: 8.6,
    frPawY: GROUND_PAW_Y,
    frLift: 0,
    blPawX: -1.6,
    blPawY: GROUND_PAW_Y,
    blLift: 0,
    brPawX: -3.6,
    brPawY: GROUND_PAW_Y,
    brLift: 0,
    backDip: 0.18,
  };

  const stretchWave = 0.5 + 0.5 * Math.sin(cat.stretchPhase);
  const stretchDip = lerp(0.5, 1.0, stretchWave);
  const stretchPose = {
    hipX: -13.0,
    hipY: -22.2 - stretchDip * 1.4,
    shoulderX: 10.6,
    shoulderY: -11.8 + (1 - stretchDip) * 1.4,
    headX: 16.8,
    headY: -17.2 + (1 - stretchDip) * 1.4,
    headPitch: 0.14,
    flPawX: 22.4 + stretchDip * 2.0,
    flPawY: GROUND_PAW_Y,
    flLift: 0,
    frPawX: 24.2 + stretchDip * 2.2,
    frPawY: GROUND_PAW_Y,
    frLift: 0,
    blPawX: -16.4,
    blPawY: GROUND_PAW_Y,
    blLift: 0,
    brPawX: -13.8,
    brPawY: GROUND_PAW_Y,
    brLift: 0,
    backDip: 0.92 * stretchDip,
  };

  const sleepPose =
    profile.sleepStyle === "sprawl"
      ? {
          hipX: -14.8,
          hipY: -5.8 + breath * 0.25,
          shoulderX: 6.8,
          shoulderY: -5.5 + breath * 0.3,
          headX: 16.4,
          headY: -5.6 + breath * 0.15,
          headPitch: 0.24,
          flPawX: 18.0,
          flPawY: -1.65,
          flLift: 0,
          frPawX: 21.8,
          frPawY: -1.65,
          frLift: 0,
          blPawX: -28.2,
          blPawY: -1.65,
          blLift: 0,
          brPawX: -25.0,
          brPawY: -1.65,
          brLift: 0,
          backDip: 0,
        }
      : {
          hipX: -8.6,
          hipY: -8.6 + breath * 0.35,
          shoulderX: 5.5,
          shoulderY: -9.8 + breath * 0.42,
          headX: 11.2,
          headY: -12.0 + breath * 0.28,
          headPitch: 0.18,
          flPawX: 13.6,
          flPawY: -1.65,
          flLift: 0,
          frPawX: 10.6,
          frPawY: -1.65,
          frLift: 0,
          blPawX: -3.0,
          blPawY: -2.6,
          blLift: 0,
          brPawX: -4.2,
          brPawY: -2.6,
          brLift: 0,
          backDip: 0,
        };

  const batP = clamp(cat.batPhase, 0, 1);
  const batRaise =
    batP < 0.34
      ? smoothstep(batP / 0.34)
      : batP < 0.64
        ? 1
        : 1 - smoothstep((batP - 0.64) / 0.36);
  const batSwipe =
    batP >= 0.3 && batP <= 0.72
      ? Math.sin(((batP - 0.3) / 0.42) * Math.PI)
      : 0;
  const playCrouch = Math.sin(tLocal * 4.2) * 0.45 + batRaise * 0.7;
  const playGaitAmp =
    clamp(w.play, 0, 1) * clamp(moveRatio * 1.45, 0, 1) * (1 - batRaise * 0.85);
  const playPose = {
    hipX: -12.6,
    hipY: -18.8 + playCrouch * 0.5 + breath * 0.2,
    shoulderX: 10.6 + batSwipe * 1.6,
    shoulderY: -14.8 + playCrouch * 0.65 - batSwipe * 0.6 + breath * 0.25,
    headX: 18.2 + batSwipe * 1.1,
    headY: -21.2 + playCrouch * 0.55 + breath * 0.2,
    headPitch: 0.24 - batRaise * 0.08 + cat.petIntensity * -0.1,
    flPawX: 10.8 + pFL.x * playGaitAmp * 0.8,
    flPawY: GROUND_PAW_Y + pFL.y * playGaitAmp * 0.7,
    flLift: pFL.swing * playGaitAmp,
    frPawX: lerp(
      13.2 + pFR.x * playGaitAmp * 0.8,
      18.6 + batSwipe * 5.4,
      Math.max(batRaise, batSwipe)
    ),
    frPawY: lerp(
      GROUND_PAW_Y + pFR.y * playGaitAmp * 0.7,
      -11.4 + batSwipe * 4.4,
      Math.max(batRaise, batSwipe)
    ),
    frLift: Math.max(pFR.swing * playGaitAmp, batRaise * 0.95),
    blPawX: -13.6 + pBL.x * playGaitAmp * 0.85,
    blPawY: GROUND_PAW_Y + pBL.y * playGaitAmp * 0.75,
    blLift: pBL.swing * playGaitAmp,
    brPawX: -12.4 + pBR.x * playGaitAmp * 0.85,
    brPawY: GROUND_PAW_Y + pBR.y * playGaitAmp * 0.75,
    brLift: pBR.swing * playGaitAmp,
    backDip: 0.22 + batRaise * 0.14,
  };

  const tp = clamp(cat.tumbleProgress, 0, 1);
  let tumbleRollAngle = 0;
  let tumbleHopY = 0;
  let tumbleTuck = 0;
  let tumbleLandSquash = 0;
  let tumbleMotionAlpha = 0;
  if (w.tumble > 0.02) {
    if (tp < 0.22) {
      const u = smoothstep(tp / 0.22);
      tumbleTuck = u * 0.88;
      tumbleRollAngle = u * 0.22;
      tumbleHopY = -1.6 * u;
    } else if (tp < 0.78) {
      const u = (tp - 0.22) / 0.56;
      const eased = smoothstep(u);
      tumbleTuck = 1.0;
      tumbleRollAngle = lerp(0.22, Math.PI * 2, eased);
      tumbleHopY = -1.6 * (1 - u) - 6.2 * Math.sin(u * Math.PI);
      tumbleMotionAlpha = Math.sin(u * Math.PI);
    } else {
      const u = smoothstep((tp - 0.78) / 0.22);
      tumbleTuck = 1 - u;
      tumbleRollAngle = Math.PI * 2;
      tumbleLandSquash = Math.sin(u * Math.PI);
    }
  }
  const crouchAmt = tp < 0.22 ? smoothstep(tp / 0.22) : 0;
  const tumblePose = {
    hipX: lerp(-12.2, -5.6, tumbleTuck),
    hipY: lerp(-18.2 + tumbleLandSquash * 2.2, -14.0, tumbleTuck) - crouchAmt * 1.2,
    shoulderX: lerp(9.8, 4.4, tumbleTuck),
    shoulderY: lerp(-17.8 + tumbleLandSquash * 2.6, -13.6, tumbleTuck) + crouchAmt * 2.2,
    headX: lerp(17.0, 5.2, tumbleTuck),
    headY: lerp(-25.8 + tumbleLandSquash * 2.2, -13.6, tumbleTuck) + crouchAmt * 1.8,
    headPitch: lerp(0.06 + tumbleLandSquash * 0.08, 0.74, tumbleTuck),
    flPawX: lerp(10.6, 4.8, tumbleTuck),
    flPawY: lerp(GROUND_PAW_Y, -6.4, tumbleTuck),
    flLift: tumbleTuck * 0.85,
    frPawX: lerp(12.2, 5.8, tumbleTuck),
    frPawY: lerp(GROUND_PAW_Y, -6.8, tumbleTuck),
    frLift: tumbleTuck * 0.9,
    blPawX: lerp(-13.2, -5.0, tumbleTuck),
    blPawY: lerp(GROUND_PAW_Y, -6.8, tumbleTuck),
    blLift: tumbleTuck * 0.85,
    brPawX: lerp(-11.8, -4.2, tumbleTuck),
    brPawY: lerp(GROUND_PAW_Y, -6.4, tumbleTuck),
    brLift: tumbleTuck * 0.9,
    backDip: lerp(0.1, -0.58, tumbleTuck),
  };

  const wSum = w.walk + w.sit + w.stretch + w.sleep + w.play + w.tumble || 1;
  const blend = (k: keyof typeof walkPose) =>
    (walkPose[k] * w.walk +
      sitPose[k] * w.sit +
      stretchPose[k] * w.stretch +
      sleepPose[k] * w.sleep +
      playPose[k] * w.play +
      tumblePose[k] * w.tumble) /
    wSum;

  const hipX = blend("hipX");
  const hipY = blend("hipY");
  const shoulderX = blend("shoulderX");
  const shoulderY = blend("shoulderY");
  const headX = blend("headX");
  const headY = blend("headY") + purrVib;
  const headPitch = blend("headPitch");
  const backDip = blend("backDip");

  const flPaw = {
    x: blend("flPawX"),
    y: blend("flPawY"),
    lift: blend("flLift"),
  };
  const frPaw = {
    x: blend("frPawX"),
    y: blend("frPawY"),
    lift: blend("frLift"),
  };
  const blPaw = {
    x: blend("blPawX"),
    y: blend("blPawY"),
    lift: blend("blLift"),
  };
  const brPaw = {
    x: blend("brPawX"),
    y: blend("brPawY"),
    lift: blend("brLift"),
  };

  const isSprawlSleep = profile.sleepStyle === "sprawl";
  const isLoafSleep = profile.sleepStyle === "loaf";

  ctx.save();
  ctx.translate(anchorX, groundY);
  ctx.scale(scalePx * cat.facingScale, scalePx);

  const airLift = clamp((-tumbleHopY * w.tumble) / 7.2, 0, 1);
  const shadowSpan =
    (lerp(17, isSprawlSleep ? 26 : 21, w.sleep) +
      w.stretch * 5 -
      w.sit * 3 -
      w.tumble * tumbleTuck * 4.5 +
      profile.fluff * 1.5) *
    lerp(1, 0.72, airLift);
  const shadowCenter =
    lerp(0, isSprawlSleep ? -2 : 0, w.sleep) + w.stretch * 3;
  const bodyGradShadow = ctx.createRadialGradient(
    shadowCenter,
    0,
    1,
    shadowCenter,
    0,
    Math.max(4, shadowSpan)
  );
  bodyGradShadow.addColorStop(
    0,
    `rgba(0, 0, 0, ${lerp(0.56, 0.24, airLift).toFixed(2)})`
  );
  bodyGradShadow.addColorStop(
    0.65,
    `rgba(0, 0, 0, ${lerp(0.22, 0.08, airLift).toFixed(2)})`
  );
  bodyGradShadow.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = bodyGradShadow;
  ctx.beginPath();
  ctx.ellipse(
    shadowCenter,
    0.1,
    Math.max(4, shadowSpan),
    2.0,
    0,
    0,
    Math.PI * 2
  );
  ctx.fill();

  const pawShadowSuppression = 1 - clamp(w.tumble * tumbleTuck * 1.2, 0, 1);
  for (const ps of [blPaw, brPaw, flPaw, frPaw]) {
    const liftAboveGround = Math.abs(ps.y - GROUND_PAW_Y);
    const alpha =
      clamp(1 - liftAboveGround / 3.2, 0, 1) *
      (1 - (isLoafSleep ? w.sleep * 0.72 : 0)) *
      pawShadowSuppression;
    if (alpha > 0.05) {
      ctx.fillStyle = `rgba(0, 0, 0, ${(0.45 * alpha).toFixed(2)})`;
      ctx.beginPath();
      ctx.ellipse(ps.x + 1.2, 0.0, 4.0, 0.9, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (SHOW_RIM) {
    ctx.fillStyle = `rgba(245, 213, 101, ${lerp(0.22, 0.08, airLift).toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(
      shadowCenter,
      0.05,
      Math.max(3, shadowSpan * 0.65),
      0.55,
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }

  const rollPivotY = -14.2;
  if (w.tumble > 0.25 && tumbleMotionAlpha > 0.06 && SHOW_PARTICLES) {
    ctx.save();
    ctx.translate(0, rollPivotY + tumbleHopY * w.tumble);
    ctx.strokeStyle = `rgba(245, 213, 101, ${(0.42 * tumbleMotionAlpha * w.tumble).toFixed(2)})`;
    ctx.lineWidth = 1.05 * microBoost;
    ctx.lineCap = "round";
    const arcBase = tumbleRollAngle - 1.35;
    ctx.beginPath();
    ctx.arc(0, 0, 15.8 + profile.fluff * 1.4, arcBase, arcBase + 1.1);
    ctx.stroke();
    ctx.strokeStyle = `rgba(255, 236, 165, ${(0.28 * tumbleMotionAlpha * w.tumble).toFixed(2)})`;
    ctx.lineWidth = 0.72 * microBoost;
    ctx.beginPath();
    ctx.arc(
      0,
      0,
      13.0 + profile.fluff * 1.0,
      arcBase + 2.5,
      arcBase + 3.45
    );
    ctx.stroke();
    ctx.restore();
  }

  ctx.save();
  if (
    w.tumble > 0.01 &&
    (Math.abs(tumbleRollAngle) > 0.002 || Math.abs(tumbleHopY) > 0.02)
  ) {
    ctx.translate(0, rollPivotY + tumbleHopY * w.tumble);
    ctx.rotate(tumbleRollAngle * w.tumble);
    ctx.translate(0, -rollPivotY);
  }

  // Cauda
  const tailNodes: Vec2[] = [];
  const tailBaseX =
    hipX - 1.4 + (isLoafSleep ? w.sleep * -2.2 : w.sleep * -1.8);
  const tailBaseY =
    hipY - 2.6 + w.sit * 4.5 + w.sleep * (isLoafSleep ? 3.2 : 1.4);
  const wag =
    Math.sin(tLocal * (2.2 + cat.petIntensity * 2.2)) *
    (1.7 + cat.petIntensity * 1.6);
  const wagSlow = Math.sin(tLocal * 1.2) * 2.0;
  const playWag = Math.sin(tLocal * 5.2) * 3.2;

  for (let i = 0; i <= 8; i++) {
    const t = i / 8;
    const wX =
      tailBaseX -
      t * 15.8 -
      Math.sin(t * Math.PI * 0.9) * 3.5 +
      wag * t * t +
      cat.tailHistoryTilt * t * 3.5;
    const wY =
      tailBaseY -
      Math.sin(t * Math.PI * 0.58) * 19.5 +
      t * 1.8 +
      Math.cos(tLocal * 2.2 - t * 2.8) * 1.1 * t;

    const sX =
      profile.tailStyle === "plume"
        ? lerp(tailBaseX - 2.2, 11.2, t) - Math.sin(t * Math.PI) * 1.5
        : tailBaseX - Math.sin(t * 2.1) * 15.2 + wagSlow * t * t * 0.8;
    const sY =
      profile.tailStyle === "plume"
        ? lerp(tailBaseY + 1.8, -3.4, smoothstep(t * 0.95)) -
          Math.sin(t * Math.PI) * 0.9
        : lerp(tailBaseY + 2.4, -2.5, smoothstep(t * 1.3)) -
          Math.sin(t * Math.PI) * 1.4;

    const stX =
      tailBaseX -
      t * 9.5 +
      Math.sin(t * 3.2) * 2.2 +
      Math.sin(tLocal * 10) * 0.4 * t;
    const stY = tailBaseY - t * 23.0;

    let slX: number;
    let slY: number;
    if (isSprawlSleep) {
      slX = tailBaseX - t * 16.5;
      slY =
        lerp(tailBaseY, -2.4, smoothstep(t * 1.15)) -
        Math.sin(t * Math.PI) * 1.2;
    } else {
      const slAng = lerp(Math.PI * 1.05, -Math.PI * 0.08, t);
      slX = 1.5 + Math.cos(slAng) * lerp(15.5, 14.5, t);
      slY = -4.2 + Math.sin(slAng) * -1.8 + t * 1.4;
    }

    const plX =
      tailBaseX - t * 13.5 - Math.sin(t * Math.PI) * 3.6 + playWag * t * t;
    const plY =
      tailBaseY -
      Math.sin(t * Math.PI * 0.68) * 19.5 +
      Math.sin(t * Math.PI * 1.4) * 2.5;

    const tbAng = lerp(Math.PI * 0.95, Math.PI * 0.25, t);
    const tbX = lerp(
      tailBaseX - t * 10.5,
      hipX - 1.2 + Math.cos(tbAng) * 5.2,
      tumbleTuck
    );
    const tbY = lerp(
      tailBaseY - Math.sin(t * Math.PI * 0.55) * 14.0,
      hipY - 0.8 + Math.sin(tbAng) * 5.0,
      tumbleTuck
    );

    tailNodes.push({
      x:
        (wX * w.walk +
          sX * w.sit +
          stX * w.stretch +
          slX * w.sleep +
          plX * w.play +
          tbX * w.tumble) /
        wSum,
      y:
        (wY * w.walk +
          sY * w.sit +
          stY * w.stretch +
          slY * w.sleep +
          plY * w.play +
          tbY * w.tumble) /
        wSum,
    });
  }

  const tailInFront =
    (profile.tailStyle === "plume" && (w.sit >= 0.55 || w.sleep >= 0.55)) ||
    (isLoafSleep && w.sleep >= 0.55);

  if (!tailInFront) {
    drawDetailedTail(ctx, tailNodes, profile, SHOW_RIM, microBoost);
  }

  // Pernas do lado distante (BL e FL)
  const limbAlpha = isLoafSleep ? clamp(1 - w.sleep * 1.5, 0, 1) : 1;
  if (limbAlpha > 0.06) {
    ctx.save();
    ctx.globalAlpha = limbAlpha;

    const sprawlFactor = isSprawlSleep ? w.sleep : 0;
    const blKneeStandX =
      lerp(hipX + 4.0, blPaw.x - 1.0, 0.25) + w.sit * 3.2;
    const blKneeStandY = Math.min(
      -2.8,
      lerp(hipY + 5.8, blPaw.y - 3.6, 0.25) - w.sit * 2.2
    );
    const blKneeX = lerp(
      blKneeStandX,
      lerp(hipX - 1.5, blPaw.x, 0.38),
      sprawlFactor
    );
    const blKneeY = lerp(
      blKneeStandY,
      lerp(hipY + 1.8, blPaw.y - 1.2, 0.38),
      sprawlFactor
    );
    const blHockIK = solveIK2D(
      blKneeX,
      blKneeY,
      blPaw.x,
      blPaw.y,
      7.6,
      7.4,
      1
    );
    const blHockX = lerp(
      blHockIK.jx,
      lerp(blKneeX, blPaw.x, 0.52),
      sprawlFactor
    );
    const blHockY = lerp(
      Math.min(blHockIK.jy, -2.0),
      lerp(blKneeY, blPaw.y, 0.52) - 0.3,
      sprawlFactor
    );
    const blEndX = lerp(blHockIK.ex, blPaw.x, sprawlFactor);
    const blEndY = lerp(blHockIK.ey, blPaw.y, sprawlFactor);
    drawOrganicLimb(
      ctx,
      [
        { x: hipX + 0.8, y: hipY + 0.8 },
        { x: blKneeX, y: blKneeY },
        { x: blHockX, y: blHockY },
        { x: blEndX, y: blEndY },
      ],
      [4.5 + profile.fluff * 0.6, 3.3 + profile.fluff * 0.4, 2.25, 1.85],
      profile,
      true,
      clamp(-blPaw.lift * 0.35, -0.4, 0.2),
      blPaw.lift,
      true,
      false
    );

    const flArmIK = solveIK2D(
      shoulderX + 0.6,
      shoulderY + 1.4,
      flPaw.x,
      flPaw.y,
      10.2,
      10.6,
      1
    );
    const flElbowY = Math.min(flArmIK.jy, -2.35);
    drawOrganicLimb(
      ctx,
      [
        { x: shoulderX + 0.6, y: shoulderY + 1.4 },
        { x: flArmIK.jx, y: flElbowY },
        { x: flArmIK.ex, y: flArmIK.ey },
      ],
      [3.8 + profile.fluff * 0.5, 2.55 + profile.fluff * 0.3, 1.85],
      profile,
      true,
      clamp(-flPaw.lift * 0.42, -0.45, 0.25),
      flPaw.lift,
      false,
      false
    );
    ctx.restore();
  }

  // Tronco
  ctx.save();
  const midX = (hipX + shoulderX) * 0.5;
  const midY = (hipY + shoulderY) * 0.5;
  const bodyArch =
    backDip * 6.0 - w.sleep * (isSprawlSleep ? 1.8 : 3.0) - w.sit * 1.2;
  const fluffPad = profile.fluff * 1.35;

  const rumpX =
    hipX - 5.2 - (isLoafSleep ? w.sleep * 2.5 : w.sleep * 1.0) - fluffPad * 0.8;
  const rumpY =
    hipY - 0.8 + w.sit * 4.8 + w.sleep * (isSprawlSleep ? 1.2 : 2.4);
  const backPeakX = midX - 1.5;
  const backPeakY =
    midY -
    8.2 -
    fluffPad +
    bodyArch -
    breath * 0.45 -
    w.sleep * (isLoafSleep ? 1.8 : 0.4);
  const neckTopX = shoulderX + 1.2;
  const neckTopY = shoulderY - 6.8 - fluffPad * 0.5 + w.sleep * 1.4;
  const chestFrontX =
    shoulderX +
    6.4 +
    profile.bibSize * 1.8 +
    w.sleep * (isLoafSleep ? 2.2 : 1.0);
  const chestFrontY =
    shoulderY + 1.8 - w.sit * 1.5 + w.sleep * (isSprawlSleep ? 1.0 : 2.5);
  const bellyMidX = midX + 0.5;
  const bellyMidY = Math.min(
    -1.8,
    midY +
      6.6 +
      fluffPad * 0.6 +
      w.sit * 3.5 +
      w.stretch * 2.2 +
      w.sleep * (isSprawlSleep ? -1.4 : 1.4) +
      breath * 0.35
  );
  const groinX = hipX + 0.5;
  const groinY = Math.min(
    -1.9,
    hipY + 5.6 + w.sit * 2.8 + w.sleep * (isSprawlSleep ? -0.8 : 2.0)
  );

  ctx.beginPath();
  ctx.moveTo(rumpX, rumpY);
  ctx.bezierCurveTo(
    rumpX - 1.8,
    rumpY - 6.5,
    backPeakX - 7.5,
    backPeakY - 1.0,
    backPeakX,
    backPeakY
  );
  ctx.bezierCurveTo(
    backPeakX + 7.5,
    backPeakY + 0.6,
    neckTopX - 3.0,
    neckTopY - 1.0,
    neckTopX,
    neckTopY
  );
  ctx.quadraticCurveTo(
    chestFrontX + 1.4,
    neckTopY + 3.2,
    chestFrontX,
    chestFrontY
  );
  ctx.bezierCurveTo(
    chestFrontX - 1.5,
    bellyMidY + 0.5,
    bellyMidX + 6.0,
    bellyMidY + 0.8,
    bellyMidX,
    bellyMidY
  );
  ctx.bezierCurveTo(
    bellyMidX - 6.0,
    bellyMidY - 0.5,
    groinX + 2.5,
    groinY + 1.0,
    groinX,
    groinY
  );
  ctx.quadraticCurveTo(rumpX + 1.5, rumpY + 4.8, rumpX, rumpY);
  ctx.closePath();

  const torsoGrad = ctx.createLinearGradient(
    0,
    backPeakY - 2,
    0,
    bellyMidY + 2
  );
  torsoGrad.addColorStop(0, profile.furBot);
  torsoGrad.addColorStop(profile.fluff ? 0.45 : 0.0, profile.furTop);
  torsoGrad.addColorStop(0.75, profile.furMid);
  torsoGrad.addColorStop(1, profile.fluff ? profile.furTop : profile.furBot);
  ctx.fillStyle = torsoGrad;
  ctx.fill();

  ctx.save();
  ctx.clip();

  const creamGrad = ctx.createLinearGradient(
    chestFrontX,
    neckTopY,
    groinX,
    bellyMidY
  );
  creamGrad.addColorStop(0, profile.creamTop);
  creamGrad.addColorStop(1, profile.creamBot);
  ctx.fillStyle = creamGrad;

  if (profile.bibSize > 0.7) {
    ctx.beginPath();
    ctx.moveTo(chestFrontX + 4.0, shoulderY - 6.5);
    ctx.quadraticCurveTo(
      chestFrontX + 1.5,
      bellyMidY + 4.0,
      shoulderX - 3.2,
      bellyMidY + 2.0
    );
    ctx.quadraticCurveTo(
      shoulderX - 3.8,
      shoulderY - 1.0,
      shoulderX + 0.2,
      shoulderY - 5.5
    );
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(chestFrontX + 3, shoulderY - 3.5);
    ctx.quadraticCurveTo(
      chestFrontX - 1.5,
      bellyMidY + 3.5,
      groinX - 3.5,
      bellyMidY + 2.5
    );
    ctx.quadraticCurveTo(
      bellyMidX - 1.0,
      bellyMidY - 4.2,
      shoulderX + 1.5,
      shoulderY + 2.2
    );
    ctx.closePath();
    ctx.fill();
  }

  ctx.fillStyle = profile.stripe;
  ctx.globalAlpha = clamp(profile.stripeAlpha + (microBoost - 1) * 0.14, 0.42, 0.8);
  for (let si = 0; si < 5; si++) {
    const sx = lerp(rumpX + 4, neckTopX - 2, (si + 0.6) / 5.4);
    const sy = lerp(backPeakY - 1, neckTopY + 1, si * 0.12) - 1.5;
    const curveDx = -2.2 + si * 0.45;
    const sLen = 9.4 + (si % 2 === 0 ? 1.8 : -0.6);
    ctx.beginPath();
    ctx.moveTo(sx - 1.35, sy);
    ctx.quadraticCurveTo(
      sx + curveDx,
      sy + sLen * 0.55,
      sx + curveDx * 1.4,
      sy + sLen
    );
    ctx.quadraticCurveTo(sx + curveDx + 1.8, sy + sLen * 0.5, sx + 1.45, sy);
    ctx.closePath();
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  if (profile.fluff > 0.5) {
    ctx.fillStyle = profile.creamTop;
    ctx.beginPath();
    ctx.arc(chestFrontX - 0.6, shoulderY + 0.5, 2.2, 0, Math.PI * 2);
    ctx.arc(chestFrontX - 1.2, shoulderY + 3.2, 1.9, 0, Math.PI * 2);
    ctx.fill();
  }

  if (SHOW_RIM) {
    ctx.strokeStyle = profile.rimGlow;
    ctx.lineWidth = 1.0 * microBoost;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(rumpX + 0.5, rumpY - 2.5);
    ctx.bezierCurveTo(
      rumpX - 1.2,
      rumpY - 6.8,
      backPeakX - 7.0,
      backPeakY - 1.0,
      backPeakX,
      backPeakY
    );
    ctx.bezierCurveTo(
      backPeakX + 7.0,
      backPeakY + 0.6,
      neckTopX - 3.0,
      neckTopY - 1.0,
      neckTopX,
      neckTopY
    );
    ctx.stroke();
  }

  ctx.strokeStyle = "rgba(35, 18, 8, 0.2)";
  ctx.lineWidth = 0.6;
  ctx.stroke();
  ctx.restore();

  // Pernas do lado próximo (BR e FR)
  if (limbAlpha > 0.06) {
    ctx.save();
    ctx.globalAlpha = limbAlpha;

    const sprawlFactor = isSprawlSleep ? w.sleep : 0;
    const brKneeStandX =
      lerp(hipX + 4.4, brPaw.x - 0.8, 0.26) + w.sit * 3.6;
    const brKneeStandY = Math.min(
      -2.8,
      lerp(hipY + 5.8, brPaw.y - 3.6, 0.26) - w.sit * 2.2
    );
    const brKneeX = lerp(
      brKneeStandX,
      lerp(hipX - 1.5, brPaw.x, 0.38),
      sprawlFactor
    );
    const brKneeY = lerp(
      brKneeStandY,
      lerp(hipY + 1.8, brPaw.y - 1.2, 0.38),
      sprawlFactor
    );
    const brHockIK = solveIK2D(
      brKneeX,
      brKneeY,
      brPaw.x,
      brPaw.y,
      7.6,
      7.4,
      1
    );
    const brHockX = lerp(
      brHockIK.jx,
      lerp(brKneeX, brPaw.x, 0.52),
      sprawlFactor
    );
    const brHockY = lerp(
      Math.min(brHockIK.jy, -2.0),
      lerp(brKneeY, brPaw.y, 0.52) - 0.3,
      sprawlFactor
    );
    const brEndX = lerp(brHockIK.ex, brPaw.x, sprawlFactor);
    const brEndY = lerp(brHockIK.ey, brPaw.y, sprawlFactor);
    drawOrganicLimb(
      ctx,
      [
        { x: hipX + 0.5, y: hipY + 0.5 },
        { x: brKneeX, y: brKneeY },
        { x: brHockX, y: brHockY },
        { x: brEndX, y: brEndY },
      ],
      [4.9 + profile.fluff * 0.65, 3.55 + profile.fluff * 0.45, 2.35, 1.9],
      profile,
      false,
      clamp(-brPaw.lift * 0.35, -0.4, 0.2),
      brPaw.lift,
      true,
      sprawlFactor > 0.55
    );

    const frArmIK = solveIK2D(
      shoulderX + 0.3,
      shoulderY + 1.2,
      frPaw.x,
      frPaw.y,
      10.2,
      10.6,
      1
    );
    const frElbowY = Math.min(frArmIK.jy, -2.35);
    drawOrganicLimb(
      ctx,
      [
        { x: shoulderX + 0.3, y: shoulderY + 1.2 },
        { x: frArmIK.jx, y: frElbowY },
        { x: frArmIK.ex, y: frArmIK.ey },
      ],
      [3.9 + profile.fluff * 0.55, 2.7 + profile.fluff * 0.35, 1.9],
      profile,
      false,
      clamp(-frPaw.lift * 0.42, -0.45, 0.25),
      frPaw.lift,
      false,
      false
    );
    ctx.restore();
  } else {
    ctx.save();
    ctx.fillStyle = profile.pawWhite;
    ctx.beginPath();
    ctx.ellipse(flPaw.x - 0.6, flPaw.y - 0.4, 3.3, 1.75, 0.04, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Cabeça
  ctx.save();
  ctx.translate(headX, headY);
  ctx.rotate(headPitch);

  const earRelax =
    w.sleep * 0.22 +
    cat.petIntensity * 0.14 +
    w.tumble * tumbleTuck * 0.35 -
    w.play * 0.12;
  drawEar(
    ctx,
    2.8,
    -6.2,
    0.28 + earRelax + cat.earTwitchR,
    0.86,
    0.92,
    profile,
    true,
    false,
    microBoost
  );

  const cheekBulge = profile.cheekFluff * 1.4;
  ctx.beginPath();
  ctx.moveTo(-7.2 - cheekBulge * 0.5, -3.5);
  ctx.bezierCurveTo(-6.8, -9.2, 1.8, -10.0, 5.8, -6.2);
  ctx.quadraticCurveTo(8.5, -3.8, 8.6, -1.2);
  ctx.quadraticCurveTo(10.5, 0.4, 9.6, 2.6);
  ctx.quadraticCurveTo(8.5, 5.4, 4.2, 6.2 + cheekBulge * 0.3);
  ctx.bezierCurveTo(
    0.2,
    6.8 + cheekBulge * 0.4,
    -5.2 - cheekBulge,
    6.2 + cheekBulge * 0.3,
    -8.0 - cheekBulge,
    3.0
  );
  ctx.quadraticCurveTo(-9.2 - cheekBulge, 1.2, -7.8 - cheekBulge * 0.5, -0.4);
  ctx.quadraticCurveTo(-8.4 - cheekBulge * 0.4, -2.0, -7.2 - cheekBulge * 0.5, -3.5);
  ctx.closePath();

  const headGrad = ctx.createRadialGradient(1.5, -2.8, 1.5, 0.5, 0, 12.0);
  headGrad.addColorStop(0, profile.furTop);
  headGrad.addColorStop(0.62, profile.furMid);
  headGrad.addColorStop(1, profile.furBot);
  ctx.fillStyle = headGrad;
  ctx.fill();

  ctx.save();
  ctx.clip();

  ctx.fillStyle = profile.creamTop;
  ctx.beginPath();
  ctx.ellipse(6.5, 3.0, 4.2, 3.2, -0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(
    -1.4,
    5.1,
    5.2 + cheekBulge * 1.1,
    2.7 + cheekBulge * 0.6,
    0.1,
    0,
    Math.PI * 2
  );
  ctx.fill();
  if (profile.cheekFluff > 0.5) {
    ctx.beginPath();
    ctx.ellipse(-5.5, 3.2, 3.8, 2.8, -0.25, 0, Math.PI * 2);
    ctx.fill();
  }

  if (profile.noseBridge) {
    ctx.fillStyle = profile.noseBridge;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.moveTo(4.0, -3.8);
    ctx.quadraticCurveTo(6.8, -3.5, 8.2, 0.8);
    ctx.lineTo(5.6, 1.5);
    ctx.quadraticCurveTo(4.2, -1.2, 3.2, -3.2);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  ctx.strokeStyle = profile.stripe;
  ctx.lineWidth = (profile.fluff ? 1.0 : 0.82) * microBoost;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.globalAlpha = clamp(profile.stripeAlpha + 0.08, 0.45, 0.85);
  ctx.beginPath();
  ctx.moveTo(0.4, -6.6);
  ctx.quadraticCurveTo(1.1, -5.2, 1.4, -4.4);
  ctx.quadraticCurveTo(2.0, -5.4, 2.5, -6.1);
  ctx.quadraticCurveTo(3.1, -5.2, 3.5, -4.3);
  ctx.quadraticCurveTo(4.0, -5.2, 4.5, -6.4);
  ctx.stroke();

  ctx.lineWidth = 0.82 * microBoost;
  ctx.beginPath();
  ctx.moveTo(-1.0, 0.2);
  ctx.quadraticCurveTo(-3.8, 0.8, -5.8, 0.2);
  ctx.moveTo(-0.8, 1.8);
  ctx.quadraticCurveTo(-3.6, 2.8, -6.0, 2.4);
  ctx.stroke();
  ctx.globalAlpha = 1;

  if (cat.petIntensity > 0.1) {
    ctx.fillStyle = `rgba(244, 130, 120, ${(0.36 * cat.petIntensity).toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(0.4, 2.1, 2.1, 1.1, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  if (SHOW_RIM) {
    ctx.strokeStyle = profile.rimGlow;
    ctx.lineWidth = 0.92 * microBoost;
    ctx.beginPath();
    ctx.moveTo(-6.6, -4.2);
    ctx.bezierCurveTo(-5.8, -8.8, 1.8, -9.5, 5.5, -6.0);
    ctx.stroke();
  }

  ctx.strokeStyle = "rgba(35, 18, 8, 0.22)";
  ctx.lineWidth = 0.55;
  ctx.stroke();

  drawEar(
    ctx,
    -3.5,
    -5.6,
    -0.26 - earRelax * 0.7 + cat.earTwitchL,
    1.0,
    1.0,
    profile,
    false,
    SHOW_RIM,
    microBoost
  );

  const sleepyAmt = Math.max(w.sleep, w.stretch * 0.78);
  const lookX = clamp(cat.lookBias, -1, 1);
  const playExcite = Math.max(cat.petIntensity, w.play * 0.85);
  drawCatEye(
    ctx,
    6.2,
    -1.6,
    1.45,
    2.0,
    cat.resolvedBlink,
    cat.petIntensity,
    sleepyAmt,
    lookX,
    profile,
    playExcite,
    microBoost
  );
  drawCatEye(
    ctx,
    1.6,
    -1.1,
    1.95,
    2.25,
    cat.resolvedBlink,
    cat.petIntensity,
    sleepyAmt,
    lookX,
    profile,
    playExcite,
    microBoost
  );

  ctx.fillStyle = profile.nose;
  ctx.beginPath();
  ctx.moveTo(7.4, 0.7);
  ctx.quadraticCurveTo(8.7, 0.4, 9.2, 0.9);
  ctx.quadraticCurveTo(8.7, 2.2, 8.2, 2.2);
  ctx.quadraticCurveTo(7.6, 1.7, 7.4, 0.7);
  ctx.closePath();
  ctx.fill();
  if (profile.eyeOutline === "crisp") {
    ctx.strokeStyle = "#2b1915";
    ctx.lineWidth = 0.38 * microBoost;
    ctx.stroke();
  }

  ctx.fillStyle = "rgba(255, 255, 255, 0.65)";
  ctx.beginPath();
  ctx.arc(8.15, 1.0, 0.32, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "#5a2b17";
  ctx.lineWidth = 0.68;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(8.2, 2.2);
  ctx.lineTo(8.2, 2.9);
  ctx.moveTo(6.9, 3.1);
  ctx.quadraticCurveTo(7.6, 3.8, 8.2, 2.9);
  ctx.quadraticCurveTo(8.8, 3.7, 9.3, 2.9);
  ctx.stroke();

  const wFlutter =
    Math.sin(tLocal * 3.8) * 0.32 + clamp(cat.vx, -40, 40) * -0.015;
  const wLen =
    (profile.fluff ? 1.32 : 1.0) * (1 - w.tumble * tumbleTuck * 0.42);
  ctx.strokeStyle = "rgba(255, 250, 240, 0.8)";
  ctx.lineWidth = 0.45 * microBoost;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(6.4, 2.1);
  ctx.quadraticCurveTo(1.5, 1.2 + wFlutter, -3.2 * wLen, 2.6 + wFlutter * 1.4);
  ctx.moveTo(6.2, 2.7);
  ctx.quadraticCurveTo(1.2, 2.8 + wFlutter, -3.6 * wLen, 4.6 + wFlutter * 1.6);
  ctx.moveTo(6.5, 3.3);
  ctx.quadraticCurveTo(2.0, 4.1 + wFlutter, -2.2 * wLen, 6.4 + wFlutter * 1.5);
  ctx.moveTo(9.1, 2.0);
  ctx.quadraticCurveTo(12.2, 1.5 + wFlutter, 15.2 * wLen, 2.6 + wFlutter);
  ctx.moveTo(9.0, 2.6);
  ctx.quadraticCurveTo(12.0, 2.9 + wFlutter, 14.8 * wLen, 4.3 + wFlutter);
  ctx.moveTo(1.6, -4.1);
  ctx.quadraticCurveTo(0.2, -7.2 * wLen, -1.6 * wLen, -8.5 * wLen);
  ctx.stroke();

  ctx.restore();

  if (tailInFront) {
    drawDetailedTail(ctx, tailNodes, profile, SHOW_RIM, microBoost);
  }

  ctx.restore();

  if (SHOW_PARTICLES && cat.particles.length > 0) {
    ctx.scale(cat.facingScale, 1);
    for (const pt of cat.particles) {
      const pNorm = pt.life / pt.maxLife;
      const alpha =
        pNorm < 0.2 ? pNorm / 0.2 : clamp(1 - (pNorm - 0.2) / 0.8, 0, 1);
      ctx.save();
      ctx.translate(pt.ox, pt.oy);
      ctx.scale(pt.scale, pt.scale);
      ctx.globalAlpha = alpha;

      if (pt.kind === "heart") {
        ctx.fillStyle = "#f5d565";
        ctx.beginPath();
        ctx.moveTo(0, 1.2);
        ctx.bezierCurveTo(-2.5, -1.0, -2.8, -3.2, -1.1, -3.2);
        ctx.bezierCurveTo(-0.3, -3.2, 0, -2.4, 0, -2.1);
        ctx.bezierCurveTo(0, -2.4, 0.3, -3.2, 1.1, -3.2);
        ctx.bezierCurveTo(2.8, -3.2, 2.5, -1.0, 0, 1.2);
        ctx.fill();
      } else if (pt.kind === "sparkle") {
        ctx.fillStyle = "#fce68a";
        ctx.beginPath();
        ctx.moveTo(0, -2.8);
        ctx.quadraticCurveTo(0.3, -0.3, 2.8, 0);
        ctx.quadraticCurveTo(0.3, 0.3, 0, 2.8);
        ctx.quadraticCurveTo(-0.3, 0.3, -2.8, 0);
        ctx.quadraticCurveTo(-0.3, -0.3, 0, -2.8);
        ctx.fill();
      } else if (pt.kind === "z") {
        ctx.fillStyle = "#f5d565";
        ctx.font = "700 5.5px ui-sans-serif, system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("z", 0, 0);
      }
      ctx.restore();
    }
  }

  ctx.restore();
}

function stepCat(
  cat: CatState,
  other: CatState,
  yarn: YarnState,
  dt: number,
  width: number
) {
  cat.minX = 36;
  cat.maxX = Math.max(140, width - 36);
  cat.x = clamp(cat.x, cat.minX, cat.maxX);

  if (cat.petTimer > 0) cat.petTimer = Math.max(0, cat.petTimer - dt);
  cat.petIntensity = lerp(
    cat.petIntensity,
    cat.petTimer > 0 ? 1 : 0,
    Math.min(1, dt * 8)
  );

  if (cat.greetCooldown > 0)
    cat.greetCooldown = Math.max(0, cat.greetCooldown - dt);
  if (cat.greetTimer > 0) cat.greetTimer = Math.max(0, cat.greetTimer - dt);
  if (cat.batCooldown > 0) cat.batCooldown = Math.max(0, cat.batCooldown - dt);

  if (cat.batPhase > 0) {
    cat.batPhase +=
      dt * 2.9 * lerp(0.8, 1.35, clamp((SPEED_MUL - 0.2) / 1.3, 0, 1));
    if (cat.batPhase >= 0.42 && !cat.batStruck) {
      batYarn(cat, other, yarn, width, 1.0);
      cat.batStruck = true;
    }
    if (cat.batPhase >= 1) {
      cat.batPhase = 0;
      cat.batStruck = false;
      cat.batCooldown = 0.72 + Math.random() * 0.45;
    }
  }

  cat.blinkTimer -= dt;
  if (cat.blinkTimer <= 0) {
    cat.blinkAmount += dt * 10;
    if (cat.blinkAmount >= 2.0) {
      cat.blinkAmount = 0;
      if (!cat.doubleBlinkQueued && Math.random() < 0.28) {
        cat.doubleBlinkQueued = true;
        cat.blinkTimer = 0.16;
      } else {
        cat.doubleBlinkQueued = false;
        cat.blinkTimer = 2.6 + Math.random() * 3.8;
      }
    }
  }
  cat.resolvedBlink =
    cat.blinkAmount > 0
      ? Math.sin(clamp(cat.blinkAmount, 0, 2) * Math.PI * 0.5)
      : 0;

  cat.earTimer -= dt;
  if (cat.earTimer <= 0) {
    if (Math.random() < 0.55) {
      cat.earTwitchL = (Math.random() - 0.5) * 0.22;
    } else {
      cat.earTwitchR = (Math.random() - 0.5) * 0.22;
    }
    cat.earTimer = 2.0 + Math.random() * 3.5;
  }
  if (
    cat.activePose === "sleep" &&
    yarn.active &&
    Math.abs(yarn.x - cat.x) < 28 &&
    Math.abs(yarn.vx) > 25
  ) {
    cat.earTwitchR = 0.22;
  }
  cat.earTwitchL = lerp(cat.earTwitchL, 0, Math.min(1, dt * 7));
  cat.earTwitchR = lerp(cat.earTwitchR, 0, Math.min(1, dt * 7));

  for (let i = cat.particles.length - 1; i >= 0; i--) {
    const pt = cat.particles[i];
    const lifeMul = pt.kind === "z" && cat.activePose !== "sleep" ? 3.5 : 1;
    pt.life += dt * lifeMul;
    pt.ox += pt.vx * dt;
    pt.oy += pt.vy * dt;
    if (pt.life >= pt.maxLife) cat.particles.splice(i, 1);
  }

  const distOther = Math.abs(cat.x - other.x);

  if (cat.userTargetX !== null) {
    cat.tumbleActive = false;
    cat.activePose = "walk";
  } else if (cat.tumbleActive) {
    cat.activePose = "tumble";
  } else if (yarn.active && cat.autoStage !== "sleep") {
    cat.activePose = "play";
  } else if (cat.greetTimer > 0) {
    cat.activePose = "sit";
  } else {
    cat.autoTimer -= dt * Math.max(0.45, SPEED_MUL * 1.15);
    if (cat.autoTimer <= 0) {
      cat.autoStepCount++;
      if (cat.autoStage === "play") {
        const nextStage: LazyPoseKey = Math.random() < 0.4 ? "sleep" : "sit";
        cat.autoStage = nextStage;
        cat.autoTimer = randRange(LAZY_DURATIONS[nextStage]);
      } else if (cat.autoStage === "walk") {
        if (distOther < 54) {
          cat.autoTimer = 1.15;
        } else {
          const surprise = Math.random();
          if (surprise < 0.08 && !other.tumbleActive && !yarn.active) {
            triggerTumble(cat, 0);
          } else if (surprise < 0.15 && !yarn.active && yarn.cooldown <= 0) {
            spawnYarn(
              yarn,
              width,
              clamp(cat.x + cat.dir * 26, 44, width - 44),
              cat.dir,
              9.5 + Math.random() * 3.5
            );
            cat.autoStage = "play";
            cat.autoTimer = 6.0;
          } else {
            const r = cat.autoStepCount % 5;
            if (r === 2) {
              cat.autoStage = "stretch";
              cat.autoTimer = randRange(LAZY_DURATIONS.stretch);
            } else if (r === 1 || r === 4) {
              cat.autoStage = "sleep";
              cat.autoTimer = randRange(LAZY_DURATIONS.sleep);
            } else {
              cat.autoStage = "sit";
              cat.autoTimer = randRange(LAZY_DURATIONS.sit);
            }
          }
        }
      } else {
        const startWalk = () => {
          cat.autoStage = "walk";
          cat.autoTimer = randRange(LAZY_DURATIONS.walk);
          if (cat.x > cat.maxX - 45) cat.dir = -1;
          else if (cat.x < cat.minX + 45) cat.dir = 1;
          else cat.dir = Math.random() < 0.5 ? 1 : -1;
        };

        if (cat.autoStage === "sit") {
          const roll = Math.random();
          if (roll < 0.08 && !other.tumbleActive && !yarn.active) {
            triggerTumble(cat, 0);
          } else if (roll < 0.15 && !yarn.active && yarn.cooldown <= 0) {
            spawnYarn(
              yarn,
              width,
              clamp(cat.x + cat.dir * 26, 44, width - 44),
              cat.dir,
              9.5 + Math.random() * 3.5
            );
            cat.autoStage = "play";
            cat.autoTimer = 6.0;
          } else if (roll < 0.56) {
            cat.autoStage = "sleep";
            cat.autoTimer = randRange(LAZY_DURATIONS.sleep);
          } else if (roll < 0.72) {
            cat.autoStage = "stretch";
            cat.autoTimer = randRange(LAZY_DURATIONS.stretch);
          } else {
            startWalk();
          }
        } else if (cat.autoStage === "stretch") {
          if (Math.random() < 0.55) {
            cat.autoStage = "sleep";
            cat.autoTimer = randRange(LAZY_DURATIONS.sleep);
          } else {
            startWalk();
          }
        } else {
          if (Math.random() < 0.5) {
            cat.autoStage = "stretch";
            cat.autoTimer = randRange(LAZY_DURATIONS.stretch);
          } else {
            startWalk();
          }
        }
      }
    }
    cat.activePose = cat.tumbleActive ? "tumble" : cat.autoStage;
  }

  if (cat.activePose === "tumble" && cat.tumbleActive) {
    const tumbleRate =
      (1 / 1.15) * lerp(0.75, 1.35, clamp((SPEED_MUL - 0.2) / 1.3, 0, 1));
    cat.tumbleProgress += dt * tumbleRate;
    if (cat.tumbleProgress >= 0.45 && !cat.tumbleSparkled) {
      cat.tumbleSparkled = true;
      spawnPlaySparkles(cat, 0, -16, 3);
    }
    if (cat.tumbleProgress >= 1) {
      cat.tumbleActive = false;
      cat.tumbleProgress = 0;
      cat.tumbleSparkled = false;
      const nextStage: LazyPoseKey = Math.random() < 0.65 ? "sit" : "walk";
      cat.autoStage = nextStage;
      cat.autoTimer = randRange(LAZY_DURATIONS[nextStage]);
      cat.activePose = nextStage;
    }
  }

  if (cat.activePose === "walk" && other.activePose === "walk") {
    if (distOther < 38 && cat.greetCooldown <= 0 && cat.dir !== other.dir) {
      cat.greetCooldown = 9.0;
      if (Math.random() < 0.5) {
        cat.greetTimer = 1.25;
        cat.lookBias = other.x >= cat.x ? 0.65 : -0.65;
      }
    }
  }
  if (cat.activePose === "play" && yarn.active) {
    const relDir = yarn.x >= cat.x ? 1 : -1;
    cat.lookBias = lerp(cat.lookBias, relDir * cat.dir * 0.75, Math.min(1, dt * 8));
  } else if (cat.activePose === "sit" && distOther < 76) {
    const relDir = other.x >= cat.x ? 1 : -1;
    cat.lookBias = lerp(cat.lookBias, relDir * cat.dir * 0.65, Math.min(1, dt * 4));
  } else {
    cat.lookBias = lerp(cat.lookBias, 0, Math.min(1, dt * 2.5));
  }

  const wRate =
    cat.activePose === "tumble" ||
    cat.activePose === "play" ||
    cat.weights.tumble > 0.05 ||
    cat.weights.play > 0.05
      ? 10.5
      : 4.2;
  for (const k of ["walk", "sit", "stretch", "sleep", "play", "tumble"] as const) {
    const target = cat.activePose === k ? 1 : 0;
    cat.weights[k] = lerp(cat.weights[k], target, Math.min(1, dt * wRate));
  }

  if (cat.activePose === "stretch") {
    cat.stretchPhase += dt * 1.45;
  } else {
    cat.stretchPhase = 0;
  }

  if (cat.activePose === "sleep") {
    cat.zzzTimer -= dt;
    if (cat.zzzTimer <= 0) {
      spawnSleepZ(cat);
      cat.zzzTimer = 1.45 + Math.random() * 0.4;
    }
  }

  const canonicalScale = CAT_HEIGHT_PX / 46;
  const sizeSpeedFactor = clamp(Math.pow(canonicalScale, 0.55), 0.45, 1.15);
  let baseSpeed = 0;

  if (cat.activePose === "walk") {
    baseSpeed = 28;
  } else if (cat.activePose === "tumble") {
    const tp = clamp(cat.tumbleProgress, 0, 1);
    if (tp >= 0.22 && tp <= 0.78) {
      baseSpeed = 52 * Math.sin(((tp - 0.22) / 0.56) * Math.PI);
    }
  } else if (cat.activePose === "play" && yarn.active) {
    const diffY = yarn.x - cat.x;
    cat.dir = diffY >= 0 ? 1 : -1;
    const strikeDist = Math.max(15, 22 * canonicalScale);
    const otherDist = Math.abs(yarn.x - other.x);
    if (cat.batPhase > 0) {
      baseSpeed = 0;
    } else if (Math.abs(diffY) > strikeDist + 3) {
      if (
        other.activePose === "play" &&
        otherDist + 12 < Math.abs(diffY) &&
        Math.abs(diffY) < strikeDist * 2.8
      ) {
        baseSpeed = 0;
      } else {
        baseSpeed = 46;
      }
    } else if (cat.batCooldown <= 0 && yarn.y < 14) {
      cat.batPhase = 0.01;
      cat.batStruck = false;
      baseSpeed = 0;
    }
  }

  const speedScale =
    cat.activePose === "tumble"
      ? lerp(0.75, 1.35, clamp((SPEED_MUL - 0.2) / 1.3, 0, 1))
      : SPEED_MUL;
  const desiredSpeedMag = baseSpeed * sizeSpeedFactor * speedScale;

  if (cat.userTargetX !== null && desiredSpeedMag > 0) {
    const diff = cat.userTargetX - cat.x;
    if (Math.abs(diff) < 5) {
      cat.userTargetX = null;
      cat.autoStage = "sit";
      cat.autoTimer = randRange(LAZY_DURATIONS.sit);
    } else {
      cat.dir = diff >= 0 ? 1 : -1;
    }
  } else if (desiredSpeedMag > 0 && cat.activePose === "walk") {
    if (cat.x >= cat.maxX - 1 && cat.dir > 0) {
      cat.dir = -1;
    } else if (cat.x <= cat.minX + 1 && cat.dir < 0) {
      cat.dir = 1;
    }
  }

  const turnFactor = Math.max(0.25, Math.abs(cat.facingScale));
  const targetVx =
    desiredSpeedMag > 0 ? cat.dir * desiredSpeedMag * turnFactor : 0;
  cat.vx = lerp(
    cat.vx,
    targetVx,
    Math.min(1, dt * (cat.activePose === "tumble" ? 12 : 6.0))
  );

  const dx = cat.vx * dt;
  cat.x = clamp(cat.x + dx, cat.minX, cat.maxX);

  const dxCanonical = Math.abs(dx) / Math.max(0.15, canonicalScale);
  cat.walkPhase += dxCanonical / 25;

  const faceLerpRate =
    cat.activePose === "play" || cat.activePose === "tumble" ? 13 : 10;
  cat.facingScale = lerp(
    cat.facingScale,
    cat.dir,
    Math.min(1, dt * faceLerpRate)
  );
  if (Math.abs(cat.facingScale) < 0.04) {
    cat.facingScale = cat.dir >= 0 ? 0.04 : -0.04;
  }

  cat.tailHistoryTilt = lerp(
    cat.tailHistoryTilt,
    clamp(-cat.vx / 45, -1, 1),
    Math.min(1, dt * 5)
  );
}

export function BottomNavCats({
  activeTabIndex,
  tabCount,
}: BottomNavCatsProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const metricsRef = useRef<CanvasMetrics>({
    width: 366,
    height: CANVAS_HEIGHT_PX,
    dpr: 1,
  });
  const timeRef = useRef(0);
  const prevTabRef = useRef<number | null>(null);
  const pendingTabCueRef = useRef<{ tabIndex: number; tabCount: number } | null>(
    null
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const syncCanvasMetrics = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 3);
      const width = Math.max(1, rect.width || 366);
      const height = Math.max(1, rect.height || CANVAS_HEIGHT_PX);
      const targetW = Math.round(width * dpr);
      const targetH = Math.round(height * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      metricsRef.current = { width, height, dpr };
    };

    syncCanvasMetrics();

    const pickInitialPose = (): LazyPoseKey => {
      const r = Math.random();
      if (r < 0.35) return "sleep";
      if (r < 0.7) return "sit";
      if (r < 0.95) return "walk";
      return "stretch";
    };

    const pickInitialPositions = (width: number): [number, number] => {
      const minBound = 46;
      const maxBound = Math.max(130, width - 46);
      const span = Math.max(20, maxBound - minBound);
      for (let attempt = 0; attempt < 12; attempt++) {
        const a = minBound + Math.random() * span;
        const b = minBound + Math.random() * span;
        if (Math.abs(a - b) >= 72) {
          return [a, b];
        }
      }
      const leftSpot = minBound + span * (0.12 + Math.random() * 0.18);
      const rightSpot = minBound + span * (0.7 + Math.random() * 0.18);
      return Math.random() < 0.5
        ? [leftSpot, rightSpot]
        : [rightSpot, leftSpot];
    };

    const pickInitialDir = (x: number, width: number): 1 | -1 => {
      if (x < 48) return 1;
      if (x > width - 48) return -1;
      return Math.random() < 0.5 ? 1 : -1;
    };

    const initWidth = metricsRef.current.width || 366;
    const yarn = createYarnState(initWidth);
    const [xGinger, xFluffy] = pickInitialPositions(initWidth);
    const poseGinger = pickInitialPose();
    const poseFluffy = pickInitialPose();

    const cats: [CatState, CatState] = [
      createCatState(CAT_PROFILES.ginger, {
        x: xGinger,
        dir: pickInitialDir(xGinger, initWidth),
        autoStage: poseGinger,
        autoTimer: randRange(LAZY_DURATIONS[poseGinger]),
        walkPhase: Math.random(),
        timeOffset: Math.random() * 6,
        stepOffset: Math.floor(Math.random() * 5),
      }),
      createCatState(CAT_PROFILES.fluffy, {
        x: xFluffy,
        dir: pickInitialDir(xFluffy, initWidth),
        autoStage: poseFluffy,
        autoTimer: randRange(LAZY_DURATIONS[poseFluffy]),
        walkPhase: Math.random(),
        timeOffset: Math.random() * 6,
        stepOffset: Math.floor(Math.random() * 5),
      }),
    ];

    const renderFrame = () => {
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const { width, height, dpr } = metricsRef.current;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const groundY = height - 2;
      const scalePx = CAT_HEIGHT_PX / 46;
      const [ginger, fluffy] = cats;
      const isActive = (c: CatState) =>
        c.activePose === "walk" ||
        c.activePose === "play" ||
        c.activePose === "tumble";
      const ordered =
        isActive(ginger) && !isActive(fluffy)
          ? [fluffy, ginger]
          : [ginger, fluffy];
      for (const cat of ordered) {
        drawDetailedCat(ctx, cat.x, groundY, scalePx, cat, timeRef.current);
      }
      drawYarnBall(
        ctx,
        yarn.x,
        groundY,
        yarn.y / Math.max(0.1, scalePx),
        scalePx,
        yarn,
        SHOW_RIM,
        scalePx
      );
    };

    const applyReducedMotionSnapshot = () => {
      const { width } = metricsRef.current;
      const [ginger, fluffy] = cats;

      yarn.active = false;
      yarn.opacity = 0;

      ginger.x = clamp(width * 0.28, 36, Math.max(140, width - 36));
      ginger.dir = 1;
      ginger.facingScale = 1;
      ginger.vx = 0;
      ginger.tumbleActive = false;
      ginger.tumbleProgress = 0;
      ginger.batPhase = 0;
      ginger.activePose = "sleep";
      ginger.weights = {
        walk: 0,
        sit: 0,
        stretch: 0,
        sleep: 1,
        play: 0,
        tumble: 0,
      };
      ginger.resolvedBlink = 0;
      ginger.particles = [];

      fluffy.x = clamp(width * 0.72, 36, Math.max(140, width - 36));
      fluffy.dir = -1;
      fluffy.facingScale = -1;
      fluffy.vx = 0;
      fluffy.tumbleActive = false;
      fluffy.tumbleProgress = 0;
      fluffy.batPhase = 0;
      fluffy.activePose = "sit";
      fluffy.weights = {
        walk: 0,
        sit: 1,
        stretch: 0,
        sleep: 0,
        play: 0,
        tumble: 0,
      };
      fluffy.resolvedBlink = 0;
      fluffy.particles = [];

      renderFrame();
    };

    const consumePendingTabCue = () => {
      const cue = pendingTabCueRef.current;
      if (!cue) return;
      pendingTabCueRef.current = null;

      const width = metricsRef.current.width || 366;
      const count = Math.max(1, cue.tabCount);
      const targetX = clamp(
        ((cue.tabIndex + 0.5) / count) * width,
        36,
        Math.max(140, width - 36)
      );

      for (const cat of cats) {
        if (cat.activePose !== "sleep") {
          cat.lookBias = targetX >= cat.x ? 0.65 * cat.dir : -0.65 * cat.dir;
        }
      }

      const walker = cats.find((c) => c.activePose === "walk");
      if (walker) {
        walker.userTargetX = targetX;
        return;
      }

      const sitters = cats.filter((c) => c.activePose === "sit");
      if (sitters.length > 0 && Math.random() < 0.45) {
        const chosen =
          sitters.length === 1
            ? sitters[0]
            : Math.abs(targetX - sitters[0].x) <=
                Math.abs(targetX - sitters[1].x)
              ? sitters[0]
              : sitters[1];
        chosen.userTargetX = targetX;
        chosen.autoStage = "walk";
      }
    };

    const mql = window.matchMedia("(prefers-reduced-motion: reduce)");
    let rafId = 0;
    let lastTs = performance.now();

    const stopLoop = () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const tick = (ts: number) => {
      if (document.hidden || mql.matches) {
        stopLoop();
        return;
      }

      const rawDt = (ts - lastTs) / 1000;
      lastTs = ts;
      const dt = Math.min(rawDt, 0.05);

      consumePendingTabCue();
      timeRef.current += dt;
      const [ginger, fluffy] = cats;
      const { width } = metricsRef.current;
      stepYarn(yarn, dt, width, timeRef.current);
      stepCat(ginger, fluffy, yarn, dt, width);
      stepCat(fluffy, ginger, yarn, dt, width);
      renderFrame();

      rafId = requestAnimationFrame(tick);
    };

    const startOrRender = () => {
      stopLoop();
      if (mql.matches) {
        applyReducedMotionSnapshot();
        return;
      }
      if (!document.hidden) {
        lastTs = performance.now();
        renderFrame();
        rafId = requestAnimationFrame(tick);
      }
    };

    const handleVisibility = () => {
      if (document.hidden) {
        stopLoop();
      } else {
        startOrRender();
      }
    };

    const handleGlobalClick = (ev: MouseEvent) => {
      const target = ev.target as Element | null;
      if (
        target?.closest(
          'a, button, input, select, textarea, label, [role="button"]'
        )
      ) {
        return;
      }
      const rect = canvas.getBoundingClientRect();
      const cx = ev.clientX - rect.left;
      const cy = ev.clientY - rect.top;
      if (
        cx < 0 ||
        cx > rect.width ||
        cy < rect.height - 52 ||
        cy > rect.height + 4
      ) {
        return;
      }

      const scalePx = CAT_HEIGHT_PX / 46;
      const yarnHitR = Math.max(18, yarn.radiusCanon * scalePx + 14);
      const yarnYCanvas =
        rect.height - 2 - yarn.y - yarn.radiusCanon * scalePx;
      if (
        yarn.opacity > 0.25 &&
        Math.hypot(cx - yarn.x, cy - yarnYCanvas) < yarnHitR
      ) {
        const dir: 1 | -1 = cx <= yarn.x ? 1 : -1;
        yarn.vx = dir * 115;
        yarn.vy = 92;
        yarn.active = true;
        if (yarn.activeTimer < 5) yarn.activeTimer = 8;
        const nearCat =
          Math.abs(cats[0].x - yarn.x) <= Math.abs(cats[1].x - yarn.x)
            ? cats[0]
            : cats[1];
        spawnPlaySparkles(nearCat, 0, -10, 3);
        if (mql.matches) renderFrame();
        return;
      }

      let closest: CatState | null = null;
      let minDist = Infinity;
      for (const cat of cats) {
        const d = Math.abs(cx - cat.x);
        if (d <= 28 && d < minDist) {
          minDist = d;
          closest = cat;
        }
      }

      if (closest) {
        closest.petTimer = 2.6;
        spawnPetParticles(closest, 4);
        if (mql.matches) renderFrame();
      }
    };

    const resizeObserver =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => {
            syncCanvasMetrics();
            if (mql.matches) applyReducedMotionSnapshot();
            else renderFrame();
          })
        : null;

    if (resizeObserver) {
      resizeObserver.observe(canvas);
    }
    const handleWindowResize = () => {
      syncCanvasMetrics();
      if (mql.matches) applyReducedMotionSnapshot();
      else renderFrame();
    };

    window.addEventListener("resize", handleWindowResize, { passive: true });
    window.addEventListener("click", handleGlobalClick, { passive: true });
    document.addEventListener("visibilitychange", handleVisibility);
    mql.addEventListener("change", startOrRender);

    startOrRender();

    return () => {
      stopLoop();
      resizeObserver?.disconnect();
      window.removeEventListener("resize", handleWindowResize);
      window.removeEventListener("click", handleGlobalClick);
      document.removeEventListener("visibilitychange", handleVisibility);
      mql.removeEventListener("change", startOrRender);
    };
  }, []);

  // Reação discreta quando o usuário troca de aba (sem acordar quem estiver dormindo)
  useEffect(() => {
    if (prevTabRef.current === null) {
      prevTabRef.current = activeTabIndex;
      return;
    }
    if (activeTabIndex < 0 || activeTabIndex === prevTabRef.current) return;
    prevTabRef.current = activeTabIndex;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    pendingTabCueRef.current = { tabIndex: activeTabIndex, tabCount };
  }, [activeTabIndex, tabCount]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute left-0 right-0 w-full z-20"
      style={{
        bottom: "calc(100% - 2px)",
        height: `${CANVAS_HEIGHT_PX}px`,
      }}
    />
  );
}
