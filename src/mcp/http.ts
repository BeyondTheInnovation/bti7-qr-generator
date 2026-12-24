import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { ErrorCode, isJSONRPCRequest } from "@modelcontextprotocol/sdk/types.js";
import { createMcpServer } from "./tools";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
  "Access-Control-Allow-Headers":
    "Content-Type, Accept, Mcp-Session-Id, Last-Event-ID, Mcp-Protocol-Version",
  "Access-Control-Expose-Headers": "Mcp-Session-Id",
};

// A stateless server never pushes messages, and the SDK would hold a GET open as an idle SSE stream.
function getNotAllowed(): Response {
  return Response.json(
    { jsonrpc: "2.0", error: { code: -32000, message: "Method not allowed." }, id: null },
    { status: 405, headers: { Allow: "POST, DELETE" } },
  );
}

// Batches ended with protocol version 2025-06-18. Older clients may still send one, so its first
// request is answered and each later one gets an error.
function answerFirstRequestOnly(transport: WebStandardStreamableHTTPServerTransport): void {
  const { onmessage } = transport;
  let answered = false;
  transport.onmessage = (message, extra) => {
    if (answered && isJSONRPCRequest(message)) {
      const error = { code: ErrorCode.InvalidRequest, message: "Send one request at a time" };
      transport
        .send({ jsonrpc: "2.0", id: message.id, error })
        .catch((reason) => transport.onerror?.(reason));
      return;
    }
    answered ||= isJSONRPCRequest(message);
    onmessage?.(message, extra);
  };
}

async function respond(req: Request): Promise<Response> {
  if (req.method === "GET") return getNotAllowed();
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
    maxRequestBodySize: 64 * 1024,
  });
  await createMcpServer().connect(transport);
  answerFirstRequestOnly(transport);
  return transport.handleRequest(req);
}

/**
 * Serves the remote MCP endpoint statelessly: every request gets its own server and transport,
 * so no session survives between requests and any instance can answer.
 */
export async function handleMcpRequest(req: Request): Promise<Response> {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders });
  const response = await respond(req);
  for (const [key, value] of Object.entries(corsHeaders)) {
    response.headers.set(key, value);
  }
  return response;
}
