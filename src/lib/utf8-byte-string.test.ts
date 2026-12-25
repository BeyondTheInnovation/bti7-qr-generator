import { describe, expect, test } from "bun:test";
import * as fc from "fast-check";
import { utf8ByteString } from "./utf8-byte-string";

function bytesInCode(data: string): Uint8Array {
  return Uint8Array.from(Array.from(data, (char) => char.charCodeAt(0) & 0xff));
}

const arabic = fc.string({ unit: fc.constantFrom(..."ابتثجحخدذرزسشصضطظعغفقكلمنهويءة٠١٢٣ ") });
const wellFormed = fc.string({ unit: "binary", maxLength: 60 });

describe("utf8ByteString", () => {
  test("a scanner reading the code as UTF-8 gets the text back", () => {
    fc.assert(
      fc.property(fc.oneof(arabic, wellFormed), (text) => {
        const scanned = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(
          bytesInCode(utf8ByteString(text)),
        );
        expect(scanned).toBe(text);
      }),
      { numRuns: 100 },
    );
  });

  test("ASCII text is unchanged, so its code is too", () => {
    fc.assert(
      fc.property(fc.string({ unit: "binary-ascii" }), (text) => {
        expect(utf8ByteString(text)).toBe(text);
      }),
      { numRuns: 100 },
    );
  });

  test.each([
    ["half of an emoji", "a\ud83d", "a\ufffd"],
    ["the other half", "\ude00b", "\ufffdb"],
  ])("%s becomes a replacement character", (_, text, expected) => {
    expect(bytesInCode(utf8ByteString(text))).toEqual(new TextEncoder().encode(expected));
  });
});
