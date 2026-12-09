const PRESETS = {
  "ink-cathedral": {
    label: "Ink Cathedral",
    segments: 8,
    warp: 0.42,
    spiral: 0.22,
    chroma: 0.035,
    pulseHz: 0.18,
    clarityRadius: 0.28,
    duration: 6.0
  },
  "thorn-spiral": {
    label: "Thorn Spiral",
    segments: 10,
    warp: 0.52,
    spiral: 0.38,
    chroma: 0.025,
    pulseHz: 0.13,
    clarityRadius: 0.32,
    duration: 5.2
  },
  "mirror-murder": {
    label: "Mirror Murder",
    segments: 12,
    warp: 0.60,
    spiral: 0.16,
    chroma: 0.045,
    pulseHz: 0.11,
    clarityRadius: 0.34,
    duration: 4.8
  },
  "gloam-bloom": {
    label: "Gloam Bloom",
    segments: 6,
    warp: 0.34,
    spiral: 0.46,
    chroma: 0.020,
    pulseHz: 0.09,
    clarityRadius: 0.38,
    duration: 7.2
  }
};

export const FRACTAL_PRESETS = Object.freeze(PRESETS);

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, Number.isFinite(v) ? v : lo));
}

function hash01(text) {
  let h = 2166136261 >>> 0;
  const s = String(text);
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967295;
}

export function createFractalPhaseState({
  preset = "ink-cathedral",
  seed = 1,
  maxIntensity = 0.82,
  clarity = 0.72,
  reducedMotion = false
} = {}) {
  return {
    version: "svfe-fractal/1",
    preset: PRESETS[preset] ? preset : "ink-cathedral",
    seed: Number(seed) || 1,
    active: false,
    elapsed: 0,
    intensity: 0,
    targetIntensity: 0,
    maxIntensity: clamp(maxIntensity, 0, 1),
    clarity: clamp(clarity, 0.25, 1),
    reducedMotion: !!reducedMotion,
    eventNonce: 0,
    reason: "idle"
  };
}

export function triggerFractalPhase(state, {
  preset,
  reason = "world-phase-shift",
  strength = 1
} = {}) {
  const next = { ...state };
  if (preset && PRESETS[preset]) next.preset = preset;
  next.active = true;
  next.elapsed = 0;
  next.eventNonce = (next.eventNonce || 0) + 1;
  next.reason = String(reason);
  const safeStrength = clamp(strength, 0, 1);
  next.targetIntensity = Math.min(
    next.maxIntensity,
    safeStrength * (next.reducedMotion ? 0.34 : 1)
  );
  return next;
}

export function updateFractalPhase(state, dt) {
  const next = { ...state };
  const preset = PRESETS[next.preset] || PRESETS["ink-cathedral"];
  const safeDt = clamp(dt, 0, 0.1);
  next.elapsed += safeDt;

  const duration = next.reducedMotion ? Math.max(1.0, preset.duration * 0.55) : preset.duration;
  const attack = next.reducedMotion ? 0.6 : 0.28;
  const releaseStart = Math.max(attack, duration * 0.58);

  let envelope = 0;
  if (next.active) {
    if (next.elapsed < attack) {
      envelope = next.elapsed / attack;
    } else if (next.elapsed < releaseStart) {
      envelope = 1;
    } else if (next.elapsed < duration) {
      envelope = 1 - (next.elapsed - releaseStart) / (duration - releaseStart);
    } else {
      next.active = false;
      next.targetIntensity = 0;
      envelope = 0;
    }
  }

  const desired = next.targetIntensity * clamp(envelope, 0, 1);
  const smoothRate = next.reducedMotion ? 4.2 : 7.5;
  const alpha = 1 - Math.exp(-smoothRate * safeDt);
  next.intensity += (desired - next.intensity) * alpha;
  if (!next.active && next.intensity < 0.001) next.intensity = 0;

  return next;
}

export function fractalUniforms(state, timeSeconds = 0) {
  const p = PRESETS[state.preset] || PRESETS["ink-cathedral"];
  const eventSeed = hash01(`${state.seed}:${state.eventNonce}:${state.preset}`);
  const clarityScale = clamp(state.clarity, 0.25, 1);

  return {
    intensity: clamp(state.intensity, 0, state.maxIntensity),
    segments: Math.max(3, Math.min(16, Math.round(p.segments))),
    warp: p.warp * (1.15 - 0.35 * clarityScale),
    spiral: p.spiral,
    chroma: p.chroma * (1 - 0.45 * clarityScale),
    pulseHz: state.reducedMotion ? 0 : p.pulseHz,
    clarityRadius: clamp(p.clarityRadius + (1 - clarityScale) * 0.08, 0.2, 0.5),
    phase: (timeSeconds * (0.14 + p.pulseHz) + eventSeed * 13.7) % 1000,
    seed: eventSeed
  };
}

export function chooseFractalPresetForEvent(eventType, seed = 1) {
  const keys = Object.keys(PRESETS);
  const explicit = {
    portal: "mirror-murder",
    boss: "thorn-spiral",
    relic: "gloam-bloom",
    world: "ink-cathedral",
    corruption: "thorn-spiral"
  };
  if (explicit[eventType]) return explicit[eventType];
  const idx = Math.floor(hash01(`${eventType}:${seed}`) * keys.length) % keys.length;
  return keys[idx];
}
