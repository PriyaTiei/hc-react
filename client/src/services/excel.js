// Loads your own copy of the Excel library (version 0.20.3) the first time it is needed.
let excel;
export const loadExcel = () => excel ||= new Promise((ok, no) => {
  const script = document.createElement('script');
  script.src = '/vendor/xlsx.full.min.js';
  script.onload = () => ok(window.XLSX);
  script.onerror = () => { excel = null; no(new Error('Excel library not found.')); };
  document.head.append(script);
});
