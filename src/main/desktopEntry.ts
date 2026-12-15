/**
 * An XDG autostart entry. `Exec` has its own quoting rules: the path goes in double
 * quotes with `"`, `` ` ``, `$` and `\` escaped, backslashes are escaped once more as
 * in any string value, and a literal `%` is doubled because it starts a field code.
 */
export function desktopEntry(executable: string): string {
  const quoted = executable
    .replace(/["`$\\]/g, '\\$&')
    .replace(/\\/g, '\\\\')
    .replace(/%/g, '%%')
  return [
    '[Desktop Entry]',
    'Type=Application',
    'Name=Glance Calendar',
    `Exec="${quoted}"`,
    'Terminal=false',
    '',
  ].join('\n')
}
