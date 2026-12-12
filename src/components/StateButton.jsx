import { useState } from "react";
import { Icon } from "./Glass";

/**
 * A button that shows its own progress: idle → busy → done. Label and icon swap together inside it.
 * Every label is laid out once, hidden, so the width never changes.
 */
export default function StateButton({ state = "idle", idle, busy, done, className = "", disabled, ...rest }) {
  const [seen, setSeen] = useState(state);
  const [moved, setMoved] = useState(false);
  if (seen !== state) {
    setSeen(state);
    setMoved(true);
  }
  const labels = {
    idle,
    busy: <>{busy}<span className="dots" aria-hidden="true"><i /><i /><i /></span></>,
    done: <><Icon name="check" />{done}</>,
  };
  return (
    <button type="button" className={`state ${className}`} data-state={state} disabled={disabled || state !== "idle"} {...rest}>
      {Object.entries(labels).filter(([key, label]) => label && (key !== "done" || done)).map(([key, label]) => (
        <span key={key} className={key === state ? (moved ? "on new" : "on") : "off"} aria-hidden={key !== state}>{label}</span>
      ))}
    </button>
  );
}
