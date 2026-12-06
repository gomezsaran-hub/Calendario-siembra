import { hasSupabaseEnv } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import type { SavedLocation } from "@/lib/location";

export async function getSessionLocation(): Promise<{
  userId: string | null;
  location: SavedLocation | null;
  migrationRequired: boolean;
}> {
  if (!hasSupabaseEnv()) {
    return { userId: null, location: null, migrationRequired: false };
  }

  const supabase = await createClient();
  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError && authError.name !== "AuthSessionMissingError") throw authError;
  const user = authData.user;
  if (!user) return { userId: null, location: null, migrationRequired: false };

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("city, region, country_code, latitude, longitude")
    .eq("id", user.id)
    .maybeSingle();
  if (
    profileError?.code === "PGRST204" &&
    /city|region/i.test(profileError.message)
  ) {
    console.error("The phase-three profile location migration has not been applied.");
    return { userId: user.id, location: null, migrationRequired: true };
  }
  if (profileError) throw profileError;
  if (profile?.latitude === null || profile?.latitude === undefined ||
      profile.longitude === null || profile.longitude === undefined) {
    return { userId: user.id, location: null, migrationRequired: false };
  }

  return {
    userId: user.id,
    migrationRequired: false,
    location: {
      latitude: profile.latitude,
      longitude: profile.longitude,
      city: profile.city,
      region: profile.region,
      country: profile.country_code,
      countryCode: profile.country_code,
    },
  };
}
