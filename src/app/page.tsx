import type { Metadata } from "next";
import { getCanonicalURL } from "@/seo";
import QRGenerator from "@/components/QRGenerator";
import { HomeSchema, WebApplicationSchema } from "@/components/StructuredData";

export const metadata: Metadata = {
  title: "Free QR Code Generator — URLs, vCards, WiFi, Events & More",
  description:
    "Generate custom QR codes for free. Create QR codes for URLs, vCards, WiFi passwords, emails, phone numbers, SMS, calendar events, and more.",
  alternates: { canonical: getCanonicalURL(undefined) },
};

export default function HomePage() {
  return (
    <>
      <HomeSchema />
      <WebApplicationSchema />
      <QRGenerator />
    </>
  );
}
