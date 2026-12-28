import { useCallback, useEffect, useRef, useState } from 'react';

const byText = (a, b) => a.localeCompare(b, undefined, { numeric: true });
// Column filters for one table. columns: [{ label, get, sort }]. Stores the HIDDEN values.
export function useFilters(rows, columns) {
  const [hidden, setHidden] = useState({});
  const [menu, setMenu] = useState(null);
  const close = useCallback(() => setMenu(null), []);
  const get = key => columns.find(c => c.key === key).get;
  const visible = rows.filter(r => Object.entries(hidden).every(([key, set]) => !set.has(get(key)(r))));
  const button = key => <button type="button" className={'colfilter' + (hidden[key] ? ' active' : '')} aria-label={'Filter ' + columns.find(c => c.key === key).label}
    onClick={e => setMenu(menu?.key === key ? null : { key, rect: e.currentTarget.getBoundingClientRect() })}>▾</button>;
  const col = menu && columns.find(c => c.key === menu.key);
  const popup = col && <FilterMenu key={col.key} label={col.label} rect={menu.rect} onClose={close}
    values={[...new Set(rows.map(col.get))].sort(col.sort || byText)} hidden={hidden[col.key]}
    onApply={set => { setHidden(h => { const n = { ...h }; if (set?.size) n[col.key] = set; else delete n[col.key]; return n; }); setMenu(null); }} />;
  return { visible, button, popup, close };
}
function FilterMenu({ label, values, hidden, rect, onApply, onClose }) {
  const [selected, setSelected] = useState(() => new Set(values.filter(v => !hidden?.has(v))));
  const [term, setTerm] = useState('');
  const box = useRef(null);
  useEffect(() => {
    const outside = e => { if (!box.current.contains(e.target) && !e.target.closest('.colfilter')) onClose(); };
    const esc = e => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('click', outside); document.addEventListener('keydown', esc); window.addEventListener('resize', onClose);
    return () => { document.removeEventListener('click', outside); document.removeEventListener('keydown', esc); window.removeEventListener('resize', onClose); };
  }, [onClose]);
  const match = q => values.filter(v => v.toLowerCase().includes(q.trim().toLowerCase()));
  const shown = match(term);
  const count = shown.filter(v => selected.has(v)).length;
  const toggle = (list, on) => setSelected(s => { const n = new Set(s); list.forEach(v => on ? n.add(v) : n.delete(v)); return n; });
  const apply = () => onApply(new Set(values.filter(v => !selected.has(v))));
  const style = { left: Math.min(Math.max(8, rect.left), Math.max(8, window.innerWidth - 268)), top: rect.bottom + 340 > window.innerHeight ? Math.max(8, rect.top - 344) : rect.bottom + 4 };
  return (
    <div className="filter-menu" ref={box} style={style}>
      <input type="search" autoFocus placeholder={'Search ' + label} value={term}
        onChange={e => { setTerm(e.target.value); setSelected(new Set(match(e.target.value))); }} onKeyDown={e => { if (e.key === 'Enter' && selected.size) apply(); }} />
      <label className="filter-all"><input type="checkbox" disabled={!shown.length} checked={shown.length > 0 && count === shown.length}
        ref={el => { if (el) el.indeterminate = count > 0 && count < shown.length; }} onChange={e => toggle(shown, e.target.checked)} />
        <span>{term ? '(Select all search results)' : '(Select all)'}</span></label>
      <div className="filter-list">
        {shown.map(v => <label key={v}><input type="checkbox" checked={selected.has(v)} onChange={e => toggle([v], e.target.checked)} /><span>{v}</span></label>)}
        {!shown.length && <div className="filter-none">No matching values</div>}
      </div>
      <div className="filter-actions"><button type="button" className="btn" onClick={() => onApply(null)}>Clear filter</button>
        <button type="button" className="btn primary" disabled={!selected.size} onClick={apply}>Apply</button></div>
    </div>
  );
}
