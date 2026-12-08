# QR Code Generator (BTI)

Multi-format QR code generator with web app, blog, CLI, and MCP server. Next.js 16 App Router.

## Stack

| Layer      | Tech                                                                   |
| ---------- | ---------------------------------------------------------------------- |
| Framework  | Next.js 16, React 19, App Router                                       |
| Styling    | Tailwind v4, CSS variables (oklch)                                     |
| Components | shadcn/ui (Radix)                                                      |
| QR         | qr-code-styling (web), qrcode (CLI/MCP)                                |
| Blog       | MDX (next-mdx-remote/rsc), gray-matter, rehype-pretty-code, remark-gfm |
| CLI        | Bun executable (`bun run src/cli/index.ts`)                            |
| MCP        | @modelcontextprotocol/sdk (Worker + stdio)                             |

## Structure

```
src/
  app/                 Routes: home and [type] generators, vcard (and bulk), blog, docs/mcp, policies
  components/          Page components; ui/ holds the shadcn primitives
  content/blog/        MDX posts
  lib/                 QR generation, blog loading and ToC, coordinate parsing, cn()
  qr-types.ts          QR types and encoders; vcard.ts and skins.ts are shared with the CLI and MCP
  seo.ts               Per-route SEO metadata
  mcp/                 Tool definitions (tools.ts), HTTP and stdio transports
  cli/index.ts         CLI entry point
worker/index.ts        Cloudflare Worker: remote MCP endpoint, resolve-url, MCP server card
scripts/indexnow.ts    Post-deploy search engine notification
```

## Commands

```bash
bun dev          # Next.js dev server (Turbopack) :3000
bun run build    # Next.js static export to out/
bun start        # Serve out/ and the Worker locally (wrangler dev), after a build
bun run cli      # CLI tool
bun run mcp      # MCP server over stdio; the remote one is served at /mcp
bun run lint     # oxlint
bun run format   # oxfmt, rewrites in place
bun run check    # oxlint and the oxfmt check, as CI runs them
bun run check-types # next typegen, then tsc
bun test         # Unit tests (bun:test), *.test.ts beside the module
bun run indexnow # Submit URLs to search engines after deploy
```

## Conventions

- **Class names** go through `cn()` from `@/lib/utils`
- **Client components**: the QR generator, bulk vCard, and interactive blog components
- **Styling**: Tailwind v4 + CSS vars in `src/index.css`. Never hardcode colors — use theme vars
- **CLI/MCP**: `src/cli` and `src/mcp/stdio.ts` run under Bun, import with `.ts` extensions and are excluded from tsconfig. `src/mcp/tools.ts` is shared by the stdio server and the Worker
- **Tests**: `*.test.ts` files import from `bun:test` and are excluded from tsconfig, so the Next build never type-checks them

## Share images

Fixed share images are committed static assets, changed by replacing the file: `opengraph-image.png` beside the page for home, blog and vcard, and `public/og/<type>.png` for the other QR types (set in `src/app/[type]/page.tsx`). Only per-post cards (`src/app/blog/[slug]/opengraph-image.tsx`) are generated.

## Deployment

Production is a static export served by a Cloudflare Worker, deployed from `main`. `development` is the default branch and deploys nothing; a release is a pull request from `development` into `main`. `DEPLOYMENT.md` has the Worker, URL rules and deploy steps.

<!-- >>> bti-os-project (managed by BTI OS — refresh with `bti sync`; edit app/public/onboarding/TEAM.md in the bti-os repo, not here) >>> -->
<!-- bti-os-project: BTI7 · c40f00912894 · rendered 2026-11-01 -->

# BTI7 — QR Generator

This checkout is a Beyond The Innovation project and its code is `BTI7`. Tasks are `BTI7-<n>`; branches are `type/bti7-<n>-short-slug` and commits `BTI7-<n>: imperative description`, with no AI or tool attribution.

- **Status**: live · **Deliverable**: Internal Tool · **Stage**: Internal
- **Deploys**: Cloudflare; production from `main`

Ops notes, domains and ids live on the BTI OS record, not here: `bti call projects.fetch id=BTI7 include_metadata=true`. How we work: https://os.beyondtheinnovation.com/onboarding/TEAM.md

<!-- <<< bti-os-project <<< -->
