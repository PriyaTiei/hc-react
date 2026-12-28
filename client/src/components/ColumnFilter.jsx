import { useEffect, useRef, useState } from 'react';
// Searchable multi-select filter popup. allowed = chosen values, or undefined for all.
export default function ColumnFilter({ title, options, allowed, rect, onApply, onClose }) {
  const [checked, setChecked] = useState(() => new Set(options.filter(v => !allowed || allowed.has(v))));
  const [term, setTerm] = useState('');
  const box = useRef(null);
  useEffect(() => {
    const down = e => { if (!box.current.contains(e.target) && !e.target.closest('.column-filter, .volume-filter-button')) onClose(); };
    const esc = e => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('pointerdown', down); document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', down); document.removeEventListener('keydown', esc); };
  }, [onClose]);
  const shown = options.filter(v => (v || '(Blank)').toLowerCase().includes(term.trim().toLowerCase()));
  const mark = on => setChecked(s => { const n = new Set(s); shown.forEach(v => on ? n.add(v) : n.delete(v)); return n; });
  const style = { left: Math.max(8, Math.min(rect.left, window.innerWidth - 300)), top: rect.bottom + 340 > window.innerHeight ? Math.max(8, rect.top - 345) : rect.bottom + 6 };
  return (
    <div className="column-filter-popup" ref={box} style={style}>
      <div className="filter-popup-title">{title}</div>
      <input id="filterSearch" type="search" autoFocus placeholder="Search values..." aria-label="Search filter values" value={term} onChange={e => setTerm(e.target.value)} />
      <div className="filter-selection"><button type="button" onClick={() => mark(true)}>Select all</button><button type="button" onClick={() => mark(false)}>Deselect all</button></div>
      <div className="filter-options">
        {shown.map(v => <label className="filter-option" key={v}><input type="checkbox" checked={checked.has(v)}
          onChange={() => setChecked(s => { const n = new Set(s); n.has(v) ? n.delete(v) : n.add(v); return n; })} /><span>{v || '(Blank)'}</span></label>)}
      </div>
      <div className="filter-footer">
        <button type="button" onClick={() => onApply(null)}>Clear filter</button>
        <button type="button" onClick={onClose}>Cancel</button>
        <button type="button" id="filterApply" onClick={() => onApply(checked.size === options.length ? null : checked)}>Apply</button>
      </div>
    </div>
  );
}
