import { useState } from 'react';
import SearchPicker from '../../components/SearchPicker.jsx';
import CommentDialog from './CommentDialog.jsx';
import { signed } from './format.js';

const COLUMNS = [['name', 'Department'], ['plan', 'Plan'], ['actual', 'Actual'], ['variance', 'Variance / Comment'], ['relieving', 'Relieving'], ['bank', 'Bank M/P']];
// Same storage key as before, so comments already saved in this app stay.
const commentKey = (f, dept) => 'hc-comment:' + JSON.stringify([f.date, f.planType, f.type, dept]);
const read = key => { try { return localStorage.getItem(key) || ''; } catch { return ''; } };

export default function DeptTable({ meta, result }) {
  const [filter, setFilter] = useState('All');
  const [sort, setSort] = useState({ key: null, dir: 1 });
  const [editing, setEditing] = useState(null);
  const [, setSaved] = useState(0);
  const f = result?.filters;
  const value = (r, k) => k === 'variance' ? (r.plan === null ? null : r.actual - r.plan) : r[k];
  let rows = (result?.data.rows || []).filter(r => filter === 'All' || r.name === filter);
  if (sort.key) rows = [...rows].sort((a, b) => {
    const x = value(a, sort.key), y = value(b, sort.key);
    if (x === null) return y === null ? 0 : 1;
    if (y === null) return -1;
    return (typeof x === 'string' ? x.localeCompare(y) : x - y) * sort.dir;
  });
  function saveComment(text) {
    try {
      if (text) localStorage.setItem(editing.key, text); else localStorage.removeItem(editing.key);
      setEditing(null); setSaved(n => n + 1);
    } catch (e) { window.alert('Could not save comment: ' + e.message); }
  }
  return (
    <section className="panel">
      <div className="section-head table-header">
        <h3>Department-wise Plan vs Actual{f ? ' · ' + f.type : ''}</h3>
        <div className="table-tools">
          <SearchPicker value={filter} options={meta.departments} onPick={setFilter} id={{ button: 'tableFilterButton', search: 'tableDeptSearch' }}
            classes={{ combo: 'table-filter-combo', popup: 'table-filter-popup', options: 'table-filter-options' }} />
          <button type="button" id="clearTableFilters" className="action" onClick={() => { setFilter('All'); setSort({ key: null, dir: 1 }); }}>Clear</button>
        </div>
      </div>
      <div className="tablewrap overview-table"><table>
        <thead><tr>{COLUMNS.map(([key, label]) => <th key={key}><button type="button" onClick={() => setSort(s => s.key === key ? { key, dir: -s.dir } : { key, dir: 1 })}>
          {label}{sort.key === key ? (sort.dir === 1 ? ' ▲' : ' ▼') : ' ↕'}</button></th>)}</tr></thead>
        <tbody>
          {rows.map(r => {
            const diff = value(r, 'variance'), key = commentKey(f, r.name), comment = read(key);
            return <tr key={r.name}>
              <td>{r.name}</td><td>{r.plan ?? '—'}</td><td>{r.actual}</td>
              <td className={diff === null ? '' : diff >= 0 ? 'positive' : 'negative'}>{diff === null ? '—' : signed(diff)}
                <button type="button" className={'comment-button' + (comment ? ' has-comment' : '')} title={comment || 'Add variance comment'}
                  onClick={() => setEditing({ key, context: `${r.name} · ${f.date} · ${f.planType} · ${f.type}`, text: comment })}>{comment ? '✎ ●' : '✎'}</button></td>
              <td>{r.relieving}</td><td>{r.bank}</td>
            </tr>;
          })}
          {!rows.length && <tr><td colSpan="6">No matching departments.</td></tr>}
        </tbody>
      </table></div>
      {editing && <CommentDialog {...editing} onSave={saveComment} onClose={() => setEditing(null)} />}
    </section>
  );
}
