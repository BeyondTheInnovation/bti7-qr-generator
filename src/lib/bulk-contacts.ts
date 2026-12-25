import {
  type Address,
  type EmailEntry,
  type PhoneEntry,
  type VCardData,
  hasMinimumData,
} from "../vcard";

const MAX_CONTACTS = 500;

function parseCSVRows(csv: string): { rows: string[][]; unclosedRow: number | null } {
  const text = csv.trim().replace(/\r\n?/g, "\n");
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;

  const endCell = () => {
    row.push(cell);
    cell = "";
  };
  const endRow = () => {
    endCell();
    rows.push(row);
    row = [];
  };

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch !== '"') {
        cell += ch;
      } else if (text[i + 1] === '"') {
        cell += '"';
        i++;
      } else {
        inQuotes = false;
      }
    } else if (ch === '"' && !cell.trim()) {
      inQuotes = true;
    } else if (ch === ",") {
      endCell();
    } else if (ch === "\n") {
      endRow();
    } else {
      cell += ch;
    }
  }
  if (inQuotes) return { rows, unclosedRow: rows.length + 1 };
  endRow();
  return { rows, unclosedRow: null };
}

function parsePhoneField(raw: string): PhoneEntry[] {
  if (!raw.trim()) return [{ type: "CELL", value: "" }];
  return raw
    .split("|")
    .map((part) => {
      const trimmed = part.trim();
      const colonIdx = trimmed.indexOf(":");
      // Check if before the colon is a known phone type
      if (colonIdx > 0) {
        const maybeType = trimmed.slice(0, colonIdx).toUpperCase();
        if (["CELL", "WORK", "HOME", "FAX"].includes(maybeType)) {
          return { type: maybeType, value: trimmed.slice(colonIdx + 1).trim() };
        }
      }
      return { type: "CELL", value: trimmed };
    })
    .filter((p) => p.value);
}

function parseEmailField(raw: string): EmailEntry[] {
  if (!raw.trim()) return [{ type: "WORK", value: "" }];
  return raw
    .split("|")
    .map((part) => {
      const trimmed = part.trim();
      const colonIdx = trimmed.indexOf(":");
      if (colonIdx > 0) {
        const maybeType = trimmed.slice(0, colonIdx).toUpperCase();
        if (["WORK", "HOME"].includes(maybeType)) {
          return { type: maybeType, value: trimmed.slice(colonIdx + 1).trim() };
        }
      }
      return { type: "WORK", value: trimmed };
    })
    .filter((e) => e.value);
}

export function parseCSVContacts(csv: string): { contacts: VCardData[]; errors: string[] } {
  const errors: string[] = [];
  const { rows, unclosedRow } = parseCSVRows(csv);
  if (unclosedRow !== null) {
    errors.push(
      `Row ${unclosedRow}: a quote is opened but never closed, so this row and any after it were not read`,
    );
  }
  if (rows.length < 2) return { contacts: [], errors };

  // Parse header
  const headers = rows[0].map((h) => h.trim().toLowerCase());
  const colMap = new Map<string, number>();
  headers.forEach((h, i) => colMap.set(h, i));

  // Check for required columns
  const hasNameCols = colMap.has("firstname") || colMap.has("lastname") || colMap.has("org");
  if (!hasNameCols) {
    return {
      contacts: [],
      errors: ["CSV must have at least one of: firstName, lastName, or org columns"],
    };
  }

  const get = (fields: string[], col: string) => {
    const idx = colMap.get(col);
    if (idx === undefined || idx >= fields.length) return "";
    return fields[idx].trim();
  };

  const contacts: VCardData[] = [];
  for (let i = 1; i < rows.length; i++) {
    const fields = rows[i];
    if (fields.length === 1 && !fields[0].trim()) continue; // skip empty lines

    const street = get(fields, "street");
    const street2 = get(fields, "street2");
    const city = get(fields, "city");
    const state = get(fields, "state");
    const zip = get(fields, "zip");
    const country = get(fields, "country");
    const poBox = get(fields, "pobox");
    const geo = get(fields, "geo");
    const hasAddress = [street, street2, city, state, zip, country, poBox, geo].some(Boolean);

    const contact: VCardData = {
      firstName: get(fields, "firstname"),
      lastName: get(fields, "lastname"),
      prefix: get(fields, "prefix"),
      suffix: get(fields, "suffix"),
      org: get(fields, "org"),
      title: get(fields, "title"),
      phones: parsePhoneField(get(fields, "phone")),
      emails: parseEmailField(get(fields, "email")),
      addresses: hasAddress
        ? [
            {
              type: "WORK",
              street,
              street2,
              city,
              state,
              zip,
              country,
              poBox,
              geo,
            },
          ]
        : [],
      url: get(fields, "url"),
      note: get(fields, "note"),
    };

    if (!hasMinimumData(contact)) {
      errors.push(`Row ${i + 1}: needs at least a first name, last name, or organization`);
      continue;
    }

    contacts.push(contact);
  }

  if (contacts.length > MAX_CONTACTS) {
    return {
      contacts: [],
      errors: [
        `Maximum ${MAX_CONTACTS} contacts per batch. Please split your data into smaller files.`,
      ],
    };
  }

  return { contacts, errors };
}

export function parseJSONContacts(json: string): { contacts: VCardData[]; errors: string[] } {
  const errors: string[] = [];
  if (!json.trim()) return { contacts: [], errors: [] };

  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch (e) {
    return { contacts: [], errors: [`Invalid JSON: ${(e as Error).message}`] };
  }

  if (!Array.isArray(parsed)) {
    return { contacts: [], errors: ["Expected a JSON array of contacts"] };
  }

  const contacts: VCardData[] = [];
  for (let i = 0; i < parsed.length; i++) {
    const item = parsed[i];
    if (typeof item !== "object" || item === null) {
      errors.push(`Contact ${i + 1}: must be an object`);
      continue;
    }

    const contact: VCardData = {
      firstName: String(item.firstName ?? ""),
      lastName: String(item.lastName ?? ""),
      prefix: String(item.prefix ?? ""),
      suffix: String(item.suffix ?? ""),
      org: String(item.org ?? ""),
      title: String(item.title ?? ""),
      phones: Array.isArray(item.phones)
        ? item.phones.map((p: unknown) => ({
            type: String((p as PhoneEntry)?.type ?? "CELL"),
            value: String((p as PhoneEntry)?.value ?? ""),
          }))
        : [{ type: "CELL", value: "" }],
      emails: Array.isArray(item.emails)
        ? item.emails.map((e: unknown) => ({
            type: String((e as EmailEntry)?.type ?? "WORK"),
            value: String((e as EmailEntry)?.value ?? ""),
          }))
        : [{ type: "WORK", value: "" }],
      addresses: Array.isArray(item.addresses)
        ? item.addresses.map((a: unknown) => ({
            type: String((a as Address)?.type ?? "WORK"),
            street: String((a as Address)?.street ?? ""),
            street2: String((a as Address)?.street2 ?? ""),
            city: String((a as Address)?.city ?? ""),
            state: String((a as Address)?.state ?? ""),
            zip: String((a as Address)?.zip ?? ""),
            country: String((a as Address)?.country ?? ""),
            poBox: String((a as Address)?.poBox ?? ""),
            geo: (a as Address)?.geo ? String((a as Address).geo) : "",
          }))
        : [],
      url: String(item.url ?? ""),
      note: String(item.note ?? ""),
    };

    if (!hasMinimumData(contact)) {
      errors.push(`Contact ${i + 1}: needs at least a first name, last name, or organization`);
      continue;
    }

    contacts.push(contact);
  }

  if (contacts.length > MAX_CONTACTS) {
    return {
      contacts: [],
      errors: [
        `Maximum ${MAX_CONTACTS} contacts per batch. Please split your data into smaller files.`,
      ],
    };
  }

  return { contacts, errors };
}

function sanitizeFilename(name: string): string {
  return name.replace(/[^\p{L}\p{M}\p{N}-]+/gu, "_").replace(/^_|_$/g, "");
}

// macOS and Windows treat names that differ only in case or Unicode form as the same file.
function fileNameKey(name: string): string {
  return name.normalize("NFKC").toLowerCase().toUpperCase();
}

export function contactFileNames(contacts: VCardData[]): string[] {
  const wanted = contacts.map(
    ({ firstName, lastName, org }, index) =>
      sanitizeFilename(`${firstName}_${lastName}`) ||
      sanitizeFilename(org) ||
      `contact_${index + 1}`,
  );
  const wantedKeys = new Set(wanted.map(fileNameKey));
  const usedKeys = new Set<string>();

  return wanted.map((base) => {
    let name = base;
    for (let n = 2; usedKeys.has(fileNameKey(name)); n++) {
      const candidate = `${base}_${n}`;
      if (!wantedKeys.has(fileNameKey(candidate))) name = candidate;
    }
    usedKeys.add(fileNameKey(name));
    return name;
  });
}
