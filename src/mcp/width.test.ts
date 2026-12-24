import { expect, test } from "bun:test";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

test("every tool that draws an image takes only whole widths from 100 to 2000", async () => {
  const client = new Client({ name: "test", version: "1.0.0" });
  await client.connect(
    new StdioClientTransport({ command: "bun", args: [`${import.meta.dir}/stdio.ts`] }),
  );
  const answer = async (name: string, args: Record<string, unknown>) =>
    JSON.stringify(await client.callTool({ name, arguments: args }));
  const refusal = "Width must be a whole number from 100 to 2000";

  try {
    const { tools } = await client.listTools();
    const drawing = tools.filter((tool) => tool.inputSchema.properties?.width);
    expect(drawing).toHaveLength(11);
    for (const { name } of drawing) {
      for (const width of [-1, 99, 100.5, 2001, 8000]) {
        expect(await answer(name, { width })).toContain(refusal);
      }
      for (const width of [100, 2000]) {
        expect(await answer(name, { width })).not.toContain(refusal);
      }
    }
  } finally {
    await client.close();
  }
});
