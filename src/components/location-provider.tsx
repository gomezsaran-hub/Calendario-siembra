"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { createClient } from "@/lib/supabase/client";
import {
  roundLocation,
  savedLocationSchema,
  type SavedLocation,
} from "@/lib/location";
import { getHemisphere } from "@/lib/seasons";
import type { WeatherData } from "@/lib/weather";

export type { SavedLocation } from "@/lib/location";

interface LocationContextValue {
  location: SavedLocation | null;
  weather: WeatherData | null;
  setLocation(location: SavedLocation | null): Promise<void>;
  setWeather(weather: WeatherData | null): void;
}

const STORAGE_KEY = "siembra-location-v1";

const LocationContext = createContext<LocationContextValue | null>(null);

export function LocationProvider({
  children,
  userId,
  initialLocation,
}: {
  children: React.ReactNode;
  userId: string | null;
  initialLocation: SavedLocation | null;
}) {
  const [location, setLocationState] = useState<SavedLocation | null>(initialLocation);
  const [weather, setWeather] = useState<WeatherData | null>(null);

  useEffect(() => {
    setLocationState(initialLocation);
    if (userId) return;

    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (!saved) return;
      const parsed = savedLocationSchema.safeParse(JSON.parse(saved));
      if (parsed.success) setLocationState(parsed.data);
      else localStorage.removeItem(STORAGE_KEY);
    } catch (error) {
      console.error("Could not read the saved location:", error);
    }
  }, [initialLocation, userId]);

  const setLocation = useCallback(async (nextLocation: SavedLocation | null) => {
    const roundedLocation = nextLocation ? roundLocation(nextLocation) : null;

    if (userId) {
      const supabase = createClient();
      const { error } = await supabase
        .from("profiles")
        .update({
          city: roundedLocation?.city ?? null,
          region: roundedLocation?.region ?? null,
          country_code: roundedLocation?.countryCode ?? null,
          latitude: roundedLocation?.latitude ?? null,
          longitude: roundedLocation?.longitude ?? null,
          hemisphere: roundedLocation
            ? getHemisphere(roundedLocation.latitude)
            : null,
        })
        .eq("id", userId);
      if (error) throw error;
    } else if (roundedLocation) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(roundedLocation));
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }

    setWeather(null);
    setLocationState(roundedLocation);
  }, [userId]);

  const value = useMemo(
    () => ({ location, weather, setLocation, setWeather }),
    [location, setLocation, weather],
  );

  return <LocationContext.Provider value={value}>{children}</LocationContext.Provider>;
}

export function useLocation() {
  const context = useContext(LocationContext);
  if (!context) throw new Error("useLocation must be used within LocationProvider.");
  return context;
}
