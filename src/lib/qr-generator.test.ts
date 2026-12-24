import { describe, expect, test } from "bun:test";
import * as fc from "fast-check";
import { SKIN_NAMES, resolveColors } from "../skins";
import { readQR } from "../test-support/read-qr";
import { generateQRFromStringBase64 } from "./qr-generator";

const arabic = fc.string({
  unit: fc.constantFrom(..."ابتثجحخدذرزسشصضطظعغفقكلمنهويءآأؤإئىة٠١٢٣٤٥٦٧٨٩ "),
  minLength: 1,
  maxLength: 60,
  size: "max",
});
const anyText = fc.string({ unit: "grapheme", minLength: 1, maxLength: 60, size: "max" });

describe("generateQRFromStringBase64", () => {
  test.each(SKIN_NAMES)("scans back to the same text in the %s skin", async (skin) => {
    await fc.assert(
      fc.property(fc.oneof(arabic, anyText), async (text) => {
        const image = await generateQRFromStringBase64(text, {
          width: 400,
          ...resolveColors({ skin }),
        });
        expect(await readQR(Buffer.from(image, "base64"))).toBe(text);
      }),
      { numRuns: 10 },
    );
  });
});
