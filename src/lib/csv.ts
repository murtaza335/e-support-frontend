/**
 * A cell that starts with = + - @ (or a tab or carriage return) can be run as a formula when the
 * file is opened in a spreadsheet. A leading apostrophe keeps it as plain text (plan 7.5).
 */
export function safeCell(value: string | number | boolean | null | undefined): string {
  const text = value === null || value === undefined ? "" : String(value);
  return /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
}

const quote = (s: string) => `"${s.replace(/"/g, '""')}"`;

/** Rows to CSV text: every cell neutralised and quoted, CRLF line ends. */
export function toCsv(header: string[], rows: (string | number | boolean | null | undefined)[][]): string {
  return [header, ...rows].map((r) => r.map((c) => quote(safeCell(c))).join(",")).join("\r\n");
}

/** Offers `text` as a download. Browser only. */
export function downloadCsv(filename: string, text: string): void {
  const url = URL.createObjectURL(new Blob(["﻿", text], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
