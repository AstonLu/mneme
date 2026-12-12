import { useState } from "react";
import { pause } from "../lib/hold";
import StateButton from "./StateButton";
import View from "./View";

/** With `done`, the button shows the result for a moment, then `onDone` runs. */
export default function Confirm({ title, action, busy: busyText = "處理中", done, keep, onConfirm, onDone, onClose }) {
  const [state, setState] = useState("idle"); // idle | busy | done
  const [failed, setFailed] = useState(false);
  const busy = state !== "idle";
  const confirm = async () => {
    setState("busy");
    setFailed(false);
    try {
      await onConfirm();
    } catch (err) {
      console.error(err);
      setFailed(true);
      setState("idle");
      return;
    }
    if (!done) return;
    setState("done");
    await pause();
    onDone();
  };
  return (
    <View className="scrim" role="alertdialog" label={title} onClose={busy ? undefined : onClose}
      onClick={(e) => { if (e.target === e.currentTarget && !busy) onClose(); }}>
      <div className="sheet">
        <p>{title}</p>
        {failed && <p className="err" role="alert">沒有成功，請再試一次</p>}
        <StateButton className="go" state={state} idle={action} busy={busyText} done={done} onClick={confirm} />
        <button type="button" data-focus disabled={busy} onClick={onClose}>{keep}</button>
      </div>
    </View>
  );
}
