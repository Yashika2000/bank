import assert from "node:assert/strict";
import test from "node:test";
import { transferAmountError } from "../src/lib/transferAmount.ts";

test("accepts minimum, exact balance, and maximum permitted transfers", () => {
  assert.equal(transferAmountError("1", 1), undefined);
  assert.equal(transferAmountError("10000", 10000), undefined);
  assert.equal(transferAmountError("100000", 200000), undefined);
});

test("rejects missing, zero, fractional, negative, and nonnumeric amounts", () => {
  for (const value of ["", "0", "-1", "1.5", "1e3", "abc", " ", "Infinity", "9007199254740993"]) {
    assert.ok(transferAmountError(value, 10000), `Expected ${JSON.stringify(value)} to be rejected`);
  }
});

test("rejects transfers exceeding the balance, including an empty account", () => {
  assert.match(transferAmountError("10001", 10000), /Insufficient balance/);
  assert.match(transferAmountError("1", 0), /Insufficient balance/);
});

test("enforces the per-transfer limit even when sufficient funds are available", () => {
  assert.match(transferAmountError("100001", 200000), /100,000/);
});
