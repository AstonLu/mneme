/** A whole-page state: loading, error, or empty. It enters after whatever was there has left. */
export default function Notice({ title, action, onAction }) {
  return (
    <div className="notice" role="status">
      <p className="notice-title">{title}</p>
      {action && <button className="btn" onClick={onAction}>{action}</button>}
    </div>
  );
}
