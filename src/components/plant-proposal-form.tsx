"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { z } from "zod";
import { ImagePicker, type ImageSelection } from "@/components/image-picker";
import { createClient } from "@/lib/supabase/client";
import type { PlantRow } from "@/types/database";

type ApprovedPlant = Pick<
  PlantRow,
  "id" | "slug" | "common_name" | "scientific_name" | "type" | "description"
>;

const plantSchema = z.object({
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  common_name: z.string().trim().min(2).max(100),
  scientific_name: z.string().trim().max(150),
  type: z.enum(["vegetable", "fruit", "herb", "flower", "tree", "medicinal", "ornamental", "fungus"]),
  description: z.string().trim().max(3000),
});

export function PlantProposalForm({
  approvedPlants = [],
}: {
  approvedPlants?: ApprovedPlant[];
}) {
  const t = useTranslations("plantProposal");
  const locale = useLocale();
  const router = useRouter();
  const [mode, setMode] = useState<"new" | "edit">("new");
  const [selectedPlantId, setSelectedPlantId] = useState("");
  const [slug, setSlug] = useState("");
  const [commonName, setCommonName] = useState("");
  const [scientificName, setScientificName] = useState("");
  const [type, setType] = useState<z.infer<typeof plantSchema>["type"]>("vegetable");
  const [description, setDescription] = useState("");
  const [note, setNote] = useState("");
  const [image, setImage] = useState<ImageSelection | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  function selectPlant(id: string) {
    setSelectedPlantId(id);
    const plant = approvedPlants.find((item) => item.id === id);
    if (!plant) return;
    setSlug(plant.slug);
    setCommonName(plant.common_name);
    setScientificName(plant.scientific_name ?? "");
    const parsedType = plantSchema.shape.type.safeParse(plant.type);
    if (!parsedType.success) {
      setError(locale === "en" ? "This plant has an unsupported type." : "Esta planta tiene un tipo no admitido.");
      return;
    }
    setType(parsedType.data);
    setDescription(plant.description ?? "");
    setImage(null);
  }

  function changeMode(nextMode: "new" | "edit") {
    setMode(nextMode);
    setError(null);
    setMessage(null);
    if (nextMode === "new") {
      setSelectedPlantId("");
      setSlug("");
      setCommonName("");
      setScientificName("");
      setType("vegetable");
      setDescription("");
      setNote("");
      setImage(null);
    }
  }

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
      setError(
        parsed.error.issues[0]?.message ??
          (locale === "en" ? "Check the plant details." : "Revisa los datos de la planta."),
      );
      setPending(false);
      return;
    }
    if (mode === "edit" && !selectedPlantId) {
      setError(locale === "en" ? "Choose a plant to edit." : "Elige la planta que quieres editar.");
      setPending(false);
      return;
    }

    try {
      const supabase = createClient();
      const { data: authData, error: authError } = await supabase.auth.getUser();
      if (authError) throw authError;
      if (!authData.user) throw new Error(t("description"));
      if (mode === "edit") {
        const proposedChanges = {
          common_name: parsed.data.common_name,
          scientific_name: parsed.data.scientific_name || null,
          type: parsed.data.type,
          description: parsed.data.description || null,
          ...(image
            ? {
                image_url: image.url,
                image_alt_text: image.altText,
                image_source:
                  image.source === "upload" || image.source === "external"
                    ? image.source
                    : null,
                attribution: image.attribution,
              }
            : {}),
        };
        const { error: insertError } = await supabase
          .from("plant_edit_proposals")
          .insert({
            plant_id: selectedPlantId,
            proposed_by: authData.user.id,
            proposed_changes: proposedChanges,
            note: note.trim() || null,
          });
        if (insertError) throw insertError;
      } else {
        const { error: insertError } = await supabase.from("plants").insert({
          ...parsed.data,
          scientific_name: parsed.data.scientific_name || null,
          description: parsed.data.description || null,
          proposed_by: authData.user.id,
          status: "pending",
          image_url: image?.url ?? null,
          image_alt_text: image?.altText ?? null,
          image_source:
            image?.source === "upload" || image?.source === "external"
              ? image.source
              : null,
          attribution: image?.attribution ?? null,
        });
        if (insertError) throw insertError;
      }

      setMessage(t("success"));
      setNote("");
      setImage(null);
      if (mode === "new") {
        setSlug("");
        setCommonName("");
        setScientificName("");
        setDescription("");
      }
      router.refresh();
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : t("error"),
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4 rounded-3xl border border-border bg-card p-6">
      <div className="flex flex-wrap gap-2" role="group" aria-label={t("title")}>
        <button type="button" aria-pressed={mode === "new"} onClick={() => changeMode("new")} className={`rounded-full px-4 py-2 text-sm font-bold ${mode === "new" ? "bg-primary text-primary-foreground" : "border border-border"}`}>
          {t("new")}
        </button>
        <button type="button" aria-pressed={mode === "edit"} onClick={() => changeMode("edit")} className={`rounded-full px-4 py-2 text-sm font-bold ${mode === "edit" ? "bg-primary text-primary-foreground" : "border border-border"}`}>
          {t("edit")}
        </button>
      </div>
      {mode === "edit" && (
        <label className="block space-y-1 text-sm font-semibold">
          {t("selectPlant")}
          <select required value={selectedPlantId} onChange={(event) => selectPlant(event.target.value)} className="h-11 w-full rounded-xl border border-border bg-background px-3 font-normal">
            <option value="">{t("selectPlant")}</option>
            {approvedPlants.map((plant) => <option value={plant.id} key={plant.id}>{plant.common_name}</option>)}
          </select>
        </label>
      )}
      <label className="block space-y-1 text-sm font-semibold">
        {t("commonName")}
        <input required value={commonName} onChange={(event) => setCommonName(event.target.value)} className="h-11 w-full rounded-xl border border-border bg-background px-3 font-normal" />
      </label>
      {mode === "new" && (
        <label className="block space-y-1 text-sm font-semibold">
          {t("slug")}
          <input required value={slug} onChange={(event) => setSlug(event.target.value)} placeholder="nombre-de-planta" className="h-11 w-full rounded-xl border border-border bg-background px-3 font-normal" />
        </label>
      )}
      <label className="block space-y-1 text-sm font-semibold">
        {t("scientificName")}
        <input value={scientificName} onChange={(event) => setScientificName(event.target.value)} className="h-11 w-full rounded-xl border border-border bg-background px-3 font-normal" />
      </label>
      <label className="block space-y-1 text-sm font-semibold">
        {t("type")}
        <select value={type} onChange={(event) => setType(event.target.value as typeof type)} className="h-11 w-full rounded-xl border border-border bg-background px-3">
          <option value="vegetable">{locale === "en" ? "Vegetable" : "Hortaliza"}</option>
          <option value="fruit">{locale === "en" ? "Fruit" : "Fruta"}</option>
          <option value="herb">{locale === "en" ? "Herb" : "Hierba"}</option>
          <option value="flower">{locale === "en" ? "Flower" : "Flor"}</option>
          <option value="tree">{locale === "en" ? "Tree" : "Árbol"}</option>
          <option value="medicinal">{locale === "en" ? "Medicinal" : "Medicinal"}</option>
          <option value="ornamental">{locale === "en" ? "Ornamental" : "Ornamental"}</option>
          <option value="fungus">{locale === "en" ? "Fungus" : "Hongo"}</option>
        </select>
      </label>
      <label className="block space-y-1 text-sm font-semibold">
        {t("descriptionField")}
        <textarea value={description} onChange={(event) => setDescription(event.target.value)} rows={4} className="w-full rounded-xl border border-border bg-background p-3 font-normal" />
      </label>
      {mode === "edit" && (
        <label className="block space-y-1 text-sm font-semibold">
          {locale === "en" ? "Note for moderators (optional)" : "Nota para moderación (opcional)"}
          <textarea maxLength={2000} value={note} onChange={(event) => setNote(event.target.value)} rows={2} className="w-full rounded-xl border border-border bg-background p-3 font-normal" />
        </label>
      )}
      <ImagePicker bucket="plant-images" allowGallery={false} value={image} onChange={setImage} />
      {error && <p role="alert" className="text-sm font-semibold text-destructive">{error}</p>}
      {message && <p role="status" className="text-sm font-semibold text-primary">{message}</p>}
      <button disabled={pending} className="min-h-11 rounded-full bg-primary px-6 py-2 font-bold text-primary-foreground disabled:opacity-60">
        {pending ? t("sending") : t("send")}
      </button>
    </form>
  );
}
