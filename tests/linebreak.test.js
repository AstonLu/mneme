import test from "node:test";
import assert from "node:assert/strict";
import { breaks, clauses } from "../src/domain/linebreak.js";

const show = (text) => breaks(text).map((c) => (c.keep ? `[${c.pieces.join("|")}]` : c.pieces.join("|"))).join(" ");

test("lines end at punctuation first, and a short clause stays whole", () => {
  assert.equal(show("人生的每一份經歷，都是禮物"), "[人生的|每一份|經歷，] [都是禮物]");
  assert.equal(show("看不清全程時，先照亮下一步就好。"), "[看不清全程時，] [先照亮|下一步|就好。]");
});

test("a long clause breaks only between whole words", () => {
  const text = "人類最酷的超能力，不是永遠做對的選擇，而是把選錯的路走成獨一無二的風景。";
  const all = breaks(text).flatMap((c) => c.pieces);
  assert.equal(all.join(""), text);
  const cuts = all.slice(0, -1).map((_, i) => all.slice(0, i + 1).join("").length);
  for (const word of ["超能力", "最酷", "獨一無二", "選擇", "風景"]) {
    const at = text.indexOf(word);
    assert.ok(!cuts.some((c) => c > at && c < at + word.length), word);
  }
  assert.equal(breaks(text).at(-1).keep, false);
  // No piece starts with a particle that belongs to the word before it.
  assert.ok(!all.some((p) => /^[的了地得]/.test(p)));
});

test("Latin text keeps its own spaces, and a decimal point is not a clause end", () => {
  assert.deepEqual(clauses("Stay hungry, stay foolish. 求知若飢"), ["Stay hungry, ", "stay foolish. ", "求知若飢"]);
  assert.deepEqual(clauses("版本 3.5 上線了！"), ["版本 3.5 上線了！"]);
  assert.equal(breaks("Stay hungry, stay foolish.")[0].keep, false);
});

test("a lone character before a mark stays with the word before it", () => {
  assert.deepEqual(breaks("看不清全程時，先照亮下一步就好。")[0].pieces, ["看不清全程時，"]);
});

test("a long clause after a Chinese mark starts its own line; a kept one and Latin text do not", () => {
  const fresh = (text) => breaks(text).map((c) => c.fresh);
  assert.deepEqual(fresh("把想做的事寫下來，然後刪到只剩今天做得完的。"), [false, true]);
  assert.deepEqual(fresh("看不清全程時，先照亮下一步就好。"), [false, false]);
  assert.deepEqual(fresh("人類最酷的超能力，不是永遠做對的選擇，而是把選錯的路走成獨一無二的風景。"), [false, false, true]);
  assert.deepEqual(fresh("Stay hungry, stay foolish."), [false, false]);
});
