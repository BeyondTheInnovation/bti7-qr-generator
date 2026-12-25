export interface PhoneEntry {
  type: string;
  value: string;
}

export interface EmailEntry {
  type: string;
  value: string;
}

export interface Address {
  type: string;
  street: string;
  street2: string;
  city: string;
  state: string;
  zip: string;
  country: string;
  poBox: string;
  geo?: string;
}

export interface VCardData {
  firstName: string;
  lastName: string;
  prefix: string;
  suffix: string;
  org: string;
  title: string;
  phones: PhoneEntry[];
  emails: EmailEntry[];
  addresses: Address[];
  url: string;
  note: string;
}

export const defaultVCard: VCardData = {
  firstName: "",
  lastName: "",
  prefix: "",
  suffix: "",
  org: "",
  title: "",
  phones: [{ type: "CELL", value: "" }],
  emails: [{ type: "WORK", value: "" }],
  addresses: [],
  url: "",
  note: "",
};

export function createEmptyAddress(): Address {
  return {
    type: "WORK",
    street: "",
    street2: "",
    city: "",
    state: "",
    zip: "",
    country: "",
    poBox: "",
    geo: "",
  };
}

export function escapeValue(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r\n|\r|\n/g, "\\n");
}

/** RFC 2426 fixes the ADR order: PO Box;Extended Address;Street;City;Region;Postal Code;Country */
export function buildVCard(data: VCardData): string {
  const lines: string[] = [];

  lines.push("BEGIN:VCARD");
  lines.push("VERSION:3.0");

  // N: Last;First;Middle;Prefix;Suffix
  const lastName = escapeValue(data.lastName);
  const firstName = escapeValue(data.firstName);
  const prefix = escapeValue(data.prefix);
  const suffix = escapeValue(data.suffix);
  lines.push(`N:${lastName};${firstName};;${prefix};${suffix}`);

  const fullName =
    [data.prefix, data.firstName, data.lastName, data.suffix].filter(Boolean).join(" ") || data.org;
  if (fullName) {
    lines.push(`FN:${escapeValue(fullName)}`);
  }

  if (data.org) {
    lines.push(`ORG:${escapeValue(data.org)}`);
  }

  if (data.title) {
    lines.push(`TITLE:${escapeValue(data.title)}`);
  }

  for (const phone of data.phones) {
    if (phone.value.trim()) {
      lines.push(`TEL;TYPE=${phone.type}:${phone.value.trim()}`);
    }
  }

  for (const email of data.emails) {
    if (email.value.trim()) {
      lines.push(`EMAIL;TYPE=${email.type}:${email.value.trim()}`);
    }
  }

  for (const addr of data.addresses) {
    const hasContent = [
      addr.poBox,
      addr.street2,
      addr.street,
      addr.city,
      addr.state,
      addr.zip,
      addr.country,
    ].some((v) => v.trim());

    if (hasContent) {
      const components = [
        escapeValue(addr.poBox.trim()),
        escapeValue(addr.street2.trim()),
        escapeValue(addr.street.trim()),
        escapeValue(addr.city.trim()),
        escapeValue(addr.state.trim()),
        escapeValue(addr.zip.trim()),
        escapeValue(addr.country.trim()),
      ];
      lines.push(`ADR;TYPE=${addr.type}:${components.join(";")}`);

      const labelParts = [
        addr.street.trim(),
        addr.street2.trim(),
        [addr.city.trim(), addr.state.trim(), addr.zip.trim()].filter(Boolean).join(", "),
        addr.country.trim(),
      ].filter(Boolean);
      if (labelParts.length > 0) {
        lines.push(`LABEL;TYPE=${addr.type}:${escapeValue(labelParts.join("\n"))}`);
      }

      if (addr.geo) {
        lines.push(
          `GEO:${addr.geo.trim().replace(/^([-+]?[\d.]+)\s*,\s*([-+]?[\d.]+)$/, "$1;$2")}`,
        );
      }
    }
  }

  if (data.url) {
    lines.push(`URL:${data.url.trim()}`);
  }

  if (data.note) {
    lines.push(`NOTE:${escapeValue(data.note)}`);
  }

  lines.push(`REV:${new Date().toISOString().replace(/[-:]/g, "").split(".")[0]}Z`);

  lines.push("END:VCARD");

  // vCard spec requires \r\n line endings
  return lines.map((line) => line.replace(/[\r\n]/g, "")).join("\r\n");
}

export function hasMinimumData(data: VCardData): boolean {
  return !!(data.firstName || data.lastName || data.org);
}
