import { Parser, zhHantModel } from "budoux";
import { widthOf } from "./templates.js";

/*
 * Where a card's text may break onto a new line.
 *
 * A Chinese line should end at punctuation first. So the text is cut into
 * clauses after each mark; a clause short enough for one line is kept whole,
 * and the fit engine makes the type small enough for it. Inside a longer
 * clause a break is allowed only where two word finders agree there is a word
 * boundary (BudouX and the browser's own segmenter), so a word like 超能力 or
 * 每一份 is never split, and lone characters such as 的 or 把 stay with their
 * neighbour.
 *
 * Only a clause that still overflows at the smallest type opens up (`.t-open`),
 * so one long clause does not make every other clause break too.
 */

const segmenter = globalThis.Intl?.Segmenter && new Intl.Segmenter("zh-Hant", { granularity: "word" });
const budoux = new Parser(zhHantModel);

/** Marks a clause may end with, Chinese and Latin. */
const CLOSE = "，。、；：！？…」』）》〉】〕,.;:!?)";
const OPEN = "「『（《〈【〔(";
/** One-character words that belong to the word before them. */
const TRAIL = "的了地得嗎呢吧啊著過們嘛呀喔";
/** A clause up to this many Chinese characters wide is kept on one line. */
export const KEEP = 12;

const ascii = (c) => c >= " " && c <= "~";

/** Cuts text after each run of closing marks; a Latin mark counts only before a space. */
export function clauses(text) {
  const out = [];
  let start = 0;
  for (let i = 0; i < text.length; i += 1) {
    if (!CLOSE.includes(text[i])) continue;
    let end = i + 1;
    while (end < text.length && CLOSE.includes(text[end])) end += 1;
    if (ascii(text[end - 1]) && end < text.length && text[end] !== " ") { i = end - 1; continue; }
    while (end < text.length && text[end] === " ") end += 1;
    out.push(text.slice(start, end));
    start = end;
    i = end - 1;
  }
  if (start < text.length) out.push(text.slice(start));
  return out;
}

const edges = (parts) => {
  const set = new Set();
  let at = 0;
  for (const p of parts) { at += p.length; set.add(at); }
  return set;
};

/** Splits one clause into pieces that may each start a line. */
export function pieces(clause) {
  if (!segmenter) return [clause];
  const a = edges(budoux.parse(clause));
  const b = edges([...segmenter.segment(clause)].map((s) => s.segment));
  let out = [];
  let last = 0;
  for (let i = 1; i < clause.length; i += 1) {
    if (!a.has(i) || !b.has(i)) continue;
    if (OPEN.includes(clause[i - 1]) || CLOSE.includes(clause[i])) continue;
    out.push(clause.slice(last, i));
    last = i;
  }
  out.push(clause.slice(last));
  // Lone characters join a neighbour: a particle the word before it, anything else the word after it.
  const merged = [];
  for (let i = 0; i < out.length; i += 1) {
    const p = out[i];
    const core = [...p].filter((c) => c.trim() && !CLOSE.includes(c) && !OPEN.includes(c)).join("");
    if ([...core].length === 1 && /\p{Script=Han}/u.test(core)) {
      // 的 and a character that closes the clause (時，) belong to the word before.
      const back = TRAIL.includes(core) || CLOSE.includes(p.trim().at(-1));
      if (back && merged.length) { merged[merged.length - 1] += p; continue; }
      if (i + 1 < out.length) { out[i + 1] = p + out[i + 1]; continue; }
      if (merged.length) { merged[merged.length - 1] += p; continue; }
    }
    merged.push(p);
  }
  out = merged;
  // The last line never holds just two characters of a long clause.
  if (out.length > 1 && widthOf(out.at(-1)) <= 2) out.splice(-2, 2, out.at(-2) + out.at(-1));
  return out;
}

const cache = new Map();

/**
 * The clauses of a span of text, each `{ text, keep, fresh, pieces }`. `keep`
 * means the clause stays on one line; otherwise it may break between its
 * pieces. `fresh` means a long clause that starts a new line (short and mid
 * cards only, see templates.css).
 * Latin text keeps its own spaces and is left to the browser.
 */
export function breaks(text) {
  let found = cache.get(text);
  if (found) return found;
  found = clauses(text).map((c, i, all) => {
    const cjk = /\p{Script=Han}/u.test(c);
    if (!cjk) return { text: c, keep: false, fresh: false, pieces: [c] };
    const keep = widthOf(c.trim()) <= KEEP;
    // A long clause after a Chinese mark starts its own line, so its first word cannot join the line before.
    const last = i > 0 ? all[i - 1].trimEnd().at(-1) : "";
    const fresh = !keep && CLOSE.includes(last) && !ascii(last);
    return { text: c, keep, fresh, pieces: pieces(c) };
  });
  if (cache.size > 500) cache.clear();
  cache.set(text, found);
  return found;
}
