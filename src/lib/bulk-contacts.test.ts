import { describe, expect, test } from "bun:test";
import * as fc from "fast-check";
import { type VCardData, defaultVCard } from "../vcard";
import { contactFileNames, parseCSVContacts, parseJSONContacts } from "./bulk-contacts";

const HEADER =
  "firstName,lastName,prefix,suffix,org,title,phone,email,street,street2,city,state,zip,country,poBox,geo,url,note";

const cell = fc
  .string({ unit: fc.constantFrom(...'abcXYZ019 مرحبا,,""\n;\'|:'), maxLength: 12 })
  .map((text) => text.trim());

const contact: fc.Arbitrary<VCardData> = fc
  .record({
    firstName: cell,
    lastName: cell,
    prefix: cell,
    suffix: cell,
    org: cell,
    title: cell,
    phones: fc.array(
      fc.record({
        type: fc.constantFrom("CELL", "WORK", "HOME", "FAX"),
        value: fc.stringMatching(/^\+[0-9]{3,9}$/),
      }),
      { minLength: 1, maxLength: 3 },
    ),
    emails: fc.array(
      fc.record({
        type: fc.constantFrom("WORK", "HOME"),
        value: fc.stringMatching(/^[a-z]{1,8}@example\.com$/),
      }),
      { minLength: 1, maxLength: 3 },
    ),
    addresses: fc.array(
      fc.record({
        type: fc.constant("WORK"),
        street: cell,
        street2: cell,
        city: fc.constant("Springfield"),
        state: cell,
        zip: cell,
        country: cell,
        poBox: cell,
        geo: cell,
      }),
      { maxLength: 1 },
    ),
    url: cell,
    note: cell,
  })
  .filter((person) => Boolean(person.firstName || person.lastName || person.org));

function writeCSV(people: VCardData[], newLine = "\n"): string {
  const quote = (text: string) => `"${text.replaceAll('"', '""').replaceAll("\n", newLine)}"`;
  const list = (entries: { type: string; value: string }[]) =>
    entries.map(({ type, value }) => `${type}:${value}`).join("|");
  const rows = people.map((person) => {
    const [address] = person.addresses;
    return [
      person.firstName,
      person.lastName,
      person.prefix,
      person.suffix,
      person.org,
      person.title,
      list(person.phones),
      list(person.emails),
      address?.street ?? "",
      address?.street2 ?? "",
      address?.city ?? "",
      address?.state ?? "",
      address?.zip ?? "",
      address?.country ?? "",
      address?.poBox ?? "",
      address?.geo ?? "",
      person.url,
      person.note,
    ]
      .map(quote)
      .join(",");
  });
  return [HEADER, ...rows].join(newLine);
}

function named(firstName: string, lastName = "", org = ""): VCardData {
  return { ...defaultVCard, firstName, lastName, org };
}

describe("parseCSVContacts", () => {
  test("reads back every contact that was written, whatever its cells hold", () => {
    fc.assert(
      fc.property(
        fc.array(contact, { minLength: 1, maxLength: 5 }),
        fc.constantFrom("\n", "\r\n", "\r"),
        fc.constantFrom("", "\ufeff"),
        (people, newLine, byteOrderMark) => {
          expect(parseCSVContacts(byteOrderMark + writeCSV(people, newLine))).toEqual({
            contacts: people,
            errors: [],
          });
        },
      ),
      { numRuns: 100 },
    );
  });

  test("gives the same contacts as the same people in JSON", () => {
    fc.assert(
      fc.property(fc.array(contact, { minLength: 1, maxLength: 5 }), (people) => {
        expect(parseCSVContacts(writeCSV(people))).toEqual(
          parseJSONContacts(JSON.stringify(people)),
        );
      }),
      { numRuns: 50 },
    );
  });

  test("reads unquoted cells, a space before a quote, blank lines and any header case", () => {
    const { contacts, errors } = parseCSVContacts(
      'FIRSTNAME, Org ,phone\n\nJane, "Acme, Inc", +100000001\n\nSam,Globex\n',
    );
    expect(errors).toEqual([]);
    expect(contacts.map(({ firstName, org }) => [firstName, org])).toEqual([
      ["Jane", "Acme, Inc"],
      ["Sam", "Globex"],
    ]);
    expect(contacts[0].phones).toEqual([{ type: "CELL", value: "+100000001" }]);
  });

  test("a quote inside an unquoted cell does not swallow the rows after it", () => {
    const { contacts, errors } = parseCSVContacts('firstName,note\nJane,Screen 24" wide\nSam,ok');
    expect(errors).toEqual([]);
    expect(contacts.map(({ firstName, note }) => [firstName, note])).toEqual([
      ["Jane", 'Screen 24" wide'],
      ["Sam", "ok"],
    ]);
  });

  test("names the row whose quote is never closed and keeps the rows before it", () => {
    const { contacts, errors } = parseCSVContacts('firstName,note\nJane,ok\nSam,"open\nAlex,ok');
    expect(contacts.map(({ firstName }) => firstName)).toEqual(["Jane"]);
    expect(errors).toEqual([expect.stringContaining("Row 3")]);
  });

  test("counts a cell with several lines as one row when it reports an error", () => {
    const { errors } = parseCSVContacts('firstName,note\nJane,"one\ntwo"\n,nobody');
    expect(errors).toEqual([expect.stringContaining("Row 3")]);
  });
});

describe("contactFileNames", () => {
  const name = fc.oneof(
    fc.constantFrom("", " ", "John", "JOHN", "john 2", "John_2", "contact 1", "سالم", "ليلى", "😀"),
    fc.constantFrom("José", "Jose\u0301", "Straße", "STRASSE"),
    fc.string({ unit: "grapheme", maxLength: 6 }),
  );
  const people = fc.array(
    fc.tuple(name, name, name).map(([first, last, org]) => named(first, last, org)),
    { minLength: 1, maxLength: 30 },
  );

  test("gives every contact a file of its own, even where file names ignore case", () => {
    fc.assert(
      fc.property(people, (contacts) => {
        const names = contactFileNames(contacts);
        expect(names).toHaveLength(contacts.length);
        const onDisk = names.map((file) => file.normalize("NFC").toUpperCase());
        expect(new Set(onDisk).size).toBe(contacts.length);
        for (const file of names) expect(file).toMatch(/^[\p{L}\p{M}\p{N}_-]+$/u);
      }),
      { numRuns: 200 },
    );
  });

  test.each([
    [[named("سالم", "مثال")], ["سالم_مثال"]],
    [[named("Anne-Marie", "O'Neil")], ["Anne-Marie_O_Neil"]],
    [[named("", "", "Acme, Inc")], ["Acme_Inc"]],
    [
      [named("😀"), named("😀", "", "Acme")],
      ["contact_1", "Acme"],
    ],
    [
      [named("John", "Doe"), named("john", "doe"), named("John", "Doe 2")],
      ["John_Doe", "john_doe_3", "John_Doe_2"],
    ],
  ])("case %#", (contacts, expected) => {
    expect(contactFileNames(contacts)).toEqual(expected);
  });
});
