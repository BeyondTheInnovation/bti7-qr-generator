import { describe, expect, test } from "bun:test";
import { handleMcpRequest } from "./http";

const cors = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, POST, DELETE, OPTIONS",
  "access-control-allow-headers":
    "Content-Type, Accept, Mcp-Session-Id, Last-Event-ID, Mcp-Protocol-Version",
  "access-control-expose-headers": "Mcp-Session-Id",
};

function expectCors(res: Response) {
  for (const [key, value] of Object.entries(cors)) expect(res.headers.get(key)).toBe(value);
}

let nextId = 1;

async function post(message: unknown) {
  const res = await handleMcpRequest(
    new Request("https://qr.test/mcp", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json, text/event-stream",
        "Mcp-Protocol-Version": "2025-11-25",
      },
      body: JSON.stringify(message),
    }),
  );
  expectCors(res);
  return res;
}

function textCall(id: number, text = "hello") {
  const params = { name: "generate_text_qr", arguments: { text } };
  return { jsonrpc: "2.0", id, method: "tools/call", params };
}

async function rpc(method: string, params?: unknown) {
  const id = nextId++;
  const res = await post({ jsonrpc: "2.0", id, method, params });
  expect(res.headers.get("mcp-session-id")).toBeNull();
  expect(res.status).toBe(200);
  const body = await res.json();
  expect(body.id).toBe(id);
  return body.result;
}

describe("handleMcpRequest", () => {
  test("answers the preflight with 204 and the CORS headers", async () => {
    const res = await handleMcpRequest(new Request("https://qr.test/mcp", { method: "OPTIONS" }));
    expect(res.status).toBe(204);
    expectCors(res);
  });

  test("serves initialize, tools/list and tools/call without a session", async () => {
    const init = await rpc("initialize", {
      protocolVersion: "2025-11-25",
      capabilities: {},
      clientInfo: { name: "test", version: "1.0.0" },
    });
    expect(init.serverInfo).toEqual({ name: "qr-generator", version: "1.0.0" });

    const { tools } = await rpc("tools/list");
    expect(tools).toHaveLength(11);
    expect(tools.map((t: { name: string }) => t.name)).toContain("generate_url_qr");

    const call = await rpc("tools/call", {
      name: "generate_url_qr",
      arguments: { url: "https://beyondtheinnovation.com" },
    });
    expect(call.isError).toBeUndefined();
    expect(call.content[0]).toEqual({
      type: "text",
      text: "QR code generated for https://beyondtheinnovation.com",
    });
    expect(call.content[1].type).toBe("image");
    expect(call.content[1].mimeType).toBe("image/png");
    expect(Buffer.from(call.content[1].data, "base64").subarray(1, 4).toString()).toBe("PNG");
  });

  test("refuses GET and other methods with 405 and the CORS headers", async () => {
    for (const method of ["GET", "PUT"]) {
      const res = await handleMcpRequest(
        new Request("https://qr.test/mcp", {
          method,
          headers: { Accept: "text/event-stream" },
        }),
      );
      expect(res.status).toBe(405);
      expectCors(res);
    }
  });

  test("every image tool refuses content longer than any QR code holds", async () => {
    const long = "1a".repeat(3545);
    const inputs: Record<string, Record<string, string>> = {
      generate_vcard_qr: { firstName: "Sara", note: long },
      generate_url_qr: { url: long },
      generate_text_qr: { text: long },
      generate_wifi_qr: { ssid: long },
      generate_email_qr: { to: "sara@example.com", body: "€".repeat(1000) },
      generate_phone_qr: { phone: long },
      generate_sms_qr: { phone: "+15550100", message: long },
      generate_event_qr: { title: long, startDate: "2026-01-01" },
      generate_mecard_qr: { firstName: long },
      generate_xprofile_qr: { username: long },
    };
    const { tools } = await rpc("tools/list");
    const drawing = tools.filter(
      (t: { inputSchema: { properties: object } }) => "width" in t.inputSchema.properties,
    );
    expect(drawing.map((t: { name: string }) => t.name).sort()).toEqual(Object.keys(inputs).sort());

    for (const [name, args] of Object.entries(inputs)) {
      const call = await rpc("tools/call", { name, arguments: args });
      expect(call.isError).toBe(true);
      expect(call.content[0].text).toContain("a QR code holds at most 7089");
    }
  });

  test("still draws the most digits a code holds", async () => {
    const call = await rpc("tools/call", textCall(0, "1".repeat(5596)).params);
    expect(call.isError).toBeUndefined();
    expect(call.content[1].type).toBe("image");
  });

  test("refuses a body over 64 KiB with 413", async () => {
    expect((await post(textCall(1, "x".repeat(64 * 1024)))).status).toBe(413);
  });

  test("answers the first request in a batch and refuses the rest", async () => {
    const res = await post([textCall(1), textCall(2), textCall(3)]);
    expect(res.status).toBe(200);
    const [first, ...rest] = await res.json();
    expect(first.id).toBe(1);
    expect(first.result.content[1].type).toBe("image");
    const error = { code: -32600, message: "Send one request at a time" };
    expect(rest).toEqual([
      { jsonrpc: "2.0", id: 2, error },
      { jsonrpc: "2.0", id: 3, error },
    ]);
  });

  test("refuses a batch that repeats one id", async () => {
    const res = await post([textCall(1), textCall(1), textCall(1)]);
    expect((await res.json()).error.code).toBe(-32600);
  });

  test("accepts notifications, alone or beside one request", async () => {
    const initialized = { jsonrpc: "2.0", method: "notifications/initialized" };
    expect((await post(initialized)).status).toBe(202);
    const res = await post([initialized, textCall(1)]);
    expect((await res.json()).result.content[1].type).toBe("image");
  });
});
