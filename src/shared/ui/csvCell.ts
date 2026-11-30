/** Encode an exported CSV cell and prevent formula interpretation in spreadsheets. */
export function csvCell(value: string): string {
  const literal = /^(?:\t|\r|\n|\s*[=+@-])/.test(value) ? `'${value}` : value;
  return /[",\r\n]/.test(literal) ? `"${literal.replace(/"/g, '""')}"` : literal;
}
