import { NextResponse, type NextRequest } from "next/server";
import { coordinatesSchema, getWeather } from "@/lib/weather";

export const revalidate = 600;

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const latitude = params.get("lat");
  const longitude = params.get("lon");
  if (!latitude?.trim() || !longitude?.trim()) {
    return NextResponse.json({ error: "invalid_coordinates" }, { status: 400 });
  }
  const parsed = coordinatesSchema.safeParse({
    lat: latitude,
    lon: longitude,
  });

  if (!parsed.success) {
    return NextResponse.json({ error: "invalid_coordinates" }, { status: 400 });
  }

  const fresh = params.get("refresh") === "1";
  try {
    const weather = await getWeather(parsed.data.lat, parsed.data.lon, fresh);
    return NextResponse.json(weather, {
      headers: {
        "Cache-Control": fresh
          ? "private, no-store"
          : "public, max-age=600, stale-while-revalidate=60",
      },
    });
  } catch (error) {
    console.error("Weather API request failed:", error);
    return NextResponse.json(
      { error: "weather_unavailable" },
      { status: 502, headers: { "Cache-Control": "private, no-store" } },
    );
  }
}
