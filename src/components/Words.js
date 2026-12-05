import { Fragment, createElement as h } from "react";
import { breaks } from "../domain/linebreak.js";

/**
 * Lines end at punctuation first: a short clause stays whole, a long one breaks only between whole words.
 * A kept clause holds no <wbr>, because Chromium breaks at one even inside nowrap; its words are
 * spans, and only a clause opened by the fit (`.t-open`) gets a zero-width space between them (templates.css).
 * A long clause after a Chinese mark gets <br class="t-nl">, hidden on long and essay cards.
 * Plain JS (no JSX) so tests/words.test.js can render it with node --test.
 */
export default function Words({ text }) {
  return breaks(text).map((c, i) => h(Fragment, { key: i },
    i > 0 && h("wbr"),
    c.fresh && h("br", { className: "t-nl" }),
    c.keep
      ? h("span", { className: "t-keep" }, c.pieces.map((p, j) => h("span", { key: j, className: "t-pc" }, p)))
      : c.pieces.map((p, j) => h(Fragment, { key: j }, j > 0 && h("wbr"), p))));
}
