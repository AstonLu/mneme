import { useEffect, useState } from "react";

const STAY = 4000;
const EXIT = 140; // --motion-fast

/** One short message above the three buttons. The live region stays mounted so it is announced. */
export default function Toast({ note, onDone }) {
  return (
    <div className="toasts" aria-live="polite">
      {note && <Note key={note.id} text={note.text} onDone={onDone} />}
    </div>
  );
}

function Note({ text, onDone }) {
  const [out, setOut] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setOut(true), STAY);
    return () => clearTimeout(timer);
  }, []);
  useEffect(() => {
    if (!out) return undefined;
    const timer = setTimeout(onDone, EXIT);
    return () => clearTimeout(timer);
  }, [out, onDone]);
  return <p className={out ? "toast out" : "toast"}>{text}</p>;
}
