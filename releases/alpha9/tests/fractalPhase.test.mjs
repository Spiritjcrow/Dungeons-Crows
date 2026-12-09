import assert from "node:assert/strict";
import {
  FRACTAL_PRESETS,
  chooseFractalPresetForEvent,
  createFractalPhaseState,
  fractalUniforms,
  triggerFractalPhase,
  updateFractalPhase
} from "../src/render/fractalPhaseEngine.js";

let s = createFractalPhaseState({ seed: 42, maxIntensity: 0.8, clarity: 0.7 });
assert.equal(s.active, false);
s = triggerFractalPhase(s, { preset: "mirror-murder", strength: 1 });
assert.equal(s.active, true);
assert.equal(s.preset, "mirror-murder");

for (let i = 0; i < 8; i++) s = updateFractalPhase(s, 0.05);
assert.ok(s.intensity > 0);
assert.ok(s.intensity <= 0.8);

const u = fractalUniforms(s, 2.5);
assert.ok(u.segments >= 3 && u.segments <= 16);
assert.ok(u.clarityRadius >= 0.2 && u.clarityRadius <= 0.5);
assert.ok(u.chroma >= 0 && u.chroma < 0.1);

const reduced = triggerFractalPhase(
  createFractalPhaseState({ reducedMotion: true, maxIntensity: 1 }),
  { strength: 1 }
);
assert.ok(reduced.targetIntensity <= 0.34);

assert.equal(chooseFractalPresetForEvent("boss", 3), "thorn-spiral");
assert.ok(FRACTAL_PRESETS[chooseFractalPresetForEvent("unknown-event", 7)]);

console.log("fractalPhase.test.mjs: all tests passed");
