import { describe, expect, test } from "bun:test";
import * as fc from "fast-check";
import {
  buildVCard,
  createEmptyAddress,
  defaultVCard,
  hasMinimumData,
  type VCardData,
} from "./vcard";

function card(overrides: Partial<VCardData>): VCardData {
  return { ...defaultVCard, phones: [], emails: [], ...overrides };
}

function lines(vcard: string): string[] {
  return vcard.split("\r\n");
}

describe("buildVCard", () => {
  test("wraps a 3.0 card in CRLF lines with N and FN", () => {
    const out = lines(buildVCard(card({ firstName: "Jane", lastName: "Doe", prefix: "Dr." })));
    expect(out[0]).toBe("BEGIN:VCARD");
    expect(out[1]).toBe("VERSION:3.0");
    expect(out).toContain("N:Doe;Jane;;Dr.;");
    expect(out).toContain("FN:Dr. Jane Doe");
    expect(out.at(-1)).toBe("END:VCARD");
    expect(out.at(-2)).toMatch(/^REV:\d{8}T\d{6}Z$/);
  });

  test("names a company-only card after the company", () => {
    expect(lines(buildVCard(card({ org: "Acme, Inc" })))).toContain("FN:Acme\\, Inc");
  });

  test("escapes semicolons, commas, backslashes and newlines", () => {
    const out = lines(buildVCard(card({ org: "Acme, Inc; R\\D", note: "one\ntwo" })));
    expect(out).toContain("ORG:Acme\\, Inc\\; R\\\\D");
    expect(out).toContain("NOTE:one\\ntwo");
  });

  test("keeps each address component in its RFC 2426 slot", () => {
    const out = lines(
      buildVCard(
        card({
          firstName: "Jane",
          addresses: [
            {
              type: "WORK",
              poBox: "PO 1",
              street2: "Suite 4",
              street: "123 Main St",
              city: "Springfield",
              state: "IL",
              zip: "62701",
              country: "US",
            },
          ],
        }),
      ),
    );
    expect(out).toContain("ADR;TYPE=WORK:PO 1;Suite 4;123 Main St;Springfield;IL;62701;US");
  });

  test.each([
    ["39.78,-89.65", "39.78;-89.65"],
    ["39.78, -89.65", "39.78;-89.65"],
    ["39.78;-89.65", "39.78;-89.65"],
  ])("writes the map pin %s as latitude;longitude", (geo, expected) => {
    const address = { ...createEmptyAddress(), city: "Springfield", geo };
    const out = lines(buildVCard(card({ firstName: "Jane", addresses: [address] })));
    expect(out).toContain(`GEO:${expected}`);
  });

  test("keeps every value on its own line whatever it contains", () => {
    const character = fc.oneof(
      fc.constantFrom(..."\r\n\\;,:n"),
      fc.string({ unit: "grapheme", minLength: 1, maxLength: 1 }),
    );
    const text = fc
      .string({ unit: character, minLength: 1, maxLength: 12 })
      .filter((value) => value.trim() !== "");
    const entry = fc.record({ type: text, value: text });
    const contact = fc.record({
      firstName: text,
      lastName: text,
      prefix: text,
      suffix: text,
      org: text,
      title: text,
      phones: fc.tuple(entry),
      emails: fc.tuple(entry),
      addresses: fc.tuple(
        fc.record({
          type: text,
          street: text,
          street2: text,
          city: text,
          state: text,
          zip: text,
          country: text,
          poBox: text,
          geo: text,
        }),
      ),
      url: text,
      note: text,
    });

    fc.assert(
      fc.property(contact, (data) => {
        const out = lines(buildVCard(data));
        expect(out.map((line) => line.split(/[;:]/)[0])).toEqual([
          "BEGIN",
          "VERSION",
          "N",
          "FN",
          "ORG",
          "TITLE",
          "TEL",
          "EMAIL",
          "ADR",
          "LABEL",
          "GEO",
          "URL",
          "NOTE",
          "REV",
          "END",
        ]);
        expect(out.join("")).not.toMatch(/[\r\n]/);
        const note = out[12].slice("NOTE:".length);
        expect(note.replace(/\\(.)/g, (_, escaped) => (escaped === "n" ? "\n" : escaped))).toBe(
          data.note.replace(/\r\n?/g, "\n"),
        );
      }),
      { numRuns: 100 },
    );
  });

  test("separates address label lines with a single escaped newline", () => {
    const out = lines(
      buildVCard(
        card({
          firstName: "Jane",
          addresses: [
            {
              type: "WORK",
              poBox: "",
              street2: "Suite 4",
              street: "123 Main St",
              city: "Springfield",
              state: "IL",
              zip: "62701",
              country: "US",
              geo: "",
            },
          ],
        }),
      ),
    );
    expect(out).toContain(
      "LABEL;TYPE=WORK:123 Main St\\nSuite 4\\nSpringfield\\, IL\\, 62701\\nUS",
    );
  });

  test("skips blank phones, emails and empty addresses", () => {
    const out = buildVCard(
      card({
        firstName: "Jane",
        phones: [
          { type: "CELL", value: " +21891 " },
          { type: "WORK", value: "  " },
        ],
        emails: [{ type: "WORK", value: "" }],
        addresses: [
          {
            type: "HOME",
            poBox: "",
            street2: "",
            street: " ",
            city: "",
            state: "",
            zip: "",
            country: "",
          },
        ],
      }),
    );
    expect(lines(out)).toContain("TEL;TYPE=CELL:+21891");
    expect(out).not.toContain("TEL;TYPE=WORK");
    expect(out).not.toContain("EMAIL");
    expect(out).not.toContain("ADR");
  });
});

describe("hasMinimumData", () => {
  test("needs a first name, last name or organization", () => {
    expect(hasMinimumData(card({}))).toBe(false);
    expect(hasMinimumData(card({ org: "Acme" }))).toBe(true);
  });
});
