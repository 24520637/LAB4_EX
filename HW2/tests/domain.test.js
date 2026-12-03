import test from "node:test";
import assert from "node:assert/strict";
import { findPlayer, validateForm, secondsLeft } from "../domain.js";
test("route names", () => {
  for (const name of ["TanVuu", "Himass"]) {
    assert.equal(findPlayer(name), name);
    assert.equal(findPlayer(name.toLowerCase()), name);
  }
  assert.equal(findPlayer("unknown"), undefined);
});
test("statement boundaries", () => {
  const error = (statement) =>
    validateForm({ grounds: "Evidence review", statement }).statement;
  assert.ok(error(" ".repeat(20)));
  assert.ok(error("a".repeat(19)));
  assert.equal(error("a".repeat(20)), undefined);
  assert.ok(error("a".repeat(2001)));
});
test("deadline boundaries and delayed tick", () => {
  assert.equal(secondsLeft(10000, 9999), 1);
  assert.equal(secondsLeft(10000, 6500), 4);
  assert.equal(secondsLeft(10000, 12000), 0);
});
