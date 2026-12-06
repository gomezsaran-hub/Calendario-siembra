"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { ImagePicker, type ImageSelection } from "@/components/image-picker";
import { Link } from "@/i18n/navigation";
import { MoonPhase } from "@/components/moon-phase";
import { experienceSchema } from "@/lib/community";
import { getMoonPhase } from "@/lib/moon";
import { createClient } from "@/lib/supabase/client";
import type { ExperienceRow, MediaRow, PlantRow } from "@/types/database";

export type EditableExperience = Pick<
  ExperienceRow,
  | "id"
  | "plant_id"
  | "title"
  | "body"
  | "sown_at"
  | "result"
  | "tips"
  | "country_code"
  | "region"
> & {
  plant_name: string;
  media: Pick<MediaRow, "url" | "source" | "alt_text" | "attribution">[];
};

export function ExperienceForm({
  initialPlantId = "",
  initialSownAt = "",
  initialCountryCode = "",
  initialRegion = "",
  initialExperience,
  onCancel,
  onSaved,
}: {
  initialPlantId?: string;
  initialSownAt?: string;
  initialCountryCode?: string;
  initialRegion?: string;
  initialExperience?: EditableExperience;
  onCancel?: () => void;
  onSaved?: (id: string) => void;
} = {}) {
  const t = useTranslations("experienceForm");
  const tFeed = useTranslations("communityFeed");
  const router = useRouter();
  const [plants, setPlants] = useState<Pick<PlantRow, "id" | "common_name" | "scientific_name">[]>([]);
  const [photos, setPhotos] = useState<Array<ImageSelection | null>>(() => [
    ...(initialExperience?.media.map((photo) => ({
      url: photo.url,
      source: photo.source,
      altText: photo.alt_text,
      attribution: photo.attribution,
    })) ?? []),
    ...Array.from({ length: Math.max(0, 6 - (initialExperience?.media.length ?? 0)) }, () => null),
  ]);
  const [plantId, setPlantId] = useState(initialExperience?.plant_id ?? initialPlantId);
  const [plantSearch, setPlantSearch] = useState(initialExperience?.plant_name ?? "");
  const [title, setTitle] = useState(initialExperience?.title ?? "");
  const [body, setBody] = useState(initialExperience?.body ?? "");
  const [sownAt, setSownAt] = useState(initialExperience?.sown_at ?? initialSownAt);
  const [result, setResult] = useState<ExperienceRow["result"]>(initialExperience?.result ?? "success");
  const [tips, setTips] = useState(initialExperience?.tips ?? "");
  const [countryCode, setCountryCode] = useState(
    initialExperience?.country_code ?? initialCountryCode,
  );
  const [region, setRegion] = useState(initialExperience?.region ?? initialRegion);
  const [showPreview, setShowPreview] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function loadPlants() {
      try {
        const { data, error: plantsError } = await createClient()
          .from("plants")
          .select("id, common_name, scientific_name")
          .eq("status", "approved")
          .order("common_name");
        if (plantsError) throw plantsError;
        if (active) setPlants(data ?? []);
      } catch (loadError) {
        console.error("Approved plants could not be loaded:", loadError);
        if (active) {
          setError(t("loadPlantsError"));
        }
      }
    }

    void loadPlants();
    return () => {
      active = false;
    };
  }, [t]);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);
    setMessage(null);
    const parsed = experienceSchema.safeParse({
      experienceId: initialExperience?.id,
      plantId,
      title,
      body,
      sownAt,
      result,
      tips: tips.trim() || null,
      countryCode: countryCode.trim().toUpperCase() || null,
      region: region.trim() || null,
      media: photos.filter((photo): photo is ImageSelection => photo !== null),
    });
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      setError(issue?.path.includes("sownAt") ? t("invalidDate") : t("invalid"));
      setPending(false);
      return;
    }
    if (!plants.some((plant) => plant.id === parsed.data.plantId)) {
      setError(t("invalidPlant"));
      setPending(false);
      return;
    }

    try {
      const response = await fetch(
        initialExperience
          ? `/api/community/experiences/${initialExperience.id}`
          : "/api/community/experiences",
        {
          method: initialExperience ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(parsed.data),
        },
      );
      const responseBody = (await response.json()) as { id?: string; error?: string };
      if (!response.ok || !responseBody.id) {
        if (responseBody.error === "rate_limit") {
          setError(t("rateLimit"));
          return;
        }
        if (response.status === 401) {
          setError(t("saveError"));
          return;
        }
        throw new Error(responseBody.error ?? "save_failed");
      }

      if (initialExperience) {
        setMessage(t("updatedPending"));
        onSaved?.(responseBody.id);
        router.refresh();
      } else {
        router.push(`/comunidad/${responseBody.id}`);
      }
    } catch (submitError) {
      console.error("Experience form submission failed:", submitError);
      setError(t("saveError"));
    } finally {
      setPending(false);
    }
  }

  const selectedMoon = sownAt ? getMoonPhase(new Date(`${sownAt}T12:00:00Z`)) : null;
  const selectedPlantName =
    plants.find((plant) => plant.id === plantId)?.common_name ??
    initialExperience?.plant_name ??
    "";

  return (
    <form onSubmit={submit} className="space-y-5 rounded-3xl border border-border bg-card p-5 sm:p-6">
      <label className="block space-y-1 text-sm font-semibold">
        {t("plant")}
        <input
          required
          list="approved-community-plants"
          value={plantSearch}
          onChange={(event) => {
            const value = event.target.value;
            setPlantSearch(value);
            const selected = plants.find(
              (plant) =>
                plant.common_name === value ||
                `${plant.common_name} — ${plant.scientific_name ?? ""}`.trim() === value,
            );
            setPlantId(selected?.id ?? "");
          }}
          placeholder={t("choosePlant")}
          className="h-11 w-full rounded-xl border border-border bg-background px-3 font-normal"
        />
        <datalist id="approved-community-plants">
          {plants.map((plant) => (
            <option
              key={plant.id}
              value={`${plant.common_name}${plant.scientific_name ? ` — ${plant.scientific_name}` : ""}`}
            />
          ))}
        </datalist>
      </label>
      <label className="block space-y-1 text-sm font-semibold">
        {t("title")}
        <input
          required
          minLength={3}
          maxLength={160}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          className="h-11 w-full rounded-xl border border-border bg-background px-3 font-normal"
        />
      </label>
      <label className="block space-y-1 text-sm font-semibold">
        {t("story")}
        <textarea
          required
          maxLength={10000}
          rows={6}
          value={body}
          onChange={(event) => setBody(event.target.value)}
          className="w-full rounded-xl border border-border bg-background p-3 font-normal"
        />
      </label>
      <label className="block space-y-1 text-sm font-semibold">
        {t("sownAt")}
        <input
          required
          type="date"
          max={new Date().toISOString().slice(0, 10)}
          value={sownAt}
          onChange={(event) => setSownAt(event.target.value)}
          className="h-11 w-full rounded-xl border border-border bg-background px-3 font-normal"
        />
      </label>
      <label className="block space-y-1 text-sm font-semibold">
        {t("result")}
        <select
          value={result}
          onChange={(event) => setResult(event.target.value as ExperienceRow["result"])}
          className="h-11 w-full rounded-xl border border-border bg-background px-3"
        >
          <option value="success">{tFeed("results.success")}</option>
          <option value="average">{tFeed("results.average")}</option>
          <option value="failure">{tFeed("results.failure")}</option>
        </select>
      </label>
      <label className="block space-y-1 text-sm font-semibold">
        {t("tips")}
        <textarea
          maxLength={2000}
          rows={3}
          value={tips}
          onChange={(event) => setTips(event.target.value)}
          className="w-full rounded-xl border border-border bg-background p-3 font-normal"
        />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block space-y-1 text-sm font-semibold">
          {t("country")}
          <input
            maxLength={2}
            pattern="[A-Za-z]{2}"
            value={countryCode}
            onChange={(event) => setCountryCode(event.target.value.toUpperCase())}
            className="h-11 w-full rounded-xl border border-border bg-background px-3 font-normal uppercase"
          />
        </label>
        <label className="block space-y-1 text-sm font-semibold">
          {t("region")}
          <input
            maxLength={120}
            value={region}
            onChange={(event) => setRegion(event.target.value)}
            className="h-11 w-full rounded-xl border border-border bg-background px-3 font-normal"
          />
        </label>
      </div>
      {selectedMoon && (
        <div className="flex items-center gap-3 rounded-2xl bg-accent/70 p-4" aria-live="polite">
          <MoonPhase
            phase={selectedMoon.phase}
            label={tFeed(`phases.${selectedMoon.name}`)}
            size="small"
          />
          <div>
            <p className="text-sm font-bold">{t("moonPreview")}</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {t("moonLabel")}: {tFeed(`phases.${selectedMoon.name}`)} · {selectedMoon.illumination}%
            </p>
          </div>
        </div>
      )}
      <fieldset className="space-y-3">
        <legend className="text-sm font-semibold">{t("photos")}</legend>
        <p className="text-xs text-muted-foreground">{t("licenseReminder")}</p>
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
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          aria-expanded={showPreview}
          onClick={() => setShowPreview((current) => !current)}
          className="rounded-full border border-border px-4 py-2 text-sm font-semibold"
        >
          {showPreview ? t("hidePreview") : t("showPreview")}
        </button>
        <Link href="/normas" target="_blank" className="text-sm font-semibold text-primary underline">
          {t("communityRules")}
        </Link>
      </div>
      {showPreview && (
        <section className="rounded-2xl border border-border bg-background p-4" aria-label={t("preview")}>
          <p className="text-xs font-bold uppercase tracking-wide text-primary">{t("preview")}</p>
          <h2 className="mt-2 font-serif text-2xl font-bold">{title || t("createTitle")}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{selectedPlantName}</p>
          <p className="mt-3 whitespace-pre-wrap text-sm">{body}</p>
          {selectedMoon && (
            <p className="mt-3 text-xs text-muted-foreground">
              {t("moonLabel")}: {tFeed(`phases.${selectedMoon.name}`)} · {selectedMoon.illumination}%
            </p>
          )}
        </section>
      )}
      {error && <p role="alert" className="text-sm font-semibold text-red-700">{error}</p>}
      {message && <p role="status" className="text-sm font-semibold text-primary">{message}</p>}
      <div className="flex flex-wrap gap-3">
        <button
          disabled={pending || plants.length === 0}
          className="min-h-11 rounded-full bg-primary px-6 font-bold text-primary-foreground disabled:opacity-60"
        >
          {pending ? t("sending") : initialExperience ? t("save") : t("submit")}
        </button>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="min-h-11 rounded-full border border-border px-6 font-semibold"
          >
            {t("cancel")}
          </button>
        )}
      </div>
    </form>
  );
}
