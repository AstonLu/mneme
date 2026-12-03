// The text format that Muse writes, one card or many:
//   文字：words (line breaks kept; **mark** the key part)
//   作者：… 帳號：… 出處：… 連結：…
//   ---
// "— author, source" as the last line also works.

const KEYS = { 文字: "content", 內容: "content", 作者: "author", 帳號: "handle", 出處: "source", 連結: "link" };
const LINE = /^\s*(文字|內容|作者|帳號|出處|連結)\s*[:：]\s*(.*)$/;

/** True when the text uses the Muse keys, so a paste should fill the fields. */
export const isMuse = (text) => /^\s*(文字|內容)\s*[:：]/m.test(text);

export function parseMuse(text) {
  return text.split(/^\s*---\s*$/m).map((chunk) => {
    const card = { content: "", author: "", handle: "", source: "", link: "" };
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
    return card;
  }).filter((card) => card.content);
}
