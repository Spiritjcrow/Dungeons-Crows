import assert from "node:assert/strict";
import { seededRoll, resolveCheck, applyDamage, addUniqueItem } from "../src/engine/rules.js";

assert.equal(seededRoll("same-seed"), seededRoll("same-seed"));
const check = resolveCheck({ sessionId: "x", turn: 1, action: "search", statValue: 10, difficulty: 1 });
assert.equal(check.success, true);
assert.equal(applyDamage(10, 4), 6);
assert.deepEqual(addUniqueItem(["a"], "a"), ["a"]);
assert.deepEqual(addUniqueItem(["a"], "b"), ["a", "b"]);
console.log("rules.test.mjs: all tests passed");
