/**
 * CSV cell escaping for analytics exports.
 *
 * Cells beginning with =, +, -, @, tab or CR are interpreted as FORMULAS when
 * the export is opened in Excel/LibreOffice — the classic CSV injection
 * attack. Names and labels here are user-entered, so an unsanitized export
 * is a code-execution vector aimed at whoever opens it in a spreadsheet.
 * The standard mitigation is a leading single quote; embedded double quotes
 * are doubled per RFC 4180.
 */
export function escapeCsvCell(value: string | number): string {
  let text = String(value);
  if (/^[=+\-@\t\r]/.test(text)) {
    text = `'${text}`;
  }
  return /[",\n]/.test(text) || text.startsWith("'") ? `"${text.replace(/"/g, '""')}"` : text;
}
