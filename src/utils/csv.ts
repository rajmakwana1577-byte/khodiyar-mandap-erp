// ============================================================================
// Excel-compatible CSV Export (with UTF-8 BOM for proper Gujarati rendering)
// ============================================================================

function escapeCell(value: unknown): string {
  const str = value === null || value === undefined ? '' : String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildCSV(headers: string[], rows: unknown[][]): string {
  const lines = [headers.map(escapeCell).join(',')];
  for (const row of rows) {
    lines.push(row.map(escapeCell).join(','));
  }
  // Prepend UTF-8 BOM so Microsoft Excel / LibreOffice opens Gujarati text correctly
  return '\uFEFF' + lines.join('\r\n');
}

export function downloadCSV(filename: string, headers: string[], rows: unknown[][]): void {
  const csv = buildCSV(headers, rows);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename.endsWith('.csv') ? filename : `${filename}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
