import type { Metadata } from "next";
import { getCanonicalURL } from "@/seo";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "Privacy policy for QR Code Generator. We do not store what you put in a QR code. We use analytics to count visits.",
  alternates: { canonical: getCanonicalURL("policies/privacy") },
};

const currentYear = new Date().getFullYear();

export default function PrivacyPolicy() {
  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)]">
      <div className="mx-auto max-w-3xl px-6 py-12">
        <Link
          href="/"
          className="mb-8 inline-flex items-center gap-2 text-sm text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to QR Generator
        </Link>

        <h1 className="text-3xl font-bold tracking-tight mb-2">Privacy Policy</h1>
        <p className="text-sm text-[var(--muted-foreground)] mb-10">
          Last updated: December 25, 2026
        </p>

        <div className="space-y-8 text-[15px] leading-relaxed">
          <section>
            <h2 className="text-xl font-semibold mb-3">Overview</h2>
            <p>
              Beyond The Innovation (&quot;we&quot;, &quot;us&quot;, &quot;our&quot;) operates the
              QR code generator at <strong>qr.beyondtheinnovation.com</strong>, including the web
              application, CLI tool, and MCP (Model Context Protocol) server. We are committed to
              protecting your privacy.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">Data We Collect</h2>
            <p className="mb-3">
              <strong>We do not store what you put in a QR code.</strong>
            </p>
            <ul className="list-disc pl-6 space-y-2">
              <li>
                <strong>QR code generation</strong> happens entirely in your browser (web app) or on
                your local machine (CLI). Apart from address and location lookups, the content of
                your QR codes is not sent to our servers.
              </li>
              <li>
                <strong>MCP server requests</strong> are processed in-memory and not logged or
                stored. Contact data sent via MCP tool calls is used solely to generate the
                requested QR code or vCard text and is immediately discarded after the response is
                returned.
              </li>
              <li>
                <strong>Website visits</strong> are measured with analytics services, including
                Google Analytics, which uses cookies to help us understand how the website is used.
              </li>
              <li>
                <strong>No accounts or sign-ups</strong> are required.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">Server Logs</h2>
            <p>
              Our hosting provider (Cloudflare) may collect standard HTTP access logs (IP address,
              request path, timestamp, user agent) as part of normal infrastructure operations.
              These logs are managed by Cloudflare under their own{" "}
              <a
                href="https://www.cloudflare.com/privacypolicy/"
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-4 hover:text-[var(--foreground)]"
              >
                privacy policy
              </a>
              . We do not access or process these logs for any purpose.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">MCP Server (Remote)</h2>
            <p>
              The remote MCP endpoint at{" "}
              <code className="rounded bg-[var(--muted)] px-1.5 py-0.5 text-sm">
                qr.beyondtheinnovation.com/mcp
              </code>{" "}
              processes tool calls over the Streamable HTTP transport. Specifically:
            </p>
            <ul className="list-disc pl-6 space-y-2 mt-3">
              <li>
                Contact data provided in tool calls is used only to generate the QR code or vCard
                text.
              </li>
              <li>No data is persisted, cached, or written to disk.</li>
              <li>
                Session state is held in-memory for the duration of the connection and discarded on
                disconnect.
              </li>
              <li>No authentication is required — no OAuth tokens or credentials are collected.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">Third-Party Services</h2>
            <p>
              We use third-party services for analytics, address suggestions and some page content.
              They may receive standard information such as your IP address and browser type, and
              any address you search for. Each service handles data under its own privacy policy,
              including{" "}
              <a
                href="https://policies.google.com/technologies/partner-sites"
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-4 hover:text-[var(--foreground)]"
              >
                Google
              </a>
              .
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">Data Retention</h2>
            <p>
              We do not keep the content of your QR codes. They are generated client-side or
              in-memory on the server and are never stored. Analytics data is kept by the providers
              under their own policies.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">Changes to This Policy</h2>
            <p>
              We may update this policy as our services evolve. Changes will be reflected on this
              page with an updated date.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">Contact</h2>
            <p>
              If you have questions about this privacy policy or our practices, contact us at{" "}
              <a
                href="mailto:so@beyondtheinnovation.com"
                className="underline underline-offset-4 hover:text-[var(--foreground)]"
              >
                so@beyondtheinnovation.com
              </a>
              .
            </p>
          </section>
        </div>

        <div className="mt-12 pt-8 border-t border-[var(--border)] flex items-center justify-between text-sm text-[var(--muted-foreground)]">
          <span>© {currentYear} Beyond The Innovation</span>
          <Link
            href="/policies/tos"
            className="underline underline-offset-4 hover:text-[var(--foreground)]"
          >
            Terms of Service
          </Link>
        </div>
      </div>
    </div>
  );
}
