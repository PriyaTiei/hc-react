export default function Modal({ title, closeLabel = 'Close', onClose, children }) {
  return (
    <div className="plan-modal"><div className="plan-modal-panel">
      <div className="plan-modal-head"><h3>{title}</h3><button className="btn" type="button" onClick={onClose}>{closeLabel}</button></div>
      {children}
    </div></div>
  );
}
