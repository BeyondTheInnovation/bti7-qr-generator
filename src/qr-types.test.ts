import { describe, expect, test } from "bun:test";
import * as fc from "fast-check";
import { encode, hasData } from "./qr-types";

const event = {
  title: "Launch",
  location: "",
  description: "",
  startDate: "2026-10-11",
  startTime: "09:30",
  endDate: "",
  endTime: "",
  allDay: false,
};

function eventLines(changes: Partial<typeof event>): string[] {
  return encode("event", { ...event, ...changes }).split("\r\n");
}

describe("encode", () => {
  test("adds https to a bare URL and keeps an explicit scheme", () => {
    expect(encode("url", { url: " example.com " })).toBe("https://example.com");
    expect(encode("url", { url: "http://example.com" })).toBe("http://example.com");
  });

  test("escapes WiFi special characters and omits the password on open networks", () => {
    expect(
      encode("wifi", {
        ssid: "Office;5G",
        password: 'a:b,c"d\\e',
        encryption: "WPA",
        hidden: true,
      }),
    ).toBe('WIFI:T:WPA;S:Office\\;5G;P:a\\:b\\,c\\"d\\\\e;H:true;;');
    expect(
      encode("wifi", { ssid: "Guest", password: "ignored", encryption: "nopass", hidden: false }),
    ).toBe("WIFI:T:nopass;S:Guest;;");
  });

  test("URL-encodes the email subject and body", () => {
    expect(encode("email", { to: "a@b.com", subject: "Hi there", body: "a&b" })).toBe(
      "mailto:a@b.com?subject=Hi%20there&body=a%26b",
    );
    expect(encode("email", { to: "a@b.com", subject: "", body: "" })).toBe("mailto:a@b.com");
  });

  test("builds SMS, phone and X profile payloads", () => {
    expect(encode("sms", { phone: "+218 91", message: " hello " })).toBe("SMSTO:+218 91:hello");
    expect(encode("sms", { phone: "+21891", message: "" })).toBe("SMSTO:+21891");
    expect(encode("phone", { phone: " +21891 " })).toBe("tel:+21891");
    expect(encode("x-profile", { username: "@jack" })).toBe("https://x.com/jack");
  });

  test("writes a timed event with the end that was given", () => {
    expect(eventLines({ endDate: "2026-10-12", endTime: "10:15" })).toEqual([
      "BEGIN:VEVENT",
      "SUMMARY:Launch",
      "DTSTART:20261011T093000",
      "DTEND:20261012T101500",
      "END:VEVENT",
    ]);
  });

  test("leaves the end out of a timed event without an end time", () => {
    expect(eventLines({})).toEqual([
      "BEGIN:VEVENT",
      "SUMMARY:Launch",
      "DTSTART:20261011T093000",
      "END:VEVENT",
    ]);
  });

  test("keeps a later end date when the end time is blank", () => {
    expect(eventLines({ endDate: "2026-10-14" })).toContain("DTEND:20261014T000000");
    expect(eventLines({ endDate: "2026-10-11" }).join()).not.toContain("DTEND");
  });

  test.each([
    ["2026-10-10", "2026-10-12", "20261013"],
    ["2026-10-31", "", "20261101"],
    ["2026-12-30", "2026-12-31", "20270101"],
    ["2026-02-28", "2026-02-28", "20260301"],
    ["2028-02-28", "2028-02-28", "20280229"],
  ])("ends an all-day event from %s to '%s' the day after its last day", (start, end, dtend) => {
    expect(eventLines({ startDate: start, endDate: end, allDay: true })).toEqual([
      "BEGIN:VEVENT",
      "SUMMARY:Launch",
      `DTSTART;VALUE=DATE:${start.replaceAll("-", "")}`,
      `DTEND;VALUE=DATE:${dtend}`,
      "END:VEVENT",
    ]);
  });

  test("does not throw on an all-day date it cannot read", () => {
    expect(() => eventLines({ startDate: "12026-10-11", allDay: true })).not.toThrow();
  });

  test("keeps event text on its own line and readable whatever it contains", () => {
    const character = fc.oneof(
      fc.constantFrom(..."\r\n\\;,:n"),
      fc.string({ unit: "grapheme", minLength: 1, maxLength: 1 }),
    );
    const text = fc.string({ unit: character, minLength: 1, maxLength: 20 });
    const unescape = (value: string) =>
      value.replace(/\\(.)/g, (_, escaped) => (escaped === "n" ? "\n" : escaped));
    const read = (line: string, field: string) => {
      expect(line).toStartWith(`${field}:`);
      const value = line.slice(field.length + 1);
      expect(value.replace(/\\./g, "")).not.toMatch(/[\\;,]/);
      return unescape(value);
    };
    const withLineFeeds = (value: string) => value.replace(/\r\n?/g, "\n");

    fc.assert(
      fc.property(text, text, text, (title, location, description) => {
        const lines = eventLines({ title, location, description });
        expect(lines).toHaveLength(6);
        expect(lines.join("")).not.toMatch(/[\r\n]/);
        expect(read(lines[1], "SUMMARY")).toBe(withLineFeeds(title));
        expect(read(lines[2], "LOCATION")).toBe(withLineFeeds(location));
        expect(read(lines[3], "DESCRIPTION")).toBe(withLineFeeds(description));
      }),
      { numRuns: 100 },
    );
  });

  test("writes MeCard names last-first with escaping", () => {
    expect(
      encode("mecard", {
        firstName: "Jo",
        lastName: "Doe",
        phone: "123",
        email: "",
        org: "A;B",
        url: "",
        address: "",
        note: "",
      }),
    ).toBe("MECARD:N:Doe,Jo;TEL:123;ORG:A\\;B;;");
  });
});

describe("hasData", () => {
  test("requires the field each type cannot encode without", () => {
    expect(hasData("url", { url: "   " })).toBe(false);
    expect(
      hasData("wifi", { ssid: "Net", password: "", encryption: "nopass", hidden: false }),
    ).toBe(true);
    expect(hasData("event", { title: "Launch", startDate: "" })).toBe(false);
  });
});
