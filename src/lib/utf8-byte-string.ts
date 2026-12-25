// qr-code-styling keeps only the low byte of each character, so each character here is one UTF-8 byte.
export function utf8ByteString(text: string): string {
  return Array.from(new TextEncoder().encode(text), (byte) => String.fromCharCode(byte)).join("");
}
