import { useState } from 'react';
import { text } from './DataManagement.jsx';

export default function EditRecord({ title, record, fields, onSave, onClose }) {
  const [v, setV] = useState(() => Object.fromEntries(fields.map(k => [k, text(record[k])])));
  const changed = () => Object.fromEntries(Object.entries(v).filter(([k, value]) => value !== text(record[k])));
  return (
    <div className="modalwrap" role="dialog" aria-modal="true" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal">
        <h3>{title}</h3>
        <div className="formgrid">{fields.map(k => <div key={k}><label>{k}<input value={v[k]} onChange={e => { const value = e.target.value; setV(x => ({ ...x, [k]: value })); }} /></label></div>)}</div>
        <p className="warn">ID and date are locked.</p>
        <div className="modalactions"><button className="btn secondary" type="button" onClick={onClose}>Cancel</button><button className="btn" type="button" onClick={() => onSave(changed())}>Update</button></div>
      </div>
    </div>
  );
}
