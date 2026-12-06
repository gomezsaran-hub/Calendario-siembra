import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

const querySchema = z.object({
  q: z.string().trim().min(2).max(100),
  locale: z.enum(["es", "en"]).default("es"),
});

const geocodingResponseSchema = z.object({
  results: z
    .array(
      z.object({
        id: z.number(),
        name: z.string(),
        latitude: z.number().min(-90).max(90),
        longitude: z.number().min(-180).max(180),
        country: z.string().optional(),
        country_code: z.string().optional(),
        admin1: z.string().optional(),
      }),
    )
    .optional()
    .default([]),
});

export async function GET(request: NextRequest) {
  const parsed = querySchema.safeParse({
    q: request.nextUrl.searchParams.get("q") ?? undefined,
    locale: request.nextUrl.searchParams.get("locale") ?? "es",
  });
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid_search" }, { status: 400 });
  }

  const params = new URLSearchParams({
    name: parsed.data.q,
    count: "6",
    language: parsed.data.locale,
    format: "json",
  });

  try {
    const response = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?${params.toString()}`,
      { next: { revalidate: 3600 }, signal: AbortSignal.timeout(10_000) },
    );
    if (!response.ok) throw new Error(`Open-Meteo geocoding returned HTTP ${response.status}.`);

    const result = geocodingResponseSchema.safeParse(await response.json());
    if (!result.success) throw new Error("Open-Meteo geocoding returned an unexpected response.");

    return NextResponse.json(
      {
        results: result.data.results.map((place) => ({
          name: place.name,
          latitude: place.latitude,
          longitude: place.longitude,
          country: place.country ?? "",
          countryCode: place.country_code?.toUpperCase() ?? null,
          region: place.admin1 ?? null,
        })),
      },
      { headers: { "Cache-Control": "public, max-age=3600, stale-while-revalidate=300" } },
    );
  } catch (error) {
    console.error("Geocoding API request failed:", error);
    return NextResponse.json(
      { error: "geocoding_unavailable" },
      { status: 502, headers: { "Cache-Control": "private, no-store" } },
    );
  }
}
