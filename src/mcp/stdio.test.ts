import { afterEach, beforeEach, expect, test } from "bun:test";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  realpathSync,
  rmSync,
  symlinkSync,
} from "fs";
import { tmpdir } from "os";
import { join } from "path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

let root: string;
let folder: string;
let client: Client;

beforeEach(async () => {
  root = realpathSync(mkdtempSync(join(tmpdir(), "qr-file-")));
  folder = join(root, "cards");
  mkdirSync(folder);
  client = new Client({ name: "test", version: "1.0.0" });
  await client.connect(
    new StdioClientTransport({
      command: "bun",
      args: [`${import.meta.dir}/stdio.ts`],
      cwd: folder,
    }),
  );
});

afterEach(async () => {
  await client.close();
  rmSync(root, { recursive: true });
});

async function save(outputPath: string): Promise<string> {
  const result = await client.callTool({
    name: "generate_vcard_qr_file",
    arguments: { firstName: "Sam", outputPath },
  });
  return JSON.stringify(result.content);
}

test("saves files inside the folder it runs in", async () => {
  const absolute = join(folder, "absolute.png");
  for (const path of ["a.png", "new/deep/a.png", "x/../b.png", "..name.png", absolute]) {
    expect(await save(path)).toContain("saved to");
    expect(existsSync(join(folder, path === absolute ? "absolute.png" : path))).toBe(true);
  }
});

test("writes nothing outside the folder it runs in", async () => {
  for (const path of ["../a.png", "../cards-old/a.png", join(root, "a.png"), "x/../../a.png"]) {
    expect(await save(path)).toContain("must be within the current working directory");
  }
  expect(readdirSync(root)).toEqual(["cards"]);
});

test("writes nothing outside the folder through a link", async () => {
  const outside = join(root, "outside");
  mkdirSync(outside);
  symlinkSync(outside, join(folder, "linked"));
  symlinkSync("../outside/missing.png", join(folder, "dangling.png"));
  for (const path of ["linked/a.png", "linked/new/a.png", "dangling.png"]) {
    expect(await save(path)).toContain("must be within the current working directory");
  }
  await save("linked/../a.png");
  expect(readdirSync(outside)).toEqual([]);
  expect(readdirSync(root).sort()).toEqual(["cards", "outside"]);
});

test("refuses a link that points to itself", async () => {
  symlinkSync("loop.png", join(folder, "loop.png"));
  expect(await save("loop.png")).toContain("too many links");
});
