import { useEffect, useState } from "react";

const ICONS = {
  add: <path d="M12 5v14M5 12h14" />,
  no: <path d="M6.5 6.5l11 11M17.5 6.5l-11 11" />,
  yes: <path d="M12 20s-7.5-4.6-7.5-10.2A4.2 4.2 0 0 1 12 7.2a4.2 4.2 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20z" />,
  sort: <path d="M4 7h16M7 12h10M10 17h4" />,
  back: <path d="M14.5 5.5L8 12l6.5 6.5" />,
  trash: <path d="M5 7.5h14M10 7.5V5h4v2.5M7 7.5l.8 11.5h8.4L17 7.5" />,
  person: <><circle cx="12" cy="8" r="3.800" /><path d="M4.500 20c.6-4.200 3.500-6.500 7.500-6.500s6.900 2.300 7.500 6.500" /></>,
  book: <path d="M5.5 18.5V6A2 2 0 0 1 7.5 4H18.5v12.5H7.5a2 2 0 0 0-2 2 2 2 0 0 0 2 2h11" />,
  chain: <path d="M10 14a4 4 0 0 0 5.700 0l3-3a4 4 0 0 0-5.700-5.700l-1 1M14 10a4 4 0 0 0-5.700 0l-3 3a4 4 0 0 0 5.700 5.700l1-1" />,
  more: <path d="M5 12h.01M12 12h.01M19 12h.01" strokeWidth="3" />,
  leave: <path d="M10 5H7a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h3M10 12h9M15.5 8.5L19 12l-3.5 3.5" />,
  link: <path d="M8 16L17 7M10 7h7v7" />,
  image: <><rect x="4" y="5" width="16" height="14" rx="3" /><circle cx="9" cy="10" r="1.6" /><path d="M5 17l5-4 3 2.5 3-3 4 4" /></>,
  eye: <><path d="M3 12s3.2-5.5 9-5.5S21 12 21 12s-3.2 5.5-9 5.5S3 12 3 12z" /><circle cx="12" cy="12" r="2.4" /></>,
  clock: <><circle cx="12" cy="12" r="8" /><path d="M12 7.5V12l3 2" /></>,
  half: <><path d="M12 20s-7.5-4.6-7.5-10.2A4.2 4.2 0 0 1 12 7.2z" fill="currentColor" /><path d="M12 20s-7.5-4.6-7.5-10.2A4.2 4.2 0 0 1 12 7.2a4.2 4.2 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20z" /></>,
  down: <path d="M12 5v14M6.5 13.5L12 19l5.5-5.5" />,
  next: <path d="M5 12h14M13 6l6 6-6 6" />,
  up: <path d="M12 19V5M6.5 10.5L12 5l5.5 5.5" />,
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
};

export function Icon({ name, className = "" }) {
  return <svg className={`icon ${className}`} viewBox="0 0 24 24" aria-hidden="true">{ICONS[name]}</svg>;
}

/** Icons of unrelated shape: the old one shrinks and fades out while the new one grows in. */
export function SwapIcon({ name }) {
  const [seen, setSeen] = useState(name);
  const [prev, setPrev] = useState(null);
  const [moved, setMoved] = useState(false);
  if (seen !== name) {
    setSeen(name);
    setPrev(seen);
    setMoved(true);
  }
  useEffect(() => {
    if (prev === null) return undefined;
    const timer = setTimeout(() => setPrev(null), 140);
    return () => clearTimeout(timer);
  }, [prev]);
  return (
    <span className="swap">
      {prev && <Icon key={`was-${prev}`} name={prev} className="gone" />}
      <Icon key={name} name={name} className={moved ? "new" : ""} />
    </span>
  );
}

/** Give `label` to an icon-only button, or children to a pill. */
export default function Glass({ icon, label, className = "", children, ...rest }) {
  return (
    <button type="button" className={`glass ${className}`} aria-label={label} {...rest}>
      <Icon name={icon} />
      {children}
    </button>
  );
}

/** The two cards of the app icon. The front one leans with a drag. */
export function MarkButton({ label, ...rest }) {
  return (
    <button type="button" className="glass mk" aria-label={label} {...rest}>
      <svg viewBox="162 152 700 700" aria-hidden="true">
        <rect x="249" y="217" width="424" height="565" rx="76" fill="#7fe3b6" transform="rotate(-8 410 750)" />
        <rect className="f" x="290" y="210" width="414" height="552" rx="75" fill="#fff" fillOpacity=".85" />
      </svg>
    </button>
  );
}
