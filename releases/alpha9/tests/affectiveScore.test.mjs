import assert from "node:assert/strict";
import {
  DEFAULT_AFFECT,
  inferDialogueAffect,
  applyAffectiveEvent,
  decayAffect,
  deriveScorePlan,
  AFFECTIVE_AUDIO_POLICY
} from "../src/engine/affectiveScore.js";

const danger = inferDialogueAffect("Warning. Enemy incoming behind you!", DEFAULT_AFFECT);
assert.ok(danger.tension > DEFAULT_AFFECT.tension, "danger dialogue should increase tension");
assert.ok(danger.arousal > DEFAULT_AFFECT.arousal, "danger dialogue should increase arousal");

const reward = applyAffectiveEvent(DEFAULT_AFFECT, "level_up", 1);
assert.ok(reward.reward > DEFAULT_AFFECT.reward, "level up should increase reward dimension");
assert.ok(reward.valence > DEFAULT_AFFECT.valence, "level up should raise positive valence");

const boss = applyAffectiveEvent(DEFAULT_AFFECT, "boss_phase", 1);
const normalPlan = deriveScorePlan(boss, { intensity: 1, reducedStimulation: false });
const reducedPlan = deriveScorePlan(boss, { intensity: 1, reducedStimulation: true });
assert.ok(normalPlan.layers.warDrums > 0.3, "boss phase should drive percussion");
assert.ok(reducedPlan.intensity <= 0.45, "reduced stimulation caps overall intensity");
assert.ok(reducedPlan.layers.warDrums < normalPlan.layers.warDrums, "reduced mode lowers war drums");

const decayed = decayAffect(boss, 0.25);
assert.ok(Math.abs(decayed.tension - DEFAULT_AFFECT.tension) < Math.abs(boss.tension - DEFAULT_AFFECT.tension), "decay should return tension toward baseline");

for (const key of Object.keys(normalPlan.layers)) {
  assert.ok(Number.isFinite(normalPlan.layers[key]), `${key} should be finite`);
  assert.ok(normalPlan.layers[key] >= 0 && normalPlan.layers[key] <= 1, `${key} should stay normalized`);
}

assert.ok(AFFECTIVE_AUDIO_POLICY.prohibited.some(x => x.includes("dopamine")), "policy must explicitly reject neurotransmitter claims");
console.log("affectiveScore tests passed");
