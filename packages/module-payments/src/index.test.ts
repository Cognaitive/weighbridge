import assert from "node:assert/strict";
import { expectedCashInDrawerPaise, suggestAmountPaise } from "./index.js";

assert.equal(suggestAmountPaise(10000, 50000), 500000);
assert.equal(suggestAmountPaise(0, 50000), 0);

const bal = expectedCashInDrawerPaise([
  { kind: "opening", amountPaise: 50000 },
  { kind: "sale", amountPaise: 20000, paymentMethod: "cash" },
  { kind: "sale", amountPaise: 30000, paymentMethod: "card" },
  { kind: "expense", amountPaise: 10000 },
  { kind: "safe_out", amountPaise: 100000 },
]);
assert.equal(bal, 50000 + 20000 - 10000 - 100000);

console.log("module-payments: ok");