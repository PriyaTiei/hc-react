import { useEffect, useRef, useState } from 'react';
// Button that opens a searchable list of departments.
export default function SearchPicker({ value, options, onPick, id, classes }) {
  const [open, setOpen] = useState(false);
  const [term, setTerm] = useState('');
  const box = useRef(null);
  useEffect(() => {
    const outside = e => { if (!box.current.contains(e.target)) setOpen(false); };
    document.addEventListener('click', outside);
    return () => document.removeEventListener('click', outside);
  }, []);
  const label = v => v === 'All' ? 'All Departments' : v;
  return (
    <div className={classes.combo} ref={box}>
      <button type="button" id={id.button} className={classes.button} aria-expanded={open} onClick={() => { setOpen(!open); setTerm(''); }}>{label(value)} ▾</button>
      {open && <div className={classes.popup}>
        <input id={id.search} type="search" autoFocus placeholder="Search departments..." aria-label="Search departments" value={term} onChange={e => setTerm(e.target.value)} />
        <div className={classes.options}>{['All', ...options].filter(v => label(v).toLowerCase().includes(term.trim().toLowerCase())).map(v =>
          <button type="button" key={v} onClick={() => { onPick(v); setOpen(false); }}>{label(v)}</button>)}</div>
      </div>}
    </div>
  );
}
