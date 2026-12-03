import test from "node:test";
import assert from "node:assert/strict";
import { cleanAvatar } from "../src/domain/avatars.js";
import { isMuse, parseMuse, templateFromName } from "../src/domain/muse.js";
import { FAMILIES, blocks, cleanTemplate, linkSource, rangeOf, styleOf, threadParts, tierOf, toneOf } from "../src/domain/templates.js";
import { cleanCard } from "../worker/cards.js";

test("only known templates and avatars are kept", () => {
  for (const bad of ["x", "toString", "__proto__", "riso.9", "riso.01", "riso.", "riso.0.1", "x.0", 3, null, undefined]) {
    assert.equal(cleanTemplate(bad), null, String(bad));
    assert.equal(cleanAvatar(bad), null);
  }
  for (const good of ["auto", "riso", "riso.2", "ticket.2", "clip.1", "tweet", "thread.1"]) assert.equal(cleanTemplate(good), good);
  const card = cleanCard({ content: "a", template: "tweet.1", author: " Ann ", handle: 5, source: " 某本書 " }, false, 1);
  assert.deepEqual([card.template, card.author, card.handle, card.source], ["tweet.1", "Ann", "", "某本書"]);
});

test("old templates become the nearest new style", () => {
  assert.equal(cleanTemplate("memo"), "index.0");
  assert.equal(cleanTemplate("book"), "clip.1");
  assert.equal(cleanTemplate("lyric"), "riso");
  assert.equal(cleanTemplate("plain"), "auto");
});

test("every variant of every style is a valid choice", () => {
  for (const [family, { variants }] of Object.entries(FAMILIES)) {
    variants.forEach((_, n) => {
      const card = { content: "先睡，再想。", template: `${family}.${n}` };
      assert.deepEqual(styleOf(card), { family, variant: n, tier: "short" });
      assert.match(toneOf(card), /^#[0-9a-f]{3,6}$/);
    });
  }
});

test("auto follows the link first, then the words, and always picks the same", () => {
  assert.equal(styleOf({ content: "a", link: "https://x.com/ann/status/1" }).family, "tweet");
  assert.equal(styleOf({ content: "a", link: "https://www.threads.com/@ann/post/1", template: "auto" }).family, "thread");
  const texts = ["先完成，再變好。", "慢慢來，比較快。", "你不需要每天都有進步，有些日子沒有放棄就已經很好了。", "字".repeat(400)];
  for (const content of texts) {
    const a = styleOf({ content });
    assert.deepEqual(a, styleOf({ content, template: "auto" }));
    assert.ok(a.variant < FAMILIES[a.family].variants.length);
    assert.notEqual(a.family, "tweet");
  }
  const essay = styleOf({ content: "字".repeat(400) });
  assert.equal(essay.tier, "essay");
  assert.deepEqual([essay.family, essay.variant], essay.family === "clip" ? ["clip", 1] : ["index", 0]);
});

test("longer text is never in a larger tier", () => {
  const order = ["short", "mid", "long", "essay"];
  const tiers = [1, 13, 30, 50, 95, 130, 5000].map((n) => order.indexOf(tierOf("字".repeat(n))));
  assert.deepEqual(tiers, [...tiers].sort((a, b) => a - b));
  for (const family of Object.keys(FAMILIES)) {
    const tops = order.map((tier) => [rangeOf(family, tier)].flat().at(-1));
    assert.deepEqual(tops, [...tops].sort((a, b) => b - a), family);
  }
});

test("only a post link gives an account", () => {
  assert.deepEqual(linkSource("https://x.com/ann/status/1"), { handle: "ann", template: "tweet" });
  assert.deepEqual(linkSource("https://www.threads.com/@ann.b/post/1"), { handle: "ann.b", template: "thread" });
  for (const other of ["https://x.com/i/status/1", "https://x.com/home", "https://notx.com/ann/1", "https://example.com/ann/1", "", undefined]) {
    assert.deepEqual(linkSource(other), { handle: "", template: null });
  }
});

test("text keeps its paragraphs, lines, lists and marked words", () => {
  const out = blocks("「第一行\n第二行\n\n1. 一\n2. **二**」");
  assert.equal(out.length, 2);
  assert.equal(out[0].kind, "p");
  assert.equal(out[0].lines.length, 2);
  assert.equal(out[1].kind, "ol");
  assert.equal(out[1].items.length, 2);
  assert.ok(JSON.stringify(out[1].items[1]).includes("二"));
  assert.ok(!JSON.stringify(out).includes("「"));
  assert.deepEqual(threadParts("a\n\n b\n \n\nc"), ["a", " b", "c"]);
  assert.deepEqual(threadParts("a\nb"), ["a\nb"]);
});

test("a Muse paste fills every field, one card or many", () => {
  const text = "文字：先睡，\n再想。\n作者：某人\n帳號：@ann\n出處：某本書\n連結：https://x.com/ann/status/1\n---\n內容：慢慢來\n— 林某，某雜誌";
  assert.ok(isMuse(text));
  assert.ok(!isMuse("只是一句話：沒有鍵"));
  const [a, b] = parseMuse(text);
  assert.deepEqual(a, { content: "先睡，\n再想。", author: "某人", handle: "ann", source: "某本書", link: "https://x.com/ann/status/1", template: "" });
  assert.deepEqual(b, { content: "慢慢來", author: "林某", handle: "", source: "某雜誌", link: "", template: "" });
  assert.equal(parseMuse("文字：a\n連結：javascript:alert(1)")[0].link, "");
});

test("Muse can name the style and look", () => {
  assert.equal(parseMuse("文字：a\n模板：票券／登機證")[0].template, "ticket.1");
  const names = { "票券": "ticket", "登機證": "ticket.1", "路牌 / 警示黃": "sign.2", "報紙剪報/專欄": "clip.1", "ticket.2": "ticket.2", "自動": "auto",
    "索引卡／借書卡": "index.1", "X 外框／深色": "tweet.1", "Threads 外框／亮色": "thread.1", "深色": "", "不存在": "", "票券／不存在": "ticket" };
  for (const [name, want] of Object.entries(names)) assert.equal(templateFromName(name), want, name);
  for (const [family, { name, variants }] of Object.entries(FAMILIES)) {
    variants.forEach((variant, n) => assert.equal(templateFromName(`${name}／${variant}`), `${family}.${n}`));
  }
});
