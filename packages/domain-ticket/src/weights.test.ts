import assert from "node:assert/strict";
import { test } from "node:test";
import { computeGrossTareNet } from "./weights.js";
import { isWeightStable } from "./stability.js";

test("gross/tare when arriving loaded then empty", () => {
  const r = computeGrossTareNet(25000, 8000);
  assert.equal(r.grossKg, 25000);
  assert.equal(r.tareKg, 8000);
  assert.equal(r.netKg, 17000);
});

test("gross/tare when arriving empty then loaded", () => {
  const r = computeGrossTareNet(7500, 22000);
  assert.equal(r.grossKg, 22000);
  assert.equal(r.tareKg, 7500);
});

test("stability within variance", () => {
  const ok = [100, 102, 101, 103, 100, 101, 102, 99];
  const bad = [100, 120, 101, 103, 100, 101, 102, 99];
  assert.equal(isWeightStable(ok, { varianceKg: 10, minReadings: 8 }), true);
  assert.equal(isWeightStable(bad, { varianceKg: 10, minReadings: 8 }), false);
  assert.equal(isWeightStable(ok.slice(0, 5)), false);
});