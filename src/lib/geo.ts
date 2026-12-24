export function parseCoordinates(input: string): { lat: number; lng: number } | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  const rawMatch = trimmed.match(/^(-?\d+\.?\d*)\s*[,;]\s*(-?\d+\.?\d*)$/);
  if (rawMatch) {
    const lat = parseFloat(rawMatch[1]);
    const lng = parseFloat(rawMatch[2]);
    if (isValidCoord(lat, lng)) return { lat, lng };
  }

  try {
    const url = new URL(trimmed);

    const atMatch = url.pathname.match(/@(-?\d+\.?\d+),(-?\d+\.?\d+)/);
    if (atMatch) {
      const lat = parseFloat(atMatch[1]);
      const lng = parseFloat(atMatch[2]);
      if (isValidCoord(lat, lng)) return { lat, lng };
    }

    for (const param of ["q", "ll", "center", "query"]) {
      const val = url.searchParams.get(param);
      if (val) {
        const coordMatch = val.match(/^(-?\d+\.?\d+),(-?\d+\.?\d+)$/);
        if (coordMatch) {
          const lat = parseFloat(coordMatch[1]);
          const lng = parseFloat(coordMatch[2]);
          if (isValidCoord(lat, lng)) return { lat, lng };
        }
      }
    }

    const pathCoordMatch = url.pathname.match(/\/(-?\d+\.?\d+),(-?\d+\.?\d+)/);
    if (pathCoordMatch) {
      const lat = parseFloat(pathCoordMatch[1]);
      const lng = parseFloat(pathCoordMatch[2]);
      if (isValidCoord(lat, lng)) return { lat, lng };
    }
  } catch {}

  return null;
}

function isValidCoord(lat: number, lng: number): boolean {
  return lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180;
}

export function isShortMapLink(input: string): boolean {
  try {
    const url = new URL(input.trim());
    return url.hostname === "maps.app.goo.gl" || url.hostname === "goo.gl";
  } catch {
    return false;
  }
}

export async function resolveShortLink(shortUrl: string): Promise<string> {
  const res = await fetch(`/api/resolve-url?url=${encodeURIComponent(shortUrl)}`);
  if (!res.ok) throw new Error("Failed to resolve URL");
  const data = await res.json();
  return data.resolved;
}

export function formatCoords(lat: number, lng: number): string {
  return `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
}

/** RFC 2426 separates GEO with a semicolon, not a comma. */
export function toVCardGeo(lat: number, lng: number): string {
  return `${lat};${lng}`;
}
