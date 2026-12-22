# Project State

Status: active
Tier: Maintained Product
Last verified ref: 46470cb
Last verified at: 2026-12-12

## Current capability

- The prototype `docs/mockups/nudge-next.html`, approved by Aston on 2026-11-24, is in the app and live: three glass buttons (skip, collection, like), add inside the collection, two-step add, six text templates, six avatars. Ranking comes from `src/domain/rank.js`.
- Card styles (PR #5, merged as da1eec6, deployed by Aston on 2026-12-04 from his Mac, version 7594aea3): eight text-card styles from `docs/mockups/card-styles.html`, approved by Aston on 2026-12-03: 網點印刷, 票券, 報紙剪報, 路牌, 營養標示, 索引卡, X 外框, Threads 外框, 19 looks in all. `template` is `auto`, a style, or `style.N`; old values map to the nearest style. Auto picks the X or Threads frame from the link, otherwise a style by text length and a hash of the words. Text is sized to fit by measuring (`useFit` in `src/components/Template.jsx`). Cards gain a `source` field (出處). A paste in the Muse format (`src/domain/muse.js`) fills text, author, account, source, link and, with `模板：票券／登機證` (or `ticket.1`, or `自動`), the template.
- Line breaks (PR #7, merged as 711b672, deployed by Aston 2026-12-04, version 5bde1f5e; kept-clause fix PR #8, merged as c71e288, deployed 2026-12-04, version dfd32905; clip columns PR #10 and fresh clauses PR #11, merged as 09d7e23, deployed 2026-12-06, version ee2ab95c): Chinese lines end at punctuation first. `src/domain/linebreak.js` cuts text into clauses after each mark; a clause up to 12 characters wide stays on one line (`.t-keep`, nowrap, its words as `.t-pc` spans with no `<wbr>`, because Chromium breaks at `<wbr>` even under nowrap; `.t-open` adds a zero-width space between them), and `useFit` shrinks the type until each one fits. A longer clause breaks only where BudouX (zh-hant model) and `Intl.Segmenter` both see a word boundary; lone characters join a neighbour (的 the word before, 把 the word after). On short and mid cards, a long clause after a Chinese mark starts its own line (`fresh` in `breaks()`, `<br class="t-nl">`, hidden on long and essay cards; PR #11). If a kept clause still overflows at the smallest size, only that clause opens (`.t-open`) and may break between words; the others stay whole (PR #10; before it, the whole card switched to `.t-loose`). BudouX adds about 30 KB gzip to the main script.
- Text cards use `card.template` (default `plain`). Only people who may delete can change it later, in the detail page. The old free layout editor is gone: image cards saved with `art` keep their layout; text cards show a template.
- Micro-interactions (PR #13, merged as dad5fbb, deployed 2026-12-12, version f4d64684; branch `motion-2026-12-12`, 46470cb; mockup `docs/mockups/motion.html` and 7 decisions approved by Aston on 2026-12-12). Motion tokens from the CraftOS motion draft are in `:root` of `app.css`. Dragging a card fades in a solid label (多看到 / 略過) that locks at 28% of the card width, the point where a release commits; below it the card returns with the gesture spring (320 ms). `StateButton` swaps label and icon inside a fixed-width button (加入 → 加入中 → ✓ 已加入; 刪除這張卡 → 刪除中 → ✓ 已刪除; also the avatar 完成 and adding a member), so no toast repeats the result. A deleted tile fades out (140 ms), the rest close the gap (320 ms), and 還沒有卡片 enters last. `Toast` sits above the three buttons, 220 ms in, 140 ms out, 4 s, `aria-live=polite`; it only reports background failures (swipe, template). No 復原. The sort icon scales and fades; the arrow turns. The floating glass uses the CraftOS B recipe material; inside lists it is denser so icons stay readable. `Notice` lost its second line: the error reads 讀取失敗，請檢查網路.
- Glass needs something to transmit: the page takes a light color from the current card (`src/lib/light.js`), and lists run under the header.
- The 書摘 font (Noto Serif TC, OFL) is self-hosted and loads only when a book card is on screen.
- Detail shows counts as bars, a ring, and a timeline. Every graphic has a text label for screen readers.
- Failed reads, swipe saves, adds, and deletes each show a message.
- Cloudflare backend, chosen by Aston on 2026-11-24 in place of Firebase: `worker/` (API), D1 (cards), KV (images, only with a valid code). KV, not R2, so that no paid service is needed. A code is a person and works on any device. The owner's code is the `OWNER_CODE` secret; the owner adds other codes in the app (collection, avatar). Everyone adds cards; only the owner, and people the owner allows, delete. Cards are shared; counts and ranking are per person.
- Renamed to Nudge, "Swipe what matters" (Aston, 2026-11-24). The local folder is `Nudge`; the GitHub repo and the old GitHub Pages address still say mneme.
- The launch cover is in `index.html` (timing from Personal CFO; the slogan in `src/slogan.svg` is single strokes traced from the Sacramento font; `src/wordmark.svg` is Newsreader Bold; both OFL). It stays until the cards are ready, at most 12 s.
- Live at https://nudge.astonlu.com since 2026-11-24. The old GitHub Pages build is a separate site on Firebase and was not changed.

## Verification

- 2026-11-24, local: `./verify` passed (lint, 16 tests, build; sample cards absent from the production bundle).
- Demo mode in the built-in browser, 393 px, scripted pointer events: mouse and touch drags, flick, slow short drag, vertical drag, edge start, cancel, resize during a drag, 10 fast swipes in a row, arrow keys. All as designed.
- Same setup: sort, detail, delete to empty, one card left, unreadable image, image and text move and pinch, bad link, discard, preview, add, long text. Layout seen at 320, 393, and 1440 px. Read error seen against real Firestore (read only).
- `rank.js` simulation, 3 seeds, 40 cards, 60 days: liked cards shown 8 to 10 times as often, every card at least 5 times. The "lost" slot never fired in that setup.
- Local Cloudflare (`wrangler dev`): unknown code, owner and member sign-in, duplicate code, member cannot manage people or delete, delete after permission, same counts on two devices, separate counts per person, removed person signed out, foreign origin, image type. In the browser: owner adds a member, member adds a card and has no delete button. Launch cover frames seen at 560 and 1750 ms.
- Live site: page, sign-in page, wrong code refused, API closed without a code. Signing in, adding, and images were not tried on the live site.
- Not run: a physical iPhone (Safari and Home Screen), the save and delete failure messages, reduced motion, screen reader, the launch cover on a slow network, real speed of the launch animation.

- 2026-11-24, branch `three-buttons`, local: `./verify` passed (20 tests). Demo in the built-in browser at 320, 393, and 1440 px: deck, drag, collection, sort menu, template change, avatar change, member switch and add, add from a Threads link. Local Cloudflare with a throwaway database: migration 0002, avatar of owner and member, template change, refused for a member, a bad value, and without a code.
- Deployed 2026-11-24 from commit e20fa4f (version 27919f7d); migration 0002 is on the live database. Checked: page, script, style, and font files are served; API closed without a code. Not checked live: anything after sign-in.
- Not run: a physical iPhone (glass, keyboard with the add tools), the image picker, reduced motion, screen reader, failure messages.

- Deployed 2026-11-24 from commit 4854543 (version 1432c5d4), branch `ios-top-band`: `.topband` in `src/App.jsx` turns off the iOS 26+ top blur over the header (seen on Aston's iPhone). `./verify` passed; in the built-in browser the band is what the top edge hits. Aston confirmed on the iPhone that the header is clear. The rule comes from developer reports, not Apple documents.

- 2026-12-03, branch `card-styles`, cloud session: `./verify` passed (lint, 24 tests, build; sample cards absent). Every one of the 19 looks rendered on the server with four texts (short, two lines, list, 400 characters) without an error. Not seen in a browser: no browser was available in that session, so fit, line breaks and the look at 320 and 393 px are unchecked.

- Deployed 2026-12-04 by Aston (`npm run deploy`, version 7594aea3, nudge.astonlu.com), from main at da1eec6. `./verify` passed on his Mac (24 tests). The new styles were not yet seen on a phone after the deploy.
- Deployed again 2026-12-04 by Aston (version 528c41f3) with the Muse `模板` field (PR #6), 25 tests.
- 2026-12-04, branch `line-breaks`, cloud session: `./verify` passed (28 tests). Not seen in a browser: none was available in that session.
- 2026-12-04, after the deploy, Aston's Mac session measured cards in Chromium: words no longer split, but riso, sign and index still broke a kept clause at its inner `<wbr>`. Fixed in PR #8 (`keep-whole`, merged as c71e288) (no `<wbr>` inside `.t-keep`); server render checked. The same branch fixes `npm run demo` (卡片讀取失敗: five sample cards added in PR #5 had no history).
- Deployed 2026-12-04 from main at c71e288 (PR #8, version dfd32905, Aston's Mac session): `./verify` passed before `wrangler deploy`. The live script and stylesheet carry the `t-pc` fix. Checked in Chromium on `npm run demo` (same code, sample cards): all 16 kept clauses sit on one line; 「人生的每一份經歷，」 and 「把想做的事寫下來，」 rendered with `Template` in riso.0–2, sign.0–2 and index.0–1 stay on one line, with no `<wbr>` inside `.t-keep`. Not checked: the live site after sign-in, or a phone.
- 2026-12-06, branch `clip-columns` (17b0cf4), Aston's Mac: `./verify` passed (32 tests). Built-in browser (Chromium, `npm run demo`, `Template` at 353 px, four texts × clip.0, clip.1, riso, sign, ticket, label, index): clip now reads 看不清全程時，／先照亮下一步／就好。 (was 看不清全程／時，…); the other styles match PR #9. Clip still opens 人生的每一份經歷， into 人生的／每一份／經歷，: at clip's smallest type (28 px) the 9 characters need 252 px and the column is about 236 px, so this is the intended fallback, and no word is split.
- 2026-12-06, branch `clause-starts-line` (8e14aed), Aston's Mac: `./verify` passed (34 tests). Same browser setup plus one long-tier text: all seven looks show 把想做的事寫下來，／然後刪到只剩今天／做得完的。; the other short and mid texts are unchanged; on the long text the break stays hidden (lines such as 跌倒裡學會調整方向，最後 still occur, as designed). Not checked on an iPhone (Safari) or on the live site.
- Deployed 2026-12-06 from main at 09d7e23 (PRs #10 and #11, version ee2ab95c, Aston's Mac session): `./verify` passed before `wrangler deploy` (34 tests). The live page loads `index-Duj2J64M.js` and `index-BfLBL5cE.css`, the same files as the local build, with `br.t-nl` and `.t-keep.t-open` in the CSS. The sign-in page renders; its only console error is the expected 401 before sign-in. Real cards on the live site were not checked (they need a sign-in code), nor on an iPhone (Safari).
- 2026-12-04, branch `keep-whole-test` (fecaf00), Aston's Mac: `./verify` passed (31 tests). `Words` moved to `src/components/Words.js` so `tests/words.test.js` can render it; that test fails on the old `<wbr>` markup. In the built-in browser (Chromium, `npm run demo`, `Template` mounted at 353 px with three texts and six styles), riso, sign, ticket, label and index show 人生的每一份經歷，／都是禮物 and end every line of the long text at a mark or a whole word. Not checked on an iPhone (Safari).

- 2026-12-12, branch `motion-2026-12-12` (46470cb), Aston's Mac: `./verify` passed (lint, tests, build). Built-in browser (Chromium, `npm run demo`) at 393, 1280 and 1440 px, scripted pointer events: the label fades from 0.1 to 1 and locks at the threshold; a cancelled drag returns to 0; all 15 sample cards deleted one by one, each tile faded out, the others moved, and 還沒有卡片 appeared in the collection and on the deck; adding from empty shows ✓ 已加入 with an unchanged button width (116 px) and no toast; a forced swipe-save failure shows 上一次滑卡沒有存到 14 px above the buttons and leaves after 4 s; sort icon swap and arrow turn. Not checked: reduced motion in a browser (only the CSS rules), a screen reader, the busy state with a slow network (the demo store answers at once), an iPhone (Safari), the live site.

- Deployed 2026-12-12 from main at dad5fbb (PR #13) with `npm run deploy` (`./verify` passed first), version f4d64684-31f7-4b53-bf14-430f17cbd5a8, nudge.astonlu.com. Aston authorized the release through the parent session. Checked live: the page serves the new script and stylesheet (`.toasts`, `tileOut`, `--spring-snap`, 讀取失敗，請檢查網路, 已加入, 已刪除), the sign-in page renders, the API answers 401 without a code. No migration. Not checked live: anything after sign-in, an iPhone.

## Known issues / risks

- A short code can be guessed, and there is no try limit. Accepted by Aston on 2026-11-24.
- Free plan limits (Cloudflare docs, 2026-11-24): 100,000 Worker requests a day, KV 1 GB and 1,000 writes a day, D1 500 MB per database. Over the limit, calls fail; nothing is charged. 10 ms CPU per request was not measured on Cloudflare.
- Old cards: 2 of 4 moved on 2026-11-24 (text, with the owner's counts; read back from D1). The other 2 have images; Firebase Storage returns 402 because the project's billing account is closed. Aston decided on 2026-11-24 not to move them. Backup of all 4 documents: `~/Documents/nudge-backup/` (outside the repo).
- `npm audit`: 0，含開發工具（2026-12-22 更新 package-lock：vite 8.0.3 → 8.4.5、wrangler 4.167.0 → 4.176.2、ws、zod 等；執行期套件版本不變，Worker 打包結果逐字相同）。只動開發工具，正式站不需重新部署。
- Light look only. There is no dark mode.

## Next actions

- Check `card-styles` in a browser at 320 and 393 px, then on the iPhone, before merging.

- Merge `three-buttons` to main (local commits, not pushed).
- Check the app on a physical iPhone.
