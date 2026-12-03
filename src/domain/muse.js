import { FAMILIES, cleanTemplate } from "./templates.js";

// The text format that Muse writes, one card or many:
//   文字：words (line breaks kept; **mark** the key part)
//   作者：… 帳號：… 出處：… 連結：…
//   模板：票券／登機證 (style and look by name), or ticket.1, or 自動
//   ---
// "— author, source" as the last line also works.

const KEYS = { 文字: "content", 內容: "content", 作者: "author", 帳號: "handle", 出處: "source", 連結: "link", 模板: "template" };
const LINE = /^\s*(文字|內容|作者|帳號|出處|連結|模板)\s*[:：]\s*(.*)$/;

const ENTRIES = Object.entries(FAMILIES);
/** "票券／登機證", "票券", "登機證", "ticket.1" or "自動" to a saved template value; "" when unknown. */
export function templateFromName(raw) {
  const value = (raw || "").replace(/\s+/g, "");
  if (!value) return "";
  if (value === "自動") return "auto";
  const code = cleanTemplate(value);
  if (code) return code;
  const [first, second] = value.split(/[／/、,，.．・·|-]/).filter(Boolean);
  const family = ENTRIES.find(([key, { name }]) => name.replace(/\s+/g, "") === first || key === first);
  if (family) {
    if (!second) return family[0];
    const n = family[1].variants.indexOf(second);
    return n >= 0 ? `${family[0]}.${n}` : family[0];
  }
  const looks = ENTRIES.flatMap(([key, { variants }]) => variants.map((v, n) => [v, `${key}.${n}`])).filter(([v]) => v === first);
  return looks.length === 1 ? looks[0][1] : "";
}

/** True when the text uses the Muse keys, so a paste should fill the fields. */
export const isMuse = (text) => /^\s*(文字|內容)\s*[:：]/m.test(text);

export function parseMuse(text) {
  return text.split(/^\s*---\s*$/m).map((chunk) => {
    const card = { content: "", author: "", handle: "", source: "", link: "", template: "" };
    let key = "content";
    for (const raw of chunk.split("\n")) {
      const m = raw.match(LINE);
      if (m) { key = KEYS[m[1]]; card[key] = m[2].trim(); continue; }
      if (key === "content") card.content += (card.content ? "\n" : "") + raw;
    }
    card.content = card.content.trim();
    const sign = card.content.match(/\n\s*(?:——|—|--)\s*(.+)$/);
    if (sign && !card.author) {
      const [author, ...source] = sign[1].split(/[，,]/);
      card.author = author.trim();
      card.source ||= source.join("，").trim();
      card.content = card.content.slice(0, sign.index).trim();
    }
    card.handle = card.handle.replace(/^@/, "");
    if (!/^https?:\/\//.test(card.link)) card.link = "";
    card.template = templateFromName(card.template);
    return card;
  }).filter((card) => card.content);
}
