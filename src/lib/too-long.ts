export function isTooLong(renderError: unknown): boolean {
  return String(renderError).includes("code length overflow");
}
