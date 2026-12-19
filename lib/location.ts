export interface Place {
  name: string;
  latitude: number;
  longitude: number;
}

export interface GeoResult extends Place {
  admin1?: string;
  country?: string;
}

export async function searchCities(query: string, signal?: AbortSignal): Promise<GeoResult[]> {
  const q = query.trim();
  if (q.length < 2) return [];
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=6&language=en&format=json`;
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error("City search failed");
  const data = (await res.json()) as { results?: GeoResult[] };
  return data.results ?? [];
}

export function describePlace(p: GeoResult): string {
  return [p.name, p.admin1, p.country].filter(Boolean).join(", ");
}
