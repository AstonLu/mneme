import { Fragment, useLayoutEffect, useRef, useState } from "react";
import { breaks } from "../domain/linebreak";
import { DEEP, DESK, LABEL, blocks, hash, latinShare, leading, rangeOf, styleOf, threadParts, unquote } from "../domain/templates";

const STAGE = 353;

/**
 * Lines end at punctuation first: a short clause stays whole, a long one breaks only between whole words.
 * A kept clause holds no <wbr>, because Chromium breaks at one even inside nowrap; its words are
 * spans, and only `.t-loose` puts a zero-width space between them (templates.css).
 */
function Words({ text }) {
  return breaks(text).map((c, i) => (
    <Fragment key={i}>
      {i > 0 && <wbr />}
      {c.keep
        ? <span className="t-keep">{c.pieces.map((p, j) => <span key={j} className="t-pc">{p}</span>)}</span>
        : c.pieces.map((p, j) => <Fragment key={j}>{j > 0 && <wbr />}{p}</Fragment>)}
    </Fragment>
  ));
}

const Line = ({ spans }) => spans.map((s, i) => (s.em ? <em key={i}><Words text={s.text} /></em> : <Words key={i} text={s.text} />));

function Body({ text }) {
  return blocks(text).map((block, i) => {
    if (block.kind === "p") return <p key={i}>{block.lines.map((line, j) => <Fragment key={j}>{j > 0 && <br />}<Line spans={line} /></Fragment>)}</p>;
    const List = block.kind;
    return <List key={i}>{block.items.map((item, j) => <li key={j}><span><Line spans={item} /></span></li>)}</List>;
  });
}

// ---------- Small printed details ----------
const pad = (n) => String(n).padStart(2, "0");
const dots = (d) => `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())}`;
const week = (d) => "日一二三四五六"[d.getDay()];
const zhYear = (d) => String(d.getFullYear()).split("").map((c) => "〇一二三四五六七八九"[c]).join("");
const xDate = (d) => `${d.getHours() < 12 ? "上午" : "下午"} ${d.getHours() % 12 || 12}:${pad(d.getMinutes())} · ${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`;

function barWidths(seed) {
  const out = [];
  for (let i = 0, r = seed || 1; i < 26; i += 1) {
    r = (Math.imul(r, 1103515245) + 12345) >>> 0;
    out.push(1 + ((r >>> 8) % 3));
  }
  return out;
}
function Bars({ seed }) {
  const widths = barWidths(seed);
  return <div className="t-bars" aria-hidden="true">{widths.map((w, i) => <i key={i} style={{ width: w }} />)}</div>;
}
const ZIGZAG = (() => {
  const n = 28, top = [], bottom = [];
  for (let i = 0; i <= n; i++) top.push(`${(i * 100 / n).toFixed(2)}% ${i % 2 ? "9px" : "0px"}`);
  for (let i = n; i >= 0; i--) bottom.push(`${(i * 100 / n).toFixed(2)}% calc(100% - ${i % 2 ? "9px" : "0px"})`);
  return `polygon(${[...top, ...bottom].join(",")})`;
})();
const Svg = ({ box, className, children }) => <svg className={className} viewBox={box} aria-hidden="true">{children}</svg>;
const round = { fill: "none", stroke: "currentColor", strokeLinecap: "round", strokeLinejoin: "round" };
const Left = () => <Svg box="0 0 26 26"><path d="M22 13H5M12 5l-8 8 8 8" {...round} strokeWidth="3.2" /></Svg>;
const Right = () => <Svg box="0 0 26 26"><path d="M4 13h17M14 5l8 8-8 8" {...round} strokeWidth="3.2" /></Svg>;
const UpRight = () => <Svg box="0 0 54 54" className="t-top"><path d="M14 40 40 14M20 14h20v20" {...round} stroke="#fff" strokeWidth="5" /></Svg>;
const Warn = () => (
  <Svg box="0 0 48 48" className="t-top"><path d="M24 5 45 42H3z" fill="#161616" /><path d="M24 18v12" stroke="#f2c230" strokeWidth="4.5" strokeLinecap="round" /><circle cx="24" cy="36" r="2.6" fill="#f2c230" /></Svg>
);
const Fly = () => <Svg box="0 0 70 20"><path d="M2 10h62M56 3l8 7-8 7" {...round} stroke="#1c1c1e" strokeWidth="2" /></Svg>;

function By({ card }) {
  if (!card.author && !card.source) return null;
  return <div className="t-by">{card.author && <b>{card.author}</b>}{card.source && <span>{card.source}</span>}</div>;
}
const joined = (card) => [card.author, card.source].filter(Boolean).join("，");

// ---------- The faces. `txt` is the element that is sized; `fit` is the box it must fit in. ----------
function Riso({ card, v, txt, src }) {
  const [a, b, c, shape] = [["#ff6fae", "#3255a4", "#ff2f9c", "circle"], ["#ff8a3d", "#14735a", "#ff5a1f", "band"], ["#ffd23f", "#5b3aa8", "#e8457c", "block"]][v];
  const by = joined(card);
  return (
    <div className={`t-face t-riso t-${shape}`} style={{ "--a": a, "--b": b, "--c": c }}>
      <i className="t-ghost" /><i className="t-d1" />
      <div className="t-fit">{txt}{(by || src) && <div className="t-foot">{card.author && <b>{card.author}</b>}{card.author && card.source && "，"}{card.source}{src && <div>{src}</div>}</div>}</div>
    </div>
  );
}

function Ticket({ card, v, txt, src, day, h }) {
  const [bg, ac] = DEEP[(h >>> 3) % DEEP.length];
  if (v === 2) {
    const lines = [["日期", `${dots(day)} ${pad(day.getHours())}:${pad(day.getMinutes())}`], ...(card.author ? [["作者", card.author]] : []), ...(card.source ? [["出處", card.source]] : []), ["數量", "1 句"]];
    return (
      <div className="t-face t-receipt" style={{ background: bg }}>
        <div className="t-slip" style={{ clipPath: ZIGZAG }}>
          <div className="t-rh"><b>交易明細</b>收藏小票</div>
          <div className="t-dash" />
          <div className="t-fit">{txt}</div>
          <div className="t-dash" />
          {lines.map(([k, val]) => <div className="t-line" key={k}><span>{k}</span><span>{val}</span></div>)}
          <div className="t-thanks">謝謝光臨</div>
          {src}
          <Bars seed={h} />
        </div>
      </div>
    );
  }
  const date = `${day.getMonth() + 1}/${pad(day.getDate())}（${week(day)}）`;
  const time = `${pad(day.getHours())}:${pad(day.getMinutes())}`;
  const fields = v === 0 ? [["日期", date], ["場次", time], ["座位", "自由座"], ["票種", "全票"]] : [["日期", date], ["登機", time], ["座位", "靠窗"], ["艙等", "經濟"]];
  return (
    <div className={`t-face t-ticket ${v ? "t-boarding" : "t-movie"}`} style={{ background: bg, "--bg": bg, "--ac": ac }}>
      <div className="t-paper">
        <div className="t-head"><b>{v ? "登機證" : "入場券"}</b><span>{dots(day)}</span></div>
        {v === 1 && <div className="t-route"><div><small>出發</small><b>這裡</b></div><Fly /><div><small>抵達</small><b>下一步</b></div></div>}
        <div className="t-fit">{txt}</div>
        <div className="t-fields">{fields.map(([k, val]) => <div key={k}><small>{k}</small><b>{val}</b></div>)}</div>
        <div className="t-cut"><i /><i /></div>
        <div className="t-stub"><div>{card.author || card.source ? <By card={card} /> : <div className="t-kept">副券，請保留</div>}{src}</div><Bars seed={h} /></div>
      </div>
    </div>
  );
}

function Clip({ card, v, txt, src, day, h }) {
  return (
    <div className={`t-face t-clip ${v ? "t-column" : "t-headline"}`} style={{ background: DESK[h % DESK.length] }}>
      <div className="t-piece">
        <div className="t-mast">{v ? <><b>今日一句</b><span>星期{week(day)}</span></> : <><b>Nudge 日報</b><span>{zhYear(day)}年{day.getMonth() + 1}月{day.getDate()}日</span></>}</div>
        <div className="t-fit t-vertical">{txt}</div>
        <div className="t-foot">{card.author ? <b>文／{card.author}</b> : <span />}<span>{card.source}</span>{src}</div>
      </div>
    </div>
  );
}

function Sign({ card, v, txt, src, h }) {
  const by = joined(card);
  const sub = (by || src) && <div className="t-sub">{by}{src && <div>{src}</div>}</div>;
  if (v === 0) {
    return (
      <div className="t-face t-sign t-station">
        <div className="t-fit">{txt}{sub}</div>
        <div className="t-band"><span><Left />昨天</span><span>明天<Right /></span></div>
      </div>
    );
  }
  if (v === 1) {
    return (
      <div className="t-face t-sign t-road" style={{ "--sub": "rgba(255,255,255,.8)" }}>
        <div className="t-frame" /><UpRight /><div className="t-exit">出口 {1 + (h % 30)}</div>
        <div className="t-fit">{txt}{sub}</div>
      </div>
    );
  }
  return (
    <div className="t-face t-sign t-caution" style={{ "--sub": "rgba(0,0,0,.72)" }}>
      <div className="t-frame" /><Warn />
      <div className="t-fit">{txt}{sub}</div>
      <div className="t-hz" />
    </div>
  );
}

function Label({ card, v, txt, src, day, h }) {
  const rows = [...(card.author ? [["作者", card.author]] : []), ...(card.source ? [["出處", card.source]] : []), ["收藏日期", dots(day)]];
  return (
    <div className={`t-face t-label ${v ? "t-color" : "t-plain"}`} style={{ background: v ? LABEL[h % LABEL.length] : "#fff" }}>
      <div className="t-lab">
        <div className="t-lh">營養標示</div>
        <div className="t-serv"><div><span>每一份量</span><span>1 句</span></div><div><span>本包裝含</span><span>1 份</span></div></div>
        <div className="t-per">每份</div>
        <div className="t-fit">{txt}</div>
        <div className="t-rows">{rows.map(([k, val]) => <div key={k}><b>{k}</b><span>{val}</span></div>)}{src && <div>{src}</div>}</div>
      </div>
    </div>
  );
}

function Index({ card, v, txt, src, day, h }) {
  const desk = DESK[(h >>> 2) % DESK.length];
  if (v === 0) {
    return (
      <div className="t-face t-index" style={{ background: desk }}>
        <div className="t-piece">
          <div className="t-ih"><b>{card.author || "今日一句"}</b><span>{day.getMonth() + 1}月{day.getDate()}日</span></div>
          <div className="t-fit t-ruled">{txt}</div>
          <div className="t-if"><span>{card.source}</span>{src}</div>
        </div>
      </div>
    );
  }
  return (
    <div className="t-face t-index t-lib" style={{ background: desk }}>
      <div className="t-piece">
        <table className="t-meta"><tbody>
          <tr><th>著者</th><td>{card.author || "佚名"}</td></tr>
          {card.source && <tr><th>出處</th><td>{card.source}</td></tr>}
        </tbody></table>
        <div className="t-fit">{txt}{src}</div>
        <table className="t-due"><tbody>
          <tr><th>還書日期</th></tr>
          <tr><td><span className="t-stamp">{dots(day)}</span></td></tr>
          <tr><td /></tr><tr><td /></tr>
        </tbody></table>
      </div>
    </div>
  );
}

const AVATAR = ["#1f3d36", "#23324d", "#4a2c45", "#7a3b2e", "#2e4a5c", "#5b4636"];
const Face = ({ name }) => <i style={{ background: AVATAR[hash(name) % AVATAR.length] }}>{[...name][0].toUpperCase()}</i>;

function Tweet({ card, v, txt, src, day }) {
  const name = card.author || card.handle || "作者";
  return (
    <div className={`t-face t-xf ${v ? "t-dim" : "t-light"}`}>
      <div className="t-fit">
        <div className="t-post">
          <div className="t-who"><Face name={name} /><div><b>{name}</b>{card.handle && <span>@{card.handle}</span>}</div></div>
          {txt}
          <div className="t-meta">{xDate(day)}</div>
          {src && <div className="t-orig">{src}</div>}
        </div>
      </div>
    </div>
  );
}

function Thread({ card, v, src, day, cls }) {
  const parts = threadParts(unquote(card.content));
  const name = card.handle || card.author || "作者";
  return (
    <div className={`t-face t-th ${v ? "t-light" : "t-dark"}`}>
      <div className="t-fit">
        <div className={cls}>
          {parts.map((part, i) => (
            <div className="t-tseg" key={i}>
              <div className="t-rail"><Face name={name} />{i < parts.length - 1 && <span />}</div>
              <div className="t-tb"><div className="t-hd"><b>{name}</b><span>{day.getMonth() + 1}月{day.getDate()}日</span></div><div><Body text={part} /></div></div>
            </div>
          ))}
        </div>
        {src && <div className="t-orig">{src}</div>}
      </div>
    </div>
  );
}

const FACES = { riso: Riso, ticket: Ticket, clip: Clip, sign: Sign, label: Label, index: Index, tweet: Tweet, thread: Thread };

// Sizes found once are kept, so the collection does not measure the same card again.
const sizes = new Map();

/** Scales the 353 px stage to its box, then finds the largest type that fits. */
function useFit(outer, stage, key, family, tier, latin) {
  const [, redraw] = useState(0);
  useLayoutEffect(() => {
    const box = outer.current;
    const el = stage.current;
    if (!box || !el) return undefined;
    const measure = () => {
      const k = box.clientWidth / STAGE;
      if (!k) return;
      const height = Math.round(box.clientHeight / k);
      el.style.transform = `scale(${k})`;
      el.style.height = `${height}px`;
      const txt = el.querySelector(".t-txt");
      const fit = el.querySelector(".t-fit");
      if (!txt || !fit) return;
      const vertical = family === "clip";
      const set = (s) => { txt.style.fontSize = `${s}px`; txt.style.lineHeight = leading(s, latin); };
      const keeps = [...txt.querySelectorAll(".t-keep")];
      const room = (k) => {
        const line = k.parentElement.closest("p, li > span");
        return vertical ? k.offsetHeight <= line.clientHeight + 1 : k.offsetWidth <= line.clientWidth + 1;
      };
      const inside = () => (vertical ? fit.scrollWidth <= fit.clientWidth + 1 : fit.scrollHeight <= fit.clientHeight + 1);
      // A clause kept on one line must not run past the edge.
      const fits = () => inside() && (txt.classList.contains("t-loose") || keeps.every(room));
      const search = (min, max) => {
        set(max);
        if (min === max || fits()) return max;
        let lo = min, hi = max;
        for (let i = 0; i < 8; i += 1) { const m = (lo + hi) / 2; set(m); if (fits()) lo = m; else hi = m; }
        return Math.floor(lo * 2) / 2;
      };
      const id = `${key}|${height}`;
      let found = sizes.get(id);
      if (found === undefined) {
        const [min, max] = rangeOf(family, tier);
        txt.classList.remove("t-loose");
        let size = search(min, max);
        set(size);
        // Still too wide at the smallest type: let long clauses break between words instead.
        const loose = keeps.length > 0 && !fits();
        if (loose) { txt.classList.add("t-loose"); size = search(min, max); }
        found = { size, loose };
        sizes.set(id, found);
      }
      const { size, loose } = found;
      txt.classList.toggle("t-loose", loose);
      set(size);
      fit.style.setProperty("--lh", `${size * leading(size, latin)}px`);
    };
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(box);
    return () => watch.disconnect();
  }, [outer, stage, key, family, tier, latin]);
  // The Ming face for newspaper columns loads only when one is on screen; measure again after it arrives.
  useLayoutEffect(() => {
    if (!key.startsWith("clip.1")) return undefined;
    let live = true;
    import("@fontsource/noto-serif-tc/500.css").then(() => document.fonts?.ready).then(() => {
      if (!live) return;
      for (const id of sizes.keys()) if (id.startsWith(key)) sizes.delete(id);
      redraw((n) => n + 1);
    }, () => {});
    return () => { live = false; };
  }, [key]);
}

/** A text card. It fills the box around it; `children` is the link to the source. */
export default function Template({ card, children }) {
  const outer = useRef(null);
  const stage = useRef(null);
  const { family, variant, tier } = styleOf(card);
  const text = card.content || "";
  const latin = latinShare(text);
  const h = hash(text);
  const day = card.createdAt ? new Date(card.createdAt) : new Date();
  const cls = `t-txt t-${tier}${latin > 0.6 ? " t-latin" : ""}`;
  const key = `${family}.${variant}|${text}|${card.author || ""}|${card.source || ""}|${card.handle || ""}|${Boolean(children)}`;
  useFit(outer, stage, key, family, tier, latin);
  const FaceOf = FACES[family];
  const src = children ? <span className="t-src">{children}</span> : null;
  return (
    <div className="tpl" ref={outer}>
      <div className="t-stage" ref={stage}>
        <FaceOf card={card} v={variant} h={h} day={day} cls={cls} src={src} txt={<div className={cls}><Body text={text} /></div>} />
      </div>
    </div>
  );
}
