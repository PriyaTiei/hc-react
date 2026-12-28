import { loadExcel } from '../../services/excel.js';
export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const TYPES = ['All', 'Trainee', 'Type-3', 'AE/TL'];
export const formatDate = d => { const [y, m, day] = d.split('-'); return `${day}-${MONTHS[m - 1]}-${y}`; };
export const monthName = m => MONTHS[Number(m.slice(5)) - 1] + ' ' + m.slice(0, 4);
export const signed = n => (n > 0 ? '+' : '') + n;
export async function exportExcel(rows, file) {
  try {
    const XLSX = await loadExcel();
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), 'Report');
    XLSX.writeFile(wb, file);
  } catch (e) { window.alert(e.message); }
}
