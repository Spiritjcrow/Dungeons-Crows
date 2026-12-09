const clamp = (n, min = 0, max = 1) => Math.max(min, Math.min(max, n));

export const DEFAULT_AFFECT = Object.freeze({
  valence: 0.48,
  arousal: 0.28,
  tension: 0.24,
  trust: 0.55,
  wonder: 0.42,
  sorrow: 0.08,
  reward: 0.12,
  dominance: 0.35
});

const LEXICONS = {
  danger: ["danger", "run", "attack", "blood", "enemy", "warning", "behind you", "death", "die", "ambush", "incoming", "marshal"],
  reward: ["well done", "victory", "earned", "reward", "treasure", "loot", "level", "success", "found", "unlocked", "cleared"],
  comfort: ["safe", "rest", "breathe", "steady", "with you", "home", "friend", "together", "protected", "welcome"],
  mystery: ["strange", "omen", "secret", "unknown", "whisper", "hidden", "ancient", "remember", "dream", "veil", "inkmesh"],
  grief: ["lost", "grief", "fallen", "mourning", "sorrow", "gone", "dead", "regret", "farewell"],
  triumph: ["champion", "conquered", "defeated", "triumph", "crowned", "sovereign", "victorious", "rise"],
  playful: ["clever", "bold", "interesting", "amusing", "curious", "mischief", "trick"]
};

function countHits(text, terms) {
  return terms.reduce((n, term) => n + (text.includes(term) ? 1 : 0), 0);
}

export function inferDialogueAffect(text = "", base = DEFAULT_AFFECT) {
  const t = String(text).toLowerCase();
  const hits = Object.fromEntries(Object.entries(LEXICONS).map(([k, v]) => [k, countHits(t, v)]));
  const punctuationArousal = Math.min(0.18, ((t.match(/[!?]/g) || []).length) * 0.035);
  const next = { ...base };

  next.tension += hits.danger * 0.13 + hits.mystery * 0.03;
  next.arousal += hits.danger * 0.11 + hits.triumph * 0.08 + punctuationArousal;
  next.reward += hits.reward * 0.13 + hits.triumph * 0.11;
  next.valence += hits.reward * 0.10 + hits.comfort * 0.08 + hits.playful * 0.05 - hits.grief * 0.12 - hits.danger * 0.03;
  next.trust += hits.comfort * 0.09 + hits.reward * 0.03;
  next.wonder += hits.mystery * 0.11 + hits.playful * 0.04;
  next.sorrow += hits.grief * 0.16;
  next.dominance += hits.triumph * 0.09 + hits.danger * 0.035;

  for (const key of Object.keys(next)) next[key] = clamp(next[key]);
  return next;
}

const EVENT_DELTAS = {
  exploration: { wonder: 0.08, tension: -0.03, arousal: -0.02 },
  combat_start: { arousal: 0.24, tension: 0.26, dominance: 0.05, valence: -0.04 },
  combat_win: { arousal: 0.08, tension: -0.22, reward: 0.27, valence: 0.15, dominance: 0.12 },
  boss_phase: { arousal: 0.30, tension: 0.31, wonder: 0.10, dominance: 0.08 },
  boss_win: { tension: -0.30, reward: 0.36, valence: 0.21, trust: 0.05, dominance: 0.18 },
  loot_common: { reward: 0.05, valence: 0.02 },
  loot_rare: { reward: 0.15, valence: 0.08, wonder: 0.05 },
  level_up: { reward: 0.24, valence: 0.14, dominance: 0.07 },
  quest_complete: { reward: 0.20, valence: 0.11, trust: 0.04 },
  discovery: { wonder: 0.22, arousal: 0.04, reward: 0.06 },
  danger_warning: { tension: 0.18, arousal: 0.14, valence: -0.03 },
  rest: { tension: -0.17, arousal: -0.16, trust: 0.08, valence: 0.05 },
  grief: { sorrow: 0.30, arousal: -0.07, valence: -0.22, tension: 0.04 }
};

export function applyAffectiveEvent(state = DEFAULT_AFFECT, eventName, strength = 1) {
  const delta = EVENT_DELTAS[eventName] || {};
  const next = { ...state };
  for (const [k, v] of Object.entries(delta)) next[k] = clamp((next[k] ?? 0) + v * clamp(strength));
  return next;
}

export function decayAffect(state = DEFAULT_AFFECT, factor = 0.08) {
  const f = clamp(factor);
  const next = {};
  for (const key of Object.keys(DEFAULT_AFFECT)) {
    next[key] = clamp((state[key] ?? DEFAULT_AFFECT[key]) + (DEFAULT_AFFECT[key] - (state[key] ?? DEFAULT_AFFECT[key])) * f);
  }
  return next;
}

export function deriveScorePlan(state = DEFAULT_AFFECT, options = {}) {
  const reduced = !!options.reducedStimulation;
  const userIntensity = clamp(options.intensity ?? 0.72);
  const cap = reduced ? 0.45 : 0.86;
  const intensity = Math.min(cap, userIntensity * (0.38 + state.arousal * 0.34 + state.tension * 0.28 + state.reward * 0.18));

  const layers = {
    lowStrings: clamp(0.25 + state.tension * 0.45 + state.sorrow * 0.24),
    warmStrings: clamp(0.12 + state.valence * 0.40 + state.trust * 0.18),
    warDrums: clamp((state.arousal * 0.66 + state.tension * 0.38) * (reduced ? 0.55 : 1)),
    choir: clamp(0.08 + state.wonder * 0.34 + state.dominance * 0.22),
    ravenFlute: clamp(0.08 + state.wonder * 0.48),
    bellResonance: clamp(state.tension * 0.34 + state.wonder * 0.30),
    selmaMotif: clamp(0.12 + state.trust * 0.42 + state.reward * 0.16),
    rewardStinger: clamp(state.reward * (reduced ? 0.55 : 0.9))
  };

  const bpm = Math.round(58 + state.arousal * 46 + state.tension * 20 - state.sorrow * 7);
  const brightness = clamp(0.22 + state.valence * 0.42 + state.wonder * 0.18 - state.tension * 0.13);
  const reverb = clamp(0.28 + state.wonder * 0.42 + state.sorrow * 0.14);

  return { intensity, bpm, brightness, reverb, layers };
}

export const AFFECTIVE_AUDIO_POLICY = Object.freeze({
  goal: "support immersion, emotional clarity, comfort, and earned reward without claiming or targeting specific neurotransmitter levels",
  prohibited: [
    "claims of reliably increasing dopamine, serotonin, endorphins, oxytocin, or other neurochemicals",
    "subliminal persuasion",
    "inaudible or hidden behavior-shaping signals",
    "punishing audio for disengagement",
    "variable-ratio reward audio designed to prolong play",
    "unsafe loudness or flashing-audio coupling"
  ],
  required: [
    "user-adjustable intensity",
    "reduced-stimulation mode",
    "audio can be muted independently",
    "reward cues correspond to actual earned game events",
    "no gameplay disadvantage for disabling adaptive audio"
  ]
});
