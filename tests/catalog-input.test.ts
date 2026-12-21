import assert from "node:assert/strict";
import test from "node:test";
import { numericSpec } from "../src/lib/catalog-input.ts";

test("numeric catalog filters accept Indonesian decimal commas and decimal points", () => {
  assert.equal(numericSpec.parse("4,1"), 4.1);
  assert.equal(numericSpec.parse("4.1"), 4.1);
  assert.equal(numericSpec.parse("20000"), 20000);
  assert.equal(numericSpec.safeParse("4,1 L").success, false);
});
