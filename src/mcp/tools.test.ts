import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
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

  test.each([
    ["generate_vcard_qr", {}],
    ["generate_vcard_text", {}],
    ["generate_url_qr", { url: " " }],
    ["generate_text_qr", { text: " " }],
    ["generate_phone_qr", { phone: " " }],
    ["generate_sms_qr", { phone: " " }],
    ["generate_email_qr", { to: " " }],
    ["generate_wifi_qr", { ssid: " " }],
    ["generate_event_qr", { title: " ", startDate: "2026-10-11" }],
    ["generate_mecard_qr", {}],
    ["generate_xprofile_qr", { username: "@" }],
  ])("%s reports missing input as an error", async (tool, args) => {
    expect(await callTool(tool, args)).toMatchObject({
      isError: true,
      content: [{ type: "text" }],
    });
  });

  test.each([
    ["startDate", "tomorrow"],
    ["startDate", ""],
    ["startDate", "2026-2-3"],
    ["startDate", "2026-02-30"],
    ["startDate", "2026-10-11\n"],
    ["endDate", "2027-02-29"],
    ["endDate", "11/10/2026"],
    ["startTime", "9:30"],
    ["startTime", "24:00"],
    ["endTime", "10:60"],
    ["endTime", "10:15:00"],
  ])("generate_event_qr refuses the %s %j and names the field", async (field, value) => {
    const event = { title: "Launch", startDate: "2026-10-11", [field]: value };
    const { isError, content } = await callTool("generate_event_qr", event);
    expect(isError).toBe(true);
    expect(content).toEqual([{ type: "text", text: expect.stringContaining(field) }]);
  });

  test("generate_vcard_qr_file reports a path outside its folder as an error", async () => {
    const local = new Client({ name: "test", version: "1.0.0" });
    await local.connect(
      new StdioClientTransport({ command: "bun", args: [`${import.meta.dir}/stdio.ts`] }),
    );
    try {
      const result = await local.callTool({
        name: "generate_vcard_qr_file",
        arguments: { firstName: "Jane", outputPath: "/outside.png" },
      });
      expect(result.isError).toBe(true);
    } finally {
      await local.close();
    }
  });
});
