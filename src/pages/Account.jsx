import { useEffect, useState } from "react";
import Avatar from "../components/Avatar";
import Confirm from "../components/Confirm";
import StateButton from "../components/StateButton";
import { pause } from "../lib/hold";
import Glass, { Icon } from "../components/Glass";
import View from "../components/View";
import { AVATARS } from "../domain/avatars";

function AvatarPicker({ me, onSave, onClose }) {
  const [chosen, setChosen] = useState(me.avatar);
  const [state, setState] = useState("idle"); // idle | busy | done
  const [failed, setFailed] = useState(false);
  const busy = state !== "idle";
  const save = async () => {
    if (!chosen || chosen === me.avatar) { onClose(); return; }
    setState("busy");
    setFailed(false);
    try {
      await onSave(chosen);
    } catch (err) {
      console.error(err);
      setFailed(true);
      setState("idle");
      return;
    }
    setState("done");
    await pause();
    onClose();
  };
  return (
    <View className="scrim" label="選頭像" onClose={busy ? undefined : onClose}
      onClick={(e) => { if (e.target === e.currentTarget && !busy) onClose(); }}>
      <div className="sheet picker">
        <div className="now"><Avatar code={me.code} avatar={chosen} size={112} pop /></div>
        <div className="picks">
          {Object.entries(AVATARS).map(([key, name]) => (
            <button key={key} type="button" aria-label={name} aria-pressed={key === chosen} onClick={() => setChosen(key)}><Avatar avatar={key} size={80} /></button>
          ))}
        </div>
        {failed && <p className="err" role="alert">頭像沒有存到，請再試一次</p>}
        <StateButton className="primary" data-focus state={state} idle="完成" busy="儲存中" done="已儲存" onClick={save} />
      </div>
    </View>
  );
}

/** Your code, avatar, sign-out, and for the owner: who else has a code and who may delete cards. */
export default function Account({ me, getPeople, onAvatar, onSignOut, onClose }) {
  const [list, setList] = useState(null); // null while loading
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [adding, setAdding] = useState("idle"); // idle | busy | done
  const [asking, setAsking] = useState(null); // "leave" | "avatar" | a person to remove

  useEffect(() => {
    if (!me.owner) return undefined;
    let live = true;
    getPeople().list().then((found) => { if (live) setList(found); }, (err) => {
      console.error(err);
      if (live) setError("成員讀取失敗");
    });
    return () => { live = false; };
  }, [me.owner, getPeople]);

  const attempt = async (work, text) => {
    setBusy(true);
    setError("");
    try {
      await work();
    } catch (err) {
      console.error(err);
      setError(err.status === 409 ? "這個 code 已經有人用" : text);
    } finally {
      setBusy(false);
    }
  };
  const add = async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    setAdding("busy");
    let person = null;
    await attempt(async () => { person = await getPeople().add(new FormData(form).get("code")); }, "沒有加入，請再試一次");
    if (!person) { setAdding("idle"); return; }
    setList((l) => [...l, person]);
    setAdding("done");
    await pause();
    form.reset();
    setAdding("idle");
  };
  const toggle = (person) => attempt(async () => {
    await getPeople().setCanDelete(person.id, !person.canDelete);
    setList((l) => l.map((p) => (p.id === person.id ? { ...p, canDelete: !p.canDelete } : p)));
  }, "沒有改成功，請再試一次");

  return (
    <>
      <View label="帳號" onClose={onClose} inert={Boolean(asking)}>
        <div className="head">
          <Glass icon="back" label="回到收藏" className="round first" data-focus onClick={onClose} />
          <Glass icon="leave" label="登出" className="round" onClick={() => setAsking("leave")} />
        </div>
        <div className="body account">
          <button type="button" className="avatarbtn mine" aria-label="更換頭像" onClick={() => setAsking("avatar")}><Avatar code={me.code} avatar={me.avatar} size={112} /></button>
          <h2>{me.code}</h2>
          {me.owner && (
            <section aria-label="成員">
              {list?.map((person) => (
                <div className="person" key={person.id}>
                  <Avatar code={person.code} avatar={person.avatar} size={40} />
                  <span>{person.code}</span>
                  <small aria-hidden="true">可刪卡</small>
                  <button type="button" className="switch" role="switch" aria-checked={person.canDelete} disabled={busy}
                    aria-label={`${person.code} 可以刪除卡片`} onClick={() => toggle(person)}><i /></button>
                  <button type="button" className="more" disabled={busy} aria-label={`移除 ${person.code}`} onClick={() => setAsking(person)}><Icon name="more" /></button>
                </div>
              ))}
              {list && (
                <form className="person join" onSubmit={add}>
                  <label>
                    <i aria-hidden="true"><Icon name="add" /></i>
                    <input name="code" aria-label="新成員的 code" placeholder="新成員的 code" maxLength="40" autoComplete="off"
                      autoCapitalize="none" autoCorrect="off" spellCheck="false" required />
                  </label>
                  <StateButton type="submit" className="act" disabled={busy} state={adding} idle="加入" busy="加入中" done="已加入" />
                </form>
              )}
              {!list && !error && <p>讀取中</p>}
            </section>
          )}
          {error && <p className="err" role="alert">{error}</p>}
        </div>
      </View>
      {asking === "avatar" && <AvatarPicker me={me} onSave={onAvatar} onClose={() => setAsking(null)} />}
      {asking === "leave" && <Confirm title="要登出嗎？" action="登出" busy="登出中" keep="取消" onConfirm={onSignOut} onClose={() => setAsking(null)} />}
      {asking?.id && (
        <Confirm title={`移除 ${asking.code}？滑卡紀錄會一起刪除`} action="移除" busy="移除中" keep="保留" onClose={() => setAsking(null)}
          onConfirm={async () => {
            await getPeople().remove(asking.id);
            setList((l) => l.filter((p) => p.id !== asking.id));
            setAsking(null);
          }} />
      )}
    </>
  );
}
