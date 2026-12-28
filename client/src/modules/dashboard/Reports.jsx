import { useEffect, useState } from 'react';
import { getReport } from './dashboardService.js';
import { formatDate, exportExcel } from './format.js';

const HEADINGS = ['Employee Number', 'Name', 'Department Code', 'Department Name', 'Manager ID', 'Manager Name', 'Date of Joining', 'Leaving Date', 'Actual Leaving Date'];
export default function Reports({ meta, dept, type, active }) {
  const [f, setF] = useState({ mode: 'available', month: '', q: '', asOn: meta.dates[0] || '' });
  const [rows, setRows] = useState([]);
  useEffect(() => {
    if (!active) return;
    let current = true;
    const wait = setTimeout(() => getReport({ ...f, dept, type }).then(d => { if (current) setRows(d); }).catch(e => window.alert(e.message)), 250);
    return () => { current = false; clearTimeout(wait); };
  }, [f, dept, type, active]);
  const set = key => e => { const v = e.target.value; setF(x => ({ ...x, [key]: v })); };
  return (<>
    <div className="section-head"><h3>▤ Employee Report</h3><button className="action" type="button" onClick={() => exportExcel(rows, 'Headcount_Employee_Report.xlsx')}>Export Report to Excel</button></div>
    <div className="report-controls">
      <div><label htmlFor="reportMode">Report Type</label><select id="reportMode" value={f.mode} onChange={set('mode')}>
        <option value="available">Actual Available</option><option value="left">Actual Left Members</option><option value="scheduled">Scheduled Relieving</option><option value="all">All Snapshot Records</option></select></div>
      <div><label htmlFor="reportMonth">Relieving Month</label><input type="month" id="reportMonth" value={f.month} onChange={set('month')} /></div>
      <div><label htmlFor="reportSearch">Search Employee</label><input type="search" id="reportSearch" placeholder="Employee ID or name" value={f.q} onChange={set('q')} /></div>
      <div><label htmlFor="reportDate">Snapshot Date</label><select id="reportDate" value={f.asOn} onChange={set('asOn')}>{meta.dates.map(d => <option key={d} value={d}>{formatDate(d)}</option>)}</select></div>
    </div>
    <p className="note">{rows.length.toLocaleString()} employees. {rows.length > 250 ? 'Showing first 250; export has all.' : ''}</p>
    <div className="tablewrap report-table"><table>
      <thead><tr>{HEADINGS.map(h => <th key={h}>{h}</th>)}</tr></thead>
      <tbody>{rows.slice(0, 250).map((r, i) => <tr key={i}>{HEADINGS.map(h => <td key={h}>{r[h]}</td>)}</tr>)}</tbody>
    </table></div>
  </>);
}
