export function csvCell(value: unknown) {
  let content = String(value ?? "");
  if (/^[\s\u0000-\u0020]*[=+@-]|^[\t\r\n]/.test(content))
    content = "'" + content;
  return '"' + content.replaceAll('"', '""') + '"';
}
