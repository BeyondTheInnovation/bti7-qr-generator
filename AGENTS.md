# QR Code Generator (BTI)

A QR code generator with a web app, a blog, a CLI and an MCP server.

## Stack

Bun, Next.js static export served by a Cloudflare Worker, Tailwind 4 with theme variables in `src/index.css`, shadcn/ui. `qr-code-styling` on the web, `qrcode` in the CLI and MCP.

## Commands

- `bun start` serves `out/` and the Worker locally, after `bun run build`.
- Before pushing: `bun run check`, `bun run check-types`, `bun test`, `bun run build`.

## Conventions

- `src/mcp/tools.ts` is shared by the stdio server (`bun run mcp`) and the Worker.
- `src/cli` and `src/mcp/stdio.ts` run under Bun: import with `.ts` extensions.
- `check-types` and `next build` type check every file, tests and scripts included.
- Fixed share images are committed files, changed by replacing them: `opengraph-image.png` beside the page for home, blog and vcard, `public/og/<type>.png` for the other QR types. Only blog post cards are generated.

## Gotchas

- A new page route also goes in `run_worker_first` in `wrangler.jsonc`, or it cannot serve markdown.

## Deployment

`main` deploys to production; `development` deploys nothing. `DEPLOYMENT.md` has the Worker, URL rules and deploy steps.

<!-- >>> native-project (managed by Native — refresh with `native sync`; edit the project's record in Native, not here) >>> -->
<!-- native-project: BTI7 · 49932746c9b9 · rendered 2026-12-22 -->

This checkout is a Beyond The Innovation project and its code is `BTI7`. Tasks are `BTI7-<n>`; branches are `type/bti7-<n>-short-slug` and commits `BTI7-<n>: imperative description`, with no AI or tool attribution.

The project's name, client, status, deployment and ops notes live on the Native record, not here, since they change: `native call projects.fetch id=BTI7 include_metadata=true`.

How we work: `~/.native/TEAM.md`, installed by `/native:resync`.

<!-- <<< native-project <<< -->
