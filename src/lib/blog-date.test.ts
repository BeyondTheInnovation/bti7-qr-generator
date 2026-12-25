import { afterEach, expect, test } from "bun:test";
import { formatPostDate } from "./blog-date";

const timeZone = process.env.TZ;

afterEach(() => {
  process.env.TZ = timeZone ?? "UTC";
});

test.each(["Pacific/Pago_Pago", "America/New_York", "UTC", "Pacific/Kiritimati"])(
  "a reader in %s sees the date the post was given",
  (zone) => {
    process.env.TZ = zone;
    expect(new Intl.DateTimeFormat().resolvedOptions().timeZone).toBe(zone);
    expect(formatPostDate("2026-03-15")).toBe("March 15, 2026");
    expect(formatPostDate("2026-01-01")).toBe("January 1, 2026");
  },
);
