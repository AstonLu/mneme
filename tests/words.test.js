import test from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import Words from "../src/components/Words.js";

const html = (text) => renderToStaticMarkup(createElement(Words, { text }));

test("a kept clause holds no <wbr>: Chromium breaks at one even inside nowrap", () => {
  const out = html("人生的每一份經歷，都是禮物");
  assert.equal(out,
    '<span class="t-keep"><span class="t-pc">人生的</span><span class="t-pc">每一份</span><span class="t-pc">經歷，</span></span>'
    + "<wbr/>"
    + '<span class="t-keep"><span class="t-pc">都是禮物</span></span>');
});

test("a long clause still breaks between whole words, and clauses are joined by <wbr>", () => {
  const out = html("人類最酷的超能力，不是永遠做對的選擇，而是把選錯的路走成獨一無二的風景。");
  for (const span of out.match(/<span class="t-keep">.*?<\/span><\/span>/g) ?? []) assert.ok(!span.includes("<wbr"), span);
  const tail = out.slice(out.lastIndexOf("</span></span>") + "</span></span>".length);
  assert.ok(tail.startsWith("<wbr/>"));
  assert.ok(tail.slice(6).includes("<wbr/>"), "the long last clause has break points");
  assert.ok(!/超<wbr|超能<wbr|獨一<wbr|獨一無<wbr/.test(out));
});

test("Latin text is left to the browser", () => {
  assert.equal(html("Stay hungry, stay foolish."), "Stay hungry, <wbr/>stay foolish.");
});

test("a long clause after a Chinese mark gets <br class=\"t-nl\"> after the <wbr>", () => {
  const out = html("把想做的事寫下來，然後刪到只剩今天做得完的。");
  assert.ok(out.includes('事寫下來，</span></span><wbr/><br class="t-nl"/>然後<wbr/>'), out);
  assert.equal(html("看不清全程時，先照亮下一步就好。").includes("<br"), false);
});
