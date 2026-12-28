export function downloadFile(filename, content, type) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** CSV pour Excel. Une cellule qui commence par = + - @ serait lue comme une formule : on la neutralise. */
export function downloadCsv(name, headers, rows) {
  const cell = (v) => {
    const s = String(v ?? '');
    const isFormula = /^[=+\-@\t\r]/.test(s) && !/^\+?[\d\s().-]+$/.test(s); // un numéro +33… reste tel quel
    return `"${(isFormula ? `'${s}` : s).replace(/"/g, '""')}"`;
  };
  const csv = [headers, ...rows].map((r) => r.map(cell).join(';')).join('\r\n');
  downloadFile(`aem-${name}-${new Date().toISOString().slice(0, 10)}.csv`, `\ufeff${csv}`, 'text/csv;charset=utf-8;');
}
