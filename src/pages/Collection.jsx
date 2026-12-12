import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Avatar from "../components/Avatar";
import { Thumb } from "../components/CardFace";
import Glass, { Icon, MarkButton, SwapIcon } from "../components/Glass";
import Notice from "../components/Notice";
import View from "../components/View";
import { seenCount, sortCards } from "../domain/rank";
import { formatDay, formatRatio } from "../lib/format";
import Account from "./Account";
import Detail from "./Detail";

const SORTS = {
  ratio: ["喜歡率", "half"], likes: ["喜歡數量", "yes"], seen: ["累積次數", "eye"], added: ["加入時間", "clock"],
};

/** Length = how often it was seen. Split = liked and skipped. */
function Bar({ card, most }) {
  const times = seenCount(card);
  if (!times) return <span className="bar" />;
  return (
    <span className="bar">
      <span style={{ width: `${Math.max(8, (times / most) * 100)}%` }}>
        {card.likes > 0 && <i className="a" style={{ flex: card.likes }} />}
        {card.skips > 0 && <i className="z" style={{ flex: card.skips }} />}
      </span>
    </span>
  );
}

const describe = (card) => `${card.content || "圖片卡片"}，喜歡率 ${formatRatio(card)}，滑到 ${seenCount(card)} 次，加入 ${formatDay(card.createdAt)}`;

const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const ms = (name) => parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name));

export default function Collection({ cards, me, getPeople, inert, onAdd, onTemplate, onAvatar, onDelete, onDrop, onSignOut, onClose }) {
  const [sort, setSort] = useState({ key: "ratio", ascending: false });
  const [menu, setMenu] = useState(false);
  const [account, setAccount] = useState(false);
  const [openId, setOpenId] = useState(null);
  const [leavingId, setLeavingId] = useState(null);
  const grid = useRef(null);
  const before = useRef(null); // tile positions just before a card is dropped
  const menuRef = useRef(null);
  const sorter = useRef(null);
  const title = useRef(null);
  const opened = cards.find((c) => c.id === openId);
  const most = Math.max(1, ...cards.map(seenCount));
  const order = sort.ascending ? "由低到高" : "由高到低";

  useEffect(() => { if (menu) menuRef.current.querySelector('[aria-checked="true"]').focus(); }, [menu]);

  // The deleted tile fades out first; then the others close the gap. The empty state comes last.
  const removeTile = (card) => {
    setOpenId(null);
    setLeavingId(card.id);
    setTimeout(() => {
      before.current = new Map([...grid.current.children].map((tile) => [tile.dataset.id, tile.getBoundingClientRect()]));
      setLeavingId(null);
      onDrop(card);
    }, ms("--motion-fast"));
  };
  useLayoutEffect(() => {
    const was = before.current;
    before.current = null;
    if (!was || calm()) return;
    for (const tile of grid.current.children) {
      const a = was.get(tile.dataset.id);
      if (!a) continue;
      const b = tile.getBoundingClientRect();
      if (a.left === b.left && a.top === b.top) continue;
      tile.animate([{ transform: `translate(${a.left - b.left}px,${a.top - b.top}px)` }, { transform: "none" }],
        { duration: ms("--motion-slow"), easing: "cubic-bezier(.22,1,.36,1)" });
    }
  }, [cards]);

  const closeMenu = () => { setMenu(false); sorter.current.focus(); };
  const choose = (change) => { setSort((s) => ({ ...s, ...change })); closeMenu(); };

  return (
    <>
      <View label="收藏" onClose={menu ? closeMenu : onClose} inert={inert || Boolean(opened) || account} onClick={() => setMenu(false)}>
        <div className="head">
          <h2 ref={title}>收藏</h2>
          <Glass icon="add" label="新增" className="round" onClick={onAdd} />
          <button ref={sorter} type="button" className="glass pill" aria-haspopup="menu" aria-expanded={menu}
            aria-label={`排序：${SORTS[sort.key][0]}，${order}`} onClick={(e) => { e.stopPropagation(); setMenu((m) => !m); }}>
            <SwapIcon name={SORTS[sort.key][1]} /><Icon name="down" className={sort.ascending ? "turn up" : "turn"} />
          </button>
          <button type="button" className="avatarbtn" aria-label={`帳號 ${me.code}`} onClick={() => setAccount(true)}><Avatar code={me.code} avatar={me.avatar} /></button>
        </div>
        {menu && (
          <div ref={menuRef} className="menu" role="menu" onClick={(e) => e.stopPropagation()}>
            {Object.entries(SORTS).map(([key, [text, icon]]) => (
              <button key={key} type="button" role="menuitemradio" aria-checked={key === sort.key} onClick={() => choose({ key })}><Icon name={icon} />{text}</button>
            ))}
            <hr />
            <button type="button" role="menuitemradio" aria-checked={!sort.ascending} onClick={() => choose({ ascending: false })}><Icon name="down" />由高到低</button>
            <button type="button" role="menuitemradio" aria-checked={sort.ascending} onClick={() => choose({ ascending: true })}><Icon name="up" />由低到高</button>
          </div>
        )}
        <div className="body" onScroll={(e) => { title.current.style.opacity = Math.max(0, 1 - e.currentTarget.scrollTop / 28); }}>
          {cards.length === 0 && <Notice title="還沒有卡片" />}
          <div ref={grid} className="grid">
            {sortCards(cards, sort.key, sort.ascending).map((card) => (
              <button key={card.id} data-id={card.id} type="button" className={card.id === leavingId ? "tile out" : "tile"} aria-label={describe(card)} onClick={() => setOpenId(card.id)}>
                <Thumb card={card} />
                <Bar card={card} most={most} />
              </button>
            ))}
          </div>
        </div>
        <div className="row3"><MarkButton label="回到滑卡" data-focus onClick={onClose} /></div>
      </View>
      {account && <Account me={me} onAvatar={onAvatar} getPeople={getPeople} onSignOut={onSignOut} onClose={() => setAccount(false)} />}
      {opened && (
        <Detail card={opened} canDelete={me.canDelete} onTemplate={(template) => onTemplate(opened, template)} onClose={() => setOpenId(null)}
          onDelete={() => onDelete(opened)} onDeleted={() => removeTile(opened)} />
      )}
    </>
  );
}
