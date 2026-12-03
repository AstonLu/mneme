// How a text card looks. Each style is a real printed thing, with a few variants.
// Pure: the worker also uses this.

export const FAMILIES = {
  riso: { name: "網點印刷", variants: ["粉紅配藍", "橘配綠", "黃配紫"] },
  ticket: { name: "票券", variants: ["電影票", "登機證", "收據"] },
  clip: { name: "報紙剪報", variants: ["頭條", "專欄"] },
  sign: { name: "路牌", variants: ["車站藍", "公路綠", "警示黃"] },
  label: { name: "營養標示", variants: ["白底", "彩色底"] },
  index: { name: "索引卡", variants: ["索引卡", "借書卡"] },
  tweet: { name: "X 外框", variants: ["亮色", "深色"] },
  thread: { name: "Threads 外框", variants: ["深色", "亮色"] },
};

// Templates saved before 2026-12. "plain" was the default, so it becomes automatic.
const LEGACY = { memo: "index.0", book: "clip.1", lyric: "riso", plain: "auto" };

/**
 * A saved template: "auto", a style ("ticket"), or a style and a variant ("ticket.2").
 * Anything else is null. Old names map to the closest new style.
 */
export function cleanTemplate(value) {
  if (typeof value !== "string") return null;
  if (value === "auto") return value;
  if (Object.hasOwn(LEGACY, value)) return LEGACY[value];
  const [family, variant, extra] = value.split(".");
  if (extra !== undefined || !Object.hasOwn(FAMILIES, family)) return null;
  if (variant === undefined) return family;
  return /^\d$/.test(variant) && Number(variant) < FAMILIES[family].variants.length ? value : null;
}

/** Same text, same number: the preview and the saved card agree. */
export const hash = (text) => [...text].reduce((n, c) => (Math.imul(n, 31) + c.codePointAt(0)) >>> 0, 7);

const CJK = /[\u2e80-\u9fff\uf900-\ufaff\uff00-\uffef\u3000-\u303f]/;
const isCJK = (c) => CJK.test(c);
/** A Latin letter takes about half the width of a Chinese one; a space less. Marks (**) take none. */
export const widthOf = (text) => [...text.replace(/\*\*/g, "")].reduce((n, c) => n + (isCJK(c) ? 1 : c.trim() ? 0.55 : 0.3), 0);
export function latinShare(text) {
  const chars = [...text.replace(/\s|\*\*/g, "")];
  return chars.length ? chars.filter((c) => !isCJK(c)).length / chars.length : 0;
}
/** short ≤ 18, mid ≤ 60, long ≤ 160 Chinese characters wide, essay beyond. */
export const tierOf = (text) => {
  const w = widthOf(text);
  return w <= 18 ? "short" : w <= 60 ? "mid" : w <= 160 ? "long" : "essay";
};

/** The account and the template that a post link gives. Other links give neither. */
export function linkSource(link) {
  let url;
  try {
    url = new URL(link);
  } catch {
    return { handle: "", template: null };
  }
  const site = url.hostname.match(/(?:^|\.)(x\.com|twitter\.com|threads\.com|threads\.net)$/)?.[1];
  const handle = site && url.pathname.match(/^\/@?([\w.]+)\//)?.[1];
  if (!handle || handle === "i") return { handle: "", template: null };
  return { handle, template: site.startsWith("threads") ? "thread" : "tweet" };
}

function siteOf(link) {
  try {
    const host = new URL(link).hostname.replace(/^www\./, "");
    if (host === "x.com" || host === "twitter.com") return "tweet";
    if (host === "threads.com" || host === "threads.net") return "thread";
  } catch { /* not a link */ }
  return null;
}

// Which styles suit each length. Signs and tickets need few words; clippings and index cards hold many.
const POOL = {
  short: ["riso", "sign", "ticket", "clip"],
  mid: ["riso", "ticket", "clip", "label", "index", "sign"],
  long: ["ticket", "clip", "label", "index"],
  essay: ["clip", "index"],
};

/** The style and variant a card shows. A post link picks its frame; otherwise the words pick. */
export function styleOf(card) {
  const text = card.content || "";
  const tier = tierOf(text);
  const h = hash(text);
  const saved = cleanTemplate(card.template);
  let [family, variant] = saved && saved !== "auto" ? saved.split(".") : [];
  if (!family) family = siteOf(card.link) ?? POOL[tier][h % POOL[tier].length];
  if (variant === undefined) {
    if (tier === "essay" && family === "clip") variant = 1;
    else if (tier === "essay" && family === "index") variant = 0;
    else variant = (h >>> 5) % FAMILIES[family].variants.length;
  }
  return { family, variant: Number(variant), tier };
}

// ---------- Words ----------

/** Quote marks around the whole text go: the card already says it is a quote. */
export const unquote = (text) => text.trim().replace(/^[「『“"]([\s\S]*)[」』”"]$/, "$1").trim();
/** A thin space where Chinese meets Latin letters or digits. */
export const autospace = (text) => text
  .replace(/([⺀-鿿])([A-Za-z0-9])/g, "$1 $2")
  .replace(/([A-Za-z0-9%])([⺀-鿿])/g, "$1 $2");

/** Runs of text; `em` is the part marked **like this**. */
export const spans = (line) => autospace(line).split(/(\*\*[^*]+\*\*)/).filter(Boolean)
  .map((part) => (part.startsWith("**") && part.endsWith("**") && part.length > 4 ? { text: part.slice(2, -2), em: true } : { text: part, em: false }));

/**
 * Blank line: new paragraph. A single line break stays inside the paragraph. "1." or "-": a list.
 * Returns [{ kind: "p", lines: [spans] } | { kind: "ol" | "ul", items: [spans] }].
 */
export function blocks(text) {
  const out = [];
  for (const block of unquote(text).split(/\n\s*\n+/)) {
    let para = [];
    let list = null;
    const flushPara = () => { if (para.length) out.push({ kind: "p", lines: para.map(spans) }); para = []; };
    const flushList = () => { if (list) out.push(list); list = null; };
    for (const line of block.split("\n").map((l) => l.trim()).filter(Boolean)) {
      const m = line.match(/^(\d+[.、)]|[-•・])\s*(.+)$/);
      if (m) {
        flushPara();
        const kind = /\d/.test(m[1]) ? "ol" : "ul";
        if (list && list.kind !== kind) flushList();
        list ??= { kind, items: [] };
        list.items.push(spans(m[2]));
      } else {
        flushList();
        para.push(line);
      }
    }
    flushList();
    flushPara();
  }
  return out;
}

/** A blank line starts a new post. */
export const threadParts = (text) => text.split(/\n\s*\n+/).filter((part) => part.trim());

// ---------- Size ----------

// px on a card 353 px wide. The card picks the largest size that fits, inside the range for its length.
const RANGE = { short: [28, 58], mid: [21, 34], long: [17, 23], essay: [16.5, 16.5] };
const POST_RANGE = { short: [22, 30], mid: [18, 22], long: [16, 18], essay: [15.5, 15.5] };
export const rangeOf = (family, tier) => (family === "tweet" || family === "thread" ? POST_RANGE : RANGE)[tier];
/** Big type sits tight; Latin text tighter than Chinese. */
export const leading = (size, latin) => (latin > 0.6
  ? (size >= 36 ? 1.08 : size >= 24 ? 1.18 : 1.42)
  : (size >= 36 ? 1.28 : size >= 24 ? 1.42 : 1.68));

// ---------- Color ----------

export const DEEP = [["#1f3d36", "#f2b84b"], ["#23324d", "#ff7a59"], ["#4a2c45", "#f4a6c0"], ["#2e4a5c", "#ffd166"], ["#2c2c30", "#e85d4a"], ["#3d4a2a", "#e9c46a"]];
export const DESK = ["#2f3a36", "#3a2f2b", "#2b3340", "#3b3b3f"];
export const LABEL = ["#ffde59", "#bfe3cf", "#f7c6c7"];
const SIGN = ["#123a6b", "#0f6a3c", "#f2c230"];
const POSTS = { tweet: ["#e9edf1", "#000"], thread: ["#101010", "#fff"] };

/** The main color of a card, for the light behind it. */
export function toneOf(card) {
  const { family, variant } = styleOf(card);
  const h = hash(card.content || "");
  switch (family) {
    case "riso": return "#f6f4ee";
    case "ticket": return DEEP[(h >>> 3) % DEEP.length][0];
    case "clip": return DESK[h % DESK.length];
    case "sign": return SIGN[variant];
    case "label": return variant ? LABEL[h % LABEL.length] : "#fff";
    case "index": return DESK[(h >>> 2) % DESK.length];
    default: return POSTS[family][variant];
  }
}
