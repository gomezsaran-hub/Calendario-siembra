"use client";

import { useEffect, useState } from "react";
import { z } from "zod";
import { ImagePicker, type ImageSelection } from "@/components/image-picker";
import { createClient } from "@/lib/supabase/client";
import type { PlantRow } from "@/types/database";

const experienceSchema = z.object({
  plant_id: z.string().uuid(),
  title: z.string().trim().min(3).max(160),
  body: z.string().trim().min(1).max(10000),
  sown_at: z.iso.date(),
  result: z.enum(["success", "average", "failure"]),
});

export function ExperienceForm({
  initialPlantId = "",
  initialSownAt = "",
}: {
  initialPlantId?: string;
  initialSownAt?: string;
} = {}) {
  const [plants, setPlants] = useState<Pick<PlantRow, "id" | "common_name">[]>([]);
  const [photos, setPhotos] = useState<Array<ImageSelection | null>>([null, null, null]);
  const [plantId, setPlantId] = useState(initialPlantId);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [sownAt, setSownAt] = useState(initialSownAt);
  const [result, setResult] = useState<"success" | "average" | "failure">("success");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function loadPlants() {
      try {
        const { data, error: plantsError } = await createClient()
          .from("plants")
          .select("id, common_name")
          .eq("status", "approved")
          .order("common_name");
        if (plantsError) throw plantsError;
        if (active) setPlants(data ?? []);
      } catch (loadError) {
        if (active) {
          setError(loadError instanceof Error ? loadError.message : "No se pudo cargar el catálogo.");
        }
      }
    }

    void loadPlants();
    return () => {
      active = false;
    };
  }, []);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);
    setMessage(null);
    const parsed = experienceSchema.safeParse({
      plant_id: plantId,
      title,
      body,
      sown_at: sownAt,
      result,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Revisa los datos de la experiencia.");
      setPending(false);
      return;
    }

    try {
      const supabase = createClient();
      const { data: authData, error: authError } = await supabase.auth.getUser();
      if (authError) throw authError;
      if (!authData.user) throw new Error("Inicia sesión antes de compartir una experiencia.");
      const { data: experience, error: insertError } = await supabase
        .from("experiences")
        .insert({ ...parsed.data, user_id: authData.user.id })
        .select("id")
        .single();
      if (insertError) throw insertError;

      const mediaRows = photos
        .filter((photo): photo is ImageSelection => photo !== null)
        .map((photo) => ({
          owner_id: authData.user.id,
          entity_type: "experience" as const,
          entity_id: experience.id,
          url: photo.url,
          source: photo.source === "external" ? "external" as const : "upload" as const,
          alt_text: photo.altText,
          attribution: photo.attribution,
        }));
      if (mediaRows.length) {
        const { error: mediaError } = await supabase.from("media").insert(mediaRows);
        if (mediaError) {
          setError(`La experiencia se creó, pero no se pudieron guardar sus imágenes: ${mediaError.message}`);
          return;
        }
      }
      setMessage("Experiencia compartida. Las publicaciones nuevas pueden quedar pendientes de moderación.");
      setTitle("");
      setBody("");
      setPhotos([null, null, null]);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "No se pudo publicar la experiencia.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4 rounded-3xl border border-border bg-card p-6">
      <label className="block space-y-1 text-sm font-semibold">
        Planta
        <select required value={plantId} onChange={(event) => setPlantId(event.target.value)} className="h-11 w-full rounded-xl border border-border bg-background px-3">
          <option value="">Selecciona una planta</option>
          {plants.map((plant) => <option key={plant.id} value={plant.id}>{plant.common_name}</option>)}
        </select>
      </label>
      <label className="block space-y-1 text-sm font-semibold">
        Título
        <input required minLength={3} maxLength={160} value={title} onChange={(event) => setTitle(event.target.value)} className="h-11 w-full rounded-xl border border-border bg-background px-3 font-normal" />
      </label>
      <label className="block space-y-1 text-sm font-semibold">
        Qué aprendiste
        <textarea required maxLength={10000} rows={5} value={body} onChange={(event) => setBody(event.target.value)} className="w-full rounded-xl border border-border bg-background p-3 font-normal" />
      </label>
      <label className="block space-y-1 text-sm font-semibold">
        Fecha de siembra
        <input required type="date" value={sownAt} onChange={(event) => setSownAt(event.target.value)} className="h-11 w-full rounded-xl border border-border bg-background px-3 font-normal" />
      </label>
      <label className="block space-y-1 text-sm font-semibold">
        Resultado
        <select value={result} onChange={(event) => setResult(event.target.value as typeof result)} className="h-11 w-full rounded-xl border border-border bg-background px-3">
          <option value="success">Éxito</option><option value="average">Regular</option><option value="failure">Fracaso</option>
        </select>
      </label>
      <fieldset className="space-y-3">
        <legend className="text-sm font-semibold">Fotos (hasta 3)</legend>
        {photos.map((photo, index) => (
          <ImagePicker
            key={`photo-${index}`}
            bucket="experience-photos"
            allowGallery={false}
            value={photo}
            onChange={(selection) => setPhotos((current) => current.map((item, itemIndex) => itemIndex === index ? selection : item))}
          />
        ))}
      </fieldset>
      {error && <p role="alert" className="text-sm font-semibold text-red-700">{error}</p>}
      {message && <p role="status" className="text-sm font-semibold text-primary">{message}</p>}
      <button disabled={pending || plants.length === 0} className="h-11 rounded-full bg-primary px-6 font-bold text-primary-foreground disabled:opacity-60">
        {pending ? "Publicando…" : "Compartir experiencia"}
      </button>
    </form>
  );
}
