import { readdir, readFile } from "node:fs/promises";
import { join, sep } from "node:path";
import { buildUrlList } from "./indexnow";

const ROOT = join(import.meta.dirname, "..");
const OUT = join(ROOT, "out");
const SKIP = new Set(["404.html", "_not-found.html"]);

const pages = (await readdir(OUT, { recursive: true }))
  .filter((file) => file.endsWith(".html") && !SKIP.has(file))
  .map((file) => `/${file.replaceAll(sep, "/").replace(/(^index)?\.html$/, "")}`)
  .sort();

const wrangler = Bun.JSONC.parse(await readFile(join(ROOT, "wrangler.jsonc"), "utf8")) as {
  assets: { run_worker_first: string[] };
};
const reachesWorker = (page: string) =>
  wrangler.assets.run_worker_first.some((route) =>
    route.endsWith("*") ? page.startsWith(route.slice(0, -1)) : page === route,
  );

const sitemap = await readFile(join(OUT, "sitemap.xml"), "utf8");
const paths = (urls: string[]) => new Set(urls.map((url) => new URL(url).pathname));
const inSitemap = paths([...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => url));
const inIndexNow = paths(buildUrlList());

const problems = pages.length === 0 ? ["out/ holds no pages"] : [];
for (const page of pages) {
  if (!reachesWorker(page)) {
    problems.push(`${page} is missing from run_worker_first in wrangler.jsonc`);
  }
  if (!inSitemap.has(page)) problems.push(`${page} is missing from src/app/sitemap.ts`);
  if (!inIndexNow.has(page)) problems.push(`${page} is missing from scripts/indexnow.ts`);
}

if (problems.length > 0) {
  console.error(problems.join("\n"));
  process.exit(1);
}
console.log(`page routes: ${pages.length}`);
