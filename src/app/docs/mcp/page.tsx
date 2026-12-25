import type { Metadata } from "next";
import { getCanonicalURL } from "@/seo";
import McpDocs from "@/components/McpDocs";

export const metadata: Metadata = {
  title: "MCP Server Documentation",
  description:
    "Generate QR codes for URLs, contacts, WiFi, events, and more via the Model Context Protocol.",
  alternates: { canonical: getCanonicalURL("docs/mcp") },
};

export default function McpDocsPage() {
  return <McpDocs />;
}
