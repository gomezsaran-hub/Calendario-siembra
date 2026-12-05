"use client";

import { useEffect, useState } from "react";
import { ImagePicker, type ImageSelection } from "@/components/image-picker";
import { createClient } from "@/lib/supabase/client";
import type { ProfileRow } from "@/types/database";

export function ProfileSettings() {
  const [profile, setProfile] = useState<ProfileRow | null>(null);
  const [username, setUsername] = useState("");
  const [countryCode, setCountryCode] = useState("");
  const [bio, setBio] = useState("");
  const [hemisphere, setHemisphere] = useState<"north" | "south" | "tropical">("north");
  const [avatar, setAvatar] = useState<ImageSelection | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      const supabase = createClient();
      const { data: authData, error: authError } = await supabase.auth.getUser();
      if (authError) throw authError;
      if (!authData.user) {
        window.location.assign("/auth/login?next=%2Fes%2Fperfil");
        return;
      }

      const { data, error: profileError } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", authData.user.id)
        .single();
      if (profileError) throw profileError;
      setProfile(data);
      setUsername(data.username);
      setCountryCode(data.country_code ?? "");
      setBio(data.bio ?? "");
      setHemisphere(data.hemisphere ?? "north");
      if (data.avatar_url) {
        setAvatar({
          url: data.avatar_url,
          source: data.avatar_type === "gallery" ? "gallery" : data.avatar_source ?? "upload",
          attribution: data.avatar_attribution,
          altText: data.avatar_alt_text,
        });
      }
    })().catch((loadError: unknown) => {
      setError(loadError instanceof Error ? loadError.message : "No se pudo cargar el perfil.");
    });
  }, []);

  async function saveProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!profile) return;
    setPending(true);
    setError(null);
    setMessage(null);

    try {
      const supabase = createClient();
      const { error: updateError } = await supabase
        .from("profiles")
        .update({
          username: username.trim(),
          country_code: countryCode ? countryCode.trim().toUpperCase() : null,
          bio: bio.trim() || null,
          hemisphere,
          avatar_url: avatar?.url ?? null,
          avatar_attribution: avatar?.attribution ?? null,
          avatar_alt_text: avatar?.altText ?? null,
          avatar_type: avatar?.source === "gallery" ? "gallery" : avatar?.source ?? "gallery",
          avatar_source: avatar?.source === "upload" || avatar?.source === "external" ? avatar.source : null,
        })
        .eq("id", profile.id);
      if (updateError) throw updateError;
      setMessage("Perfil actualizado.");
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
        <input required minLength={3} maxLength={32} pattern="[A-Za-z0-9_]{3,32}" value={username} onChange={(event) => setUsername(event.target.value)} className="h-11 w-full rounded-xl border border-border bg-background px-3 font-normal" />
      </label>
      <label className="block space-y-1 text-sm font-semibold">
        Código de país
        <input maxLength={2} pattern="[A-Za-z]{2}" value={countryCode} onChange={(event) => setCountryCode(event.target.value.toUpperCase())} placeholder="AR" className="h-11 w-full rounded-xl border border-border bg-background px-3 font-normal" />
      </label>
      <label className="block space-y-1 text-sm font-semibold">
        Biografía
        <textarea maxLength={500} value={bio} onChange={(event) => setBio(event.target.value)} rows={3} className="w-full rounded-xl border border-border bg-background p-3 font-normal" />
      </label>
      <label className="block space-y-1 text-sm font-semibold">
        Hemisferio
        <select value={hemisphere} onChange={(event) => setHemisphere(event.target.value as typeof hemisphere)} className="h-11 w-full rounded-xl border border-border bg-background px-3">
          <option value="north">Norte</option>
          <option value="south">Sur</option>
          <option value="tropical">Tropical</option>
        </select>
      </label>
      <ImagePicker bucket="avatars" value={avatar} onChange={setAvatar} />
      {error && <p role="alert" className="text-sm font-semibold text-red-700">{error}</p>}
      {message && <p role="status" className="text-sm font-semibold text-primary">{message}</p>}
      <button disabled={pending || !profile} className="h-11 rounded-full bg-primary px-6 font-bold text-primary-foreground disabled:opacity-60">
        {pending ? "Guardando…" : "Guardar cambios"}
      </button>
    </form>
  );
}
