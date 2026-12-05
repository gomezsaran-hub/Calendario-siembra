"use client";

import { useEffect, useState } from "react";
import { ImagePicker, type ImageSelection } from "@/components/image-picker";
import { createClient } from "@/lib/supabase/client";

export function WelcomeForm({ locale }: { locale: "es" | "en" }) {
  const [userId, setUserId] = useState<string | null>(null);
  const [username, setUsername] = useState("");
  const [countryCode, setCountryCode] = useState("");
  const [hemisphere, setHemisphere] = useState<"north" | "south" | "tropical">("north");
  const [latitude, setLatitude] = useState("");
  const [longitude, setLongitude] = useState("");
  const [avatar, setAvatar] = useState<ImageSelection | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void createClient().auth.getUser().then(({ data, error: authError }) => {
      if (authError || !data.user) {
        window.location.assign(`/auth/login?locale=${locale}`);
        return;
      }
      setUserId(data.user.id);
      setUsername(
        typeof data.user.user_metadata.username === "string" ? data.user.user_metadata.username : "",
      );
    });
  }, [locale]);

  async function saveProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!userId) return;
    setPending(true);
    setError(null);
    const coordinates = latitude.trim() && longitude.trim();
    const lat = coordinates ? Number(latitude) : null;
    const lng = coordinates ? Number(longitude) : null;
    if (
      username.trim().length < 3 ||
      !/^[a-zA-Z0-9_]{3,32}$/.test(username.trim()) ||
      (coordinates && (!Number.isFinite(lat) || !Number.isFinite(lng) || lat! < -90 || lat! > 90 || lng! < -180 || lng! > 180))
    ) {
      setError("Revisa el nombre de usuario y las coordenadas.");
      setPending(false);
      return;
    }

    try {
      const supabase = createClient();
      const { error: updateError } = await supabase
        .from("profiles")
        .update({
          username: username.trim(),
          country_code: countryCode.trim() ? countryCode.trim().toUpperCase() : null,
          hemisphere,
          latitude: lat === null ? null : Math.round(lat * 10) / 10,
          longitude: lng === null ? null : Math.round(lng * 10) / 10,
          avatar_url: avatar?.url ?? null,
          avatar_attribution: avatar?.attribution ?? null,
          avatar_alt_text: avatar?.altText ?? null,
          onboarding_completed_at: new Date().toISOString(),
          avatar_type: avatar?.source === "gallery" ? "gallery" : avatar?.source ?? "gallery",
          avatar_source: avatar?.source === "upload" || avatar?.source === "external" ? avatar.source : null,
        })
        .eq("id", userId);
      if (updateError) throw updateError;
      window.location.assign(`/${locale}/comunidad`);
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : "No se pudo guardar el perfil.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={saveProfile} className="space-y-5">
      <label className="block space-y-1 text-sm font-semibold">
        Nombre de usuario
        <input required minLength={3} maxLength={32} value={username} onChange={(event) => setUsername(event.target.value)} className="h-11 w-full rounded-xl border border-border bg-background px-3 font-normal" />
      </label>
      <label className="block space-y-1 text-sm font-semibold">
        País (código ISO de 2 letras, opcional)
        <input maxLength={2} value={countryCode} onChange={(event) => setCountryCode(event.target.value.toUpperCase())} placeholder="AR" className="h-11 w-full rounded-xl border border-border bg-background px-3 font-normal" />
      </label>
      <label className="block space-y-1 text-sm font-semibold">
        Hemisferio
        <select value={hemisphere} onChange={(event) => setHemisphere(event.target.value as typeof hemisphere)} className="h-11 w-full rounded-xl border border-border bg-background px-3">
          <option value="north">Norte</option>
          <option value="south">Sur</option>
          <option value="tropical">Tropical</option>
        </select>
      </label>
      <fieldset className="grid grid-cols-2 gap-3">
        <legend className="col-span-2 mb-1 text-sm font-semibold">Ubicación aproximada (opcional)</legend>
        <input type="number" min="-90" max="90" step="0.1" value={latitude} onChange={(event) => setLatitude(event.target.value)} placeholder="Latitud" aria-label="Latitud aproximada" className="h-11 rounded-xl border border-border bg-background px-3" />
        <input type="number" min="-180" max="180" step="0.1" value={longitude} onChange={(event) => setLongitude(event.target.value)} placeholder="Longitud" aria-label="Longitud aproximada" className="h-11 rounded-xl border border-border bg-background px-3" />
      </fieldset>
      <p className="text-xs text-muted-foreground">Guardamos las coordenadas redondeadas a un decimal para reducir la precisión.</p>
      <ImagePicker bucket="avatars" value={avatar} onChange={setAvatar} />
      {error && <p role="alert" className="text-sm font-semibold text-red-700">{error}</p>}
      <button disabled={pending || !userId} className="h-11 w-full rounded-full bg-primary font-bold text-primary-foreground disabled:opacity-60">
        {pending ? "Guardando…" : "Guardar perfil"}
      </button>
    </form>
  );
}
