/** Error type and code only: messages can quote what the visitor typed, and logs must not. */
export function errorLabel(e: unknown): string {
  if (!(e instanceof Error)) return "unknown error";
  const code = (e as Error & { code?: unknown }).code;
  return code === undefined ? e.name : `${e.name} (${String(code)})`;
}
