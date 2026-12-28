import { useEffect, useState } from 'react';
import { getHistory } from './dataService.js';

export default function DataHistory({ version }) {
  const [type, setType] = useState('EditHistory');
  const [rows, setRows] = useState([]);
  useEffect(() => { getHistory(type).then(setRows).catch(() => setRows([])); }, [type, version]);
  const button = (id, label) => <button type="button" className={'btn ' + (type === id ? 'active' : 'secondary')} onClick={() => setType(id)}>{label}</button>;
  return (
    <section className="panel">
      <div className="top"><h3>Change History</h3><div className="historybar">{button('EditHistory', '◷ Edit History')}{button('DeleteHistory', '▤ Delete History')}</div></div>
      <p className="muted">Last 100 changes.</p>
      <div className="tablewrap"><table id="historyTable">
        <thead><tr>{['Time', 'Data', 'Action', 'Date / Scope', 'Count', 'Details'].map(h => <th key={h}>{h}</th>)}</tr></thead>
        <tbody>{rows.map(r => <tr key={r.id}>
          <td>{new Date(r.at).toLocaleString()}</td><td>{r.dataType}</td><td>{r.action}</td><td>{r.scope}</td><td>{r.count}</td>
          <td><details><summary>View values</summary><pre style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', maxWidth: 650, maxHeight: 260, overflow: 'auto' }}>{JSON.stringify(r.details, null, 2)}</pre></details></td>
        </tr>)}</tbody>
      </table></div>
    </section>
  );
}
