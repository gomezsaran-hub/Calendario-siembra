"use client";

import { useState } from "react";
import { z } from "zod";
import { ImagePicker, type ImageSelection } from "@/components/image-picker";
import { createClient } from "@/lib/supabase/client";

const plantSchema = z.object({
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Usa un slug en minúsculas separado por guiones."),
  common_name: z.string().trim().min(2).max(100),
  scientific_name: z.string().trim().max(150),
  type: z.enum(["vegetable", "fruit", "herb", "flower", "tree", "medicinal", "ornamental", "fungus"]),
  description: z.string().trim().max(3000),
});

export function PlantProposalForm() {
  const [slug, setSlug] = useState("");
  const [commonName, setCommonName] = useState("");
  const [scientificName, setScientificName] = useState("");
  const [type, setType] = useState<z.infer<typeof plantSchema>["type"]>("vegetable");
  const [description, setDescription] = useState("");
  const [image, setImage] = useState<ImageSelection | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);
    setMessage(null);
    const parsed = plantSchema.safeParse({
      slug,
      common_name: commonName,
      scientific_name: scientificName,
      type,
      description,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Revisa los datos de la planta.");
      setPending(false);
      return;
    }

    try {
      const supabase = createClient();
      const { data: authData, error: authError } = await supabase.auth.getUser();
      if (authError) throw authError;
      if (!authData.user) throw new Error("Inicia sesión antes de proponer una planta.");
      const { error: insertError } = await supabase.from("plants").insert({
        ...parsed.data,
        scientific_name: parsed.data.scientific_name || null,
        description: parsed.data.description || null,
        proposed_by: authData.user.id,
        status: "pending",
        image_url: image?.url ?? null,
        image_alt_text: image?.altText ?? null,
        image_source: image?.source === "upload" || image?.source === "external" ? image.source : null,
        attribution: image?.attribution ?? null,
      });
      if (insertError) throw insertError;
      setMessage("Propuesta enviada para revisión.");
      setSlug("");
      setCommonName("");
      setScientificName("");
      setDescription("");
      setImage(null);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "No se pudo enviar la propuesta.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4 rounded-3xl border border-border bg-card p-6">
      <label className="block space-y-1 text-sm font-semibold">
        Nombre común
        <input required value={commonName} onChange={(event) => setCommonName(event.target.value)} className="h-11 w-full rounded-xl border border-border bg-background px-3 font-normal" />
      </label>
      <label className="block space-y-1 text-sm font-semibold">
        Slug
        <input required value={slug} onChange={(event) => setSlug(event.target.value)} placeholder="nombre-de-planta" className="h-11 w-full rounded-xl border border-border bg-background px-3 font-normal" />
      </label>
      <label className="block space-y-1 text-sm font-semibold">
        Nombre científico (opcional)
        <input value={scientificName} onChange={(event) => setScientificName(event.target.value)} className="h-11 w-full rounded-xl border border-border bg-background px-3 font-normal" />
      </label>
      <label className="block space-y-1 text-sm font-semibold">
        Tipo
        <select value={type} onChange={(event) => setType(event.target.value as typeof type)} className="h-11 w-full rounded-xl border border-border bg-background px-3">
          <option value="vegetable">Hortaliza</option><option value="fruit">Fruta</option><option value="herb">Hierba</option><option value="flower">Flor</option><option value="tree">Árbol</option><option value="medicinal">Medicinal</option><option value="ornamental">Ornamental</option><option value="fungus">Hongo</option>
        </select>
      </label>
      <label className="block space-y-1 text-sm font-semibold">
        Descripción
        <textarea value={description} onChange={(event) => setDescription(event.target.value)} rows={4} className="w-full rounded-xl border border-border bg-background p-3 font-normal" />
      </label>
      <ImagePicker bucket="plant-images" allowGallery={false} value={image} onChange={setImage} />
      {error && <p role="alert" className="text-sm font-semibold text-red-700">{error}</p>}
      {message && <p role="status" className="text-sm font-semibold text-primary">{message}</p>}
      <button disabled={pending} className="h-11 rounded-full bg-primary px-6 font-bold text-primary-foreground disabled:opacity-60">
        {pending ? "Enviando…" : "Enviar propuesta"}
      </button>
    </form>
  );
}
