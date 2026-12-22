---
paths:
  - "src/content/blog/**"
  - "src/app/blog/**"
  - "src/lib/blog.ts"
  - "src/lib/toc.ts"
  - "src/components/Blog*.tsx"
---

# This Blog

The `blog` skill covers research, writing and publishing. A post is `src/content/blog/{slug}.mdx`; these are the facts specific to it.

## Frontmatter

```yaml
title: "WiFi QR Code: Share Your Network"
description: "Generate WiFi QR codes that let guests join your network instantly."
date: "2026-03-14"
updatedDate: "2026-04-02" # only on a material revision
author: "So"
tags: ["QR Codes", "Guide"]
readTime: 7 # words / 200, rounded
```

- **Title**: at most 40 characters. The layout appends ` | QR Code Generator`, 20 more, and the rendered title must fit in 60.
- **Slug**: the filename. A `slug` field is ignored. On a rename, add a 308 to `public/_redirects`.
- **Tags**: two to four, Title Case, reusing those in existing posts. They drive the sidebar filter and Related Articles.
- **Author**: `"So"`. The post page hardcodes the author URL to So's GitHub, so another author needs that changed too.

## Body

- No `#` heading: the title renders as the `h1`.
- Open each `##` section's answer with `**Quick answer:**` on the line after the heading, and end with `## Frequently asked questions` using `### Q: …` headings. `src/app/blog/[slug]/page.tsx` builds the FAQPage JSON-LD from those two formats by regex, so keep them exact.
- 1,500 to 2,500 words.
- Link at least one tool page (`/wifi`, `/vcard`, `/vcard/bulk`, `/docs/mcp` and the other QR types).
- Readers are small business owners, marketers and developers. Write practically, in the first person where it is honest.

## Check

`bun run build` (not `bun build`, which is Bun's bundler). After the release deploys, `bun run indexnow`.
