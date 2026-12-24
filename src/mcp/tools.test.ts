import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { CallToolResultSchema } from "@modelcontextprotocol/sdk/types.js";
import { describe, expect, test } from "bun:test";
import * as fc from "fast-check";
import { encode, type QRType } from "../qr-types";
import { readQR } from "../test-support/read-qr";
import { createMcpServer } from "./tools";

const client = new Client({ name: "test", version: "1.0.0" });
const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
await createMcpServer().connect(serverTransport);
await client.connect(clientTransport);

async function callTool(name: string, args: Record<string, unknown>) {
  return CallToolResultSchema.parse(await client.callTool({ name, arguments: args }));
}

async function scanTool(name: string, args: Record<string, unknown>) {
  const { content } = await callTool(name, args);
  const image = content.find((part) => part.type === "image");
  return image && readQR(Buffer.from(image.data, "base64"));
}

const character = fc.oneof(
  fc.constantFrom(...';,:"\\@&\n '),
  fc.string({ unit: "grapheme", minLength: 1, maxLength: 1 }),
);
const anyText = fc.string({ unit: character, maxLength: 8 });
const filled = fc
  .string({ unit: character, minLength: 1, maxLength: 8 })
  .filter((text) => text.trim() !== "");
const date = fc.constantFrom("2026-10-11", "2026-12-31", "2028-02-29");
const time = fc.constantFrom("", "00:00", "09:30", "23:59");

const inputs: [string, QRType, fc.Arbitrary<Record<string, unknown>>][] = [
  ["generate_url_qr", "url", fc.record({ url: filled })],
  ["generate_text_qr", "text", fc.record({ text: filled })],
  ["generate_phone_qr", "phone", fc.record({ phone: filled })],
  ["generate_sms_qr", "sms", fc.record({ phone: filled, message: anyText })],
  ["generate_email_qr", "email", fc.record({ to: filled, subject: anyText, body: anyText })],
  [
    "generate_wifi_qr",
    "wifi",
    fc.record({
      ssid: filled,
      password: anyText,
      encryption: fc.constantFrom("WPA", "WEP", "nopass"),
      hidden: fc.boolean(),
    }),
  ],
  [
    "generate_event_qr",
    "event",
    fc.record({
      title: filled,
      location: anyText,
      description: anyText,
      startDate: date,
      startTime: time,
      endDate: fc.oneof(fc.constant(""), date),
      endTime: time,
      allDay: fc.boolean(),
    }),
  ],
  [
    "generate_mecard_qr",
    "mecard",
    fc.record({
      firstName: filled,
      lastName: anyText,
      phone: anyText,
      email: anyText,
      org: anyText,
      url: anyText,
      address: anyText,
      note: anyText,
    }),
  ],
  [
    "generate_xprofile_qr",
    "x-profile",
    fc.record({ username: filled.filter((username) => username.trim() !== "@") }),
  ],
];

describe("registerTools", () => {
  test.each(inputs)("%s scans back to the web app's %s code", async (tool, type, input) => {
    await fc.assert(
      fc.asyncProperty(input, async (args) => {
        expect(await scanTool(tool, args)).toBe(encode(type, args));
      }),
      { numRuns: 15 },
    );
  });
});
