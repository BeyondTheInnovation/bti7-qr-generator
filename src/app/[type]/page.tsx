import type { Metadata } from "next";
import QRGenerator from "@/components/QRGenerator";
import { PAGE_SEO, getCanonicalURL } from "@/seo";
import { QR_TYPES } from "@/qr-types";

export const dynamicParams = false;

export function generateStaticParams() {
  return QR_TYPES.filter((t) => t.id !== "vcard").map((t) => ({ type: t.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ type: string }>;
}): Promise<Metadata> {
  const { type } = await params;
  const seo = PAGE_SEO[type];

  if (!seo) {
    return {
      title: "Free QR Code Generator",
    };
  }

  const ogImage = {
    url: `/og/${type}.png`,
    width: 1200,
    height: 630,
    alt: "QR Code Generator",
  };

  return {
    title: seo.title,
    description: seo.description,
    keywords: seo.keywords,
    alternates: {
      canonical: getCanonicalURL(type),
    },
    openGraph: {
      title: seo.title,
      description: seo.description,
      url: getCanonicalURL(type),
      images: [ogImage],
    },
    twitter: {
      title: seo.title,
      description: seo.description,
      images: [ogImage],
    },
  };
}

export default async function TypePage({ params }: { params: Promise<{ type: string }> }) {
  const { type } = await params;
  return <QRGenerator type={type} />;
}
