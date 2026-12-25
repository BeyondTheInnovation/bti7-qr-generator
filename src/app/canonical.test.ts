import { describe, expect, test } from "bun:test";
import sitemap from "./sitemap";

const pages: Record<
  string,
  () => Promise<{ metadata?: { alternates?: { canonical?: unknown } } }>
> = {
  "/": () => import("./page"),
  "/docs/mcp": () => import("./docs/mcp/page"),
  "/policies/privacy": () => import("./policies/privacy/page"),
  "/policies/tos": () => import("./policies/tos/page"),
  "/vcard/bulk": () => import("./vcard/bulk/page"),
};

describe("static page canonicals", () => {
  const urls = new Set(sitemap().map((entry) => new URL(entry.url).href));

  for (const [path, load] of Object.entries(pages)) {
    test(`${path} points its canonical at its own sitemap address`, async () => {
      const { metadata } = await load();
      const canonical = String(metadata?.alternates?.canonical);
      expect(canonical).toBe(new URL(path, "https://qr.beyondtheinnovation.com").href);
      expect(urls.has(canonical)).toBe(true);
    });
  }
});
