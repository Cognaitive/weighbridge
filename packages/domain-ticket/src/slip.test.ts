import assert from "node:assert/strict";
import { test } from "node:test";
import { formatSlipText } from "./slip.js";

const base = {
  serial: "DL-00001",
  vehicleNo: "DL01AB1234",
  productName: "Scrap",
  status: "OUT",
  firstAt: "2026-01-01T10:00:00.000Z",
  secondAt: "2026-01-01T10:15:00.000Z",
  firstWeightKg: 25000,
  secondWeightKg: 8000,
  grossKg: 25000,
  tareKg: 8000,
  netKg: 17000,
};

test("duplicate stamp on reprint slip", () => {
  const text = formatSlipText({ ...base, duplicateStamp: true });
  assert.match(text, /DUPLICATE/);
});

test("no duplicate stamp on first print", () => {
  const text = formatSlipText(base);
  assert.doesNotMatch(text, /DUPLICATE/);
});