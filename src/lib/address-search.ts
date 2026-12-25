export interface PhotonFeature {
  geometry: { coordinates: [number, number] };
  properties: {
    name?: string;
    housenumber?: string;
    street?: string;
    postcode?: string;
    city?: string;
    state?: string;
    country?: string;
    osm_value?: string;
    extent?: number[];
  };
}

export type SearchOutcome =
  | { status: "done"; features: PhotonFeature[] }
  | { status: "failed" }
  | { status: "cancelled" };

export async function searchAddress(query: string, signal: AbortSignal): Promise<SearchOutcome> {
  try {
    const res = await fetch(
      `https://photon.komoot.io/api/?q=${encodeURIComponent(query)}&limit=6&lang=en`,
      { signal },
    );
    const data = res.ok ? await res.json() : null;
    if (signal.aborted) return { status: "cancelled" };
    if (!Array.isArray(data?.features)) return { status: "failed" };
    return { status: "done", features: data.features };
  } catch {
    return { status: signal.aborted ? "cancelled" : "failed" };
  }
}
