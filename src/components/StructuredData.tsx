const ORGANIZATION = {
  "@type": "Organization",
  "@id": "https://beyondtheinnovation.com/#organization",
  name: "Beyond The Innovation",
  url: "https://beyondtheinnovation.com",
  logo: "https://avatars.githubusercontent.com/u/260061373?v=4",
  sameAs: ["https://github.com/BeyondTheInnovation"],
};

export function HomeSchema() {
  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      ORGANIZATION,
      {
        "@type": "WebSite",
        "@id": "https://qr.beyondtheinnovation.com/#website",
        name: "Free QR Code Generator",
        url: "https://qr.beyondtheinnovation.com/",
        description:
          "Generate custom QR codes for free. Create QR codes for URLs, vCards, WiFi passwords, emails, phone numbers, SMS, calendar events, and more.",
        publisher: { "@id": ORGANIZATION["@id"] },
      },
    ],
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  );
}

export function WebApplicationSchema() {
  const schema = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "Free QR Code Generator",
    url: "https://qr.beyondtheinnovation.com/",
    description:
      "Generate custom QR codes for URLs, vCards, WiFi passwords, emails, phone numbers, SMS, calendar events, MeCards, and X/Twitter profiles. Free, no sign-up required.",
    applicationCategory: "UtilityApplication",
    operatingSystem: "Any",
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
    },
    featureList: [
      "URL QR codes",
      "vCard contact QR codes",
      "WiFi password QR codes",
      "Email QR codes",
      "Phone number QR codes",
      "SMS QR codes",
      "Calendar event QR codes",
      "MeCard QR codes",
      "X/Twitter profile QR codes",
      "Custom colors and dot patterns",
      "Center logo support",
      "PNG and SVG download",
    ],
    creator: {
      "@type": "Organization",
      name: "Beyond The Innovation",
      url: "https://beyondtheinnovation.com",
    },
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  );
}
