import { describe, expect, test } from "bun:test";
import QRCodeStyling, { type Options } from "qr-code-styling";
import { isTooLong } from "./too-long";

class FakeDOM {
  window = {};
}

function renderError(data: string): unknown {
  try {
    new QRCodeStyling({ jsdom: FakeDOM as unknown as Options["jsdom"], type: "svg", data });
  } catch (error) {
    return error;
  }
}

describe("isTooLong", () => {
  test("recognises what the QR library throws for content past its limit", () => {
    const error = renderError("x".repeat(3600));
    expect(error).toBeDefined();
    expect(isTooLong(error)).toBe(true);
  });

  test("leaves every other failure alone", () => {
    expect(isTooLong(new Error("Canvas is out of memory"))).toBe(false);
    expect(isTooLong(undefined)).toBe(false);
  });
});
