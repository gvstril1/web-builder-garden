import { z } from "zod";

/* OpenStreetMap Nominatim: searches run only when the administrator asks for one. */

const place = z.object({
  lat: z.coerce.number(),
  lon: z.coerce.number(),
  display_name: z.string(),
  address: z
    .object({
      state: z.string().optional(),
      state_district: z.string().optional(),
      county: z.string().optional(),
      city: z.string().optional(),
      postcode: z.string().optional(),
    })
    .optional(),
});

export type Place = z.infer<typeof place>;

async function request(path: string, params: Record<string, string>, signal?: AbortSignal) {
  const query = new URLSearchParams({
    format: "jsonv2",
    addressdetails: "1",
    "accept-language": "en",
    ...params,
  });
  const response = await fetch(
    `https://nominatim.openstreetmap.org/${path}?${query}`,
    signal ? { signal } : {},
  );
  if (!response.ok) throw new Error(`Address service answered ${response.status}`);
  return (await response.json()) as unknown;
}

export async function searchPlaces(q: string) {
  return z.array(place).parse(await request("search", { q, limit: "5" }));
}

export async function reverseGeocode(lat: number, lng: number, signal?: AbortSignal) {
  return place.parse(
    await request("reverse", { lat: String(lat), lon: String(lng), zoom: "16" }, signal),
  );
}
