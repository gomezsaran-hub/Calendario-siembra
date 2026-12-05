"use client";

import imageCompression from "browser-image-compression";
import Image from "next/image";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { ImageSource } from "@/types/database";

export type ImageBucket = "avatars" | "experience-photos" | "plant-images";
export type ImageSelectionSource = ImageSource | "gallery";

export interface ImageSelection {
  url: string;
  source: ImageSelectionSource;
  attribution: string | null;
  altText: string | null;
}

interface ImagePickerProps {
  bucket: ImageBucket;
  value?: ImageSelection | null;
  allowGallery?: boolean;
  onChange: (selection: ImageSelection | null) => void;
}

const acceptedTypes = new Set(["image/jpeg", "image/png", "image/webp", "image/avif"]);
const maxBytes = 5 * 1024 * 1024;

export function ImagePicker({
  bucket,
  value,
  allowGallery = true,
  onChange,
}: ImagePickerProps) {
  const [tab, setTab] = useState<"upload" | "web" | "gallery">("upload");
  const [url, setUrl] = useState("");
  const [altText, setAltText] = useState("");
  const [attribution, setAttribution] = useState("");
  const [licenseConfirmed, setLicenseConfirmed] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [gallery, setGallery] = useState<Array<{ slug: string; name: string; asset_url: string }>>([]);

  async function uploadFile(file: File) {
    setError(null);
    setMessage(null);
    if (!acceptedTypes.has(file.type)) {
      setError("Usa una imagen JPG, PNG, WebP o AVIF.");
      return;
    }
    if (file.size > maxBytes) {
      setError("La imagen debe pesar 5 MB o menos.");
      return;
    }

    setProgress(5);
    try {
      const compressed = await imageCompression(file, {
        maxSizeMB: 1,
        maxWidthOrHeight: 1600,
        useWebWorker: true,
        fileType: file.type,
        onProgress: (percent) => setProgress(Math.min(65, Math.round(percent * 0.65))),
      });
      if (compressed.size > maxBytes) {
        throw new Error("La imagen optimizada supera el límite de 5 MB.");
      }

      const client = createClient();
      const { data: authData, error: authError } = await client.auth.getUser();
      if (authError) throw authError;
      if (!authData.user) throw new Error("Inicia sesión antes de subir una imagen.");

      setProgress(75);
      const extension = file.type.split("/")[1]?.replace("jpeg", "jpg") ?? "img";
      const path = `${authData.user.id}/${crypto.randomUUID()}.${extension}`;
      const { error: uploadError } = await client.storage.from(bucket).upload(path, compressed, {
        contentType: compressed.type,
        cacheControl: "3600",
        upsert: false,
      });
      if (uploadError) throw uploadError;

      const { data } = client.storage.from(bucket).getPublicUrl(path);
      setProgress(100);
      onChange({
        url: data.publicUrl,
        source: "upload",
        attribution: attribution.trim() || null,
        altText: altText.trim() || null,
      });
      setMessage("Imagen subida y lista para guardar.");
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "No se pudo subir la imagen.");
    } finally {
      window.setTimeout(() => setProgress(null), 1200);
    }
  }

  async function validateUrl() {
    setError(null);
    setMessage(null);
    if (!licenseConfirmed) {
      setError("Confirma que tienes derecho a usar esta imagen o que es de libre uso.");
      return;
    }

    try {
      const contentType = await checkExternalUrl();
      setMessage(`Enlace válido (${contentType}). Puedes guardar una copia o enlazarlo.`);
    } catch (validationError) {
      setError(validationError instanceof Error ? validationError.message : "No se pudo validar el enlace.");
    }
  }

  async function checkExternalUrl() {
    const response = await fetch("/api/images/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "validate", url, licenseConfirmed }),
    });
    const result = (await response.json()) as { error?: string; contentType?: string };
    if (!response.ok) throw new Error(result.error ?? "No se pudo validar el enlace.");
    if (!result.contentType) throw new Error("El servidor no confirmó el tipo de imagen.");
    return result.contentType;
  }

  async function saveExternalCopy() {
    setError(null);
    setMessage(null);
    if (!licenseConfirmed) {
      setError("Confirma que tienes derecho a usar esta imagen o que es de libre uso.");
      return;
    }

    try {
      setProgress(25);
      const response = await fetch("/api/images/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "copy", url, bucket, licenseConfirmed }),
      });
      const result = (await response.json()) as { error?: string; url?: string };
      if (!response.ok || !result.url) throw new Error(result.error ?? "No se pudo guardar la copia.");
      setProgress(100);
      onChange({
        url: result.url,
        source: "upload",
        attribution: attribution.trim() || null,
        altText: altText.trim() || null,
      });
      setMessage("Copia guardada en Siembra Lunar.");
    } catch (copyError) {
      setError(copyError instanceof Error ? copyError.message : "No se pudo guardar la copia.");
    } finally {
      window.setTimeout(() => setProgress(null), 1200);
    }
  }

  async function useExternalLink() {
    if (!licenseConfirmed) {
      setError("Confirma que tienes derecho a usar esta imagen o que es de libre uso.");
      return;
    }
    setError(null);
    setMessage(null);
    try {
      const contentType = await checkExternalUrl();
      const parsed = new URL(url);
      onChange({
        url: parsed.toString(),
        source: "external",
        attribution: attribution.trim() || null,
        altText: altText.trim() || null,
      });
      setMessage(`Enlace guardado (${contentType}). Puede dejar de estar disponible si cambia el sitio de origen.`);
    } catch (linkError) {
      setError(linkError instanceof Error ? linkError.message : "Introduce una URL HTTPS válida.");
    }
  }

  async function loadGallery() {
    setTab("gallery");
    setError(null);
    try {
      const client = createClient();
      const { data, error: galleryError } = await client
        .from("avatar_gallery")
        .select("slug, name, asset_url")
        .eq("status", "approved")
        .order("name");
      if (galleryError) throw galleryError;
      setGallery(data ?? []);
    } catch (galleryError) {
      setError(galleryError instanceof Error ? galleryError.message : "No se pudo cargar la galería.");
    }
  }

  const tabs = [
    { id: "upload", label: "Subir imagen" },
    { id: "web", label: "Enlace web" },
    ...(allowGallery ? [{ id: "gallery" as const, label: "Avatar de planta" }] : []),
  ] as const;

  return (
    <section className="space-y-4 rounded-2xl border border-border bg-card p-4 text-card-foreground">
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Origen de imagen">
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            onClick={() => (item.id === "gallery" ? void loadGallery() : setTab(item.id))}
            className={`rounded-full px-3 py-2 text-sm font-semibold transition ${
              tab === item.id ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === "upload" && (
        <label
          className="flex min-h-32 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-border bg-background p-5 text-center transition hover:border-primary"
          onDragOver={(event) => event.preventDefault()}
          onDrop={(event) => {
            event.preventDefault();
            const file = event.dataTransfer.files[0];
            if (file) void uploadFile(file);
          }}
        >
          <span className="font-semibold">Arrastra una imagen o selecciona un archivo</span>
          <span className="mt-1 text-sm text-muted-foreground">JPG, PNG, WebP o AVIF · máximo 5 MB</span>
          <input
            className="sr-only"
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void uploadFile(file);
              event.target.value = "";
            }}
          />
          <span className="mt-3 rounded-full bg-primary px-4 py-2 text-sm font-bold text-primary-foreground">
            Elegir archivo
          </span>
        </label>
      )}
      {tab === "upload" && (
        <label className="inline-flex cursor-pointer items-center rounded-full border border-border px-4 py-2 text-sm font-semibold">
          Tomar una foto
          <input
            className="sr-only"
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif"
            capture="environment"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void uploadFile(file);
              event.target.value = "";
            }}
          />
        </label>
      )}

      {tab === "web" && (
        <div className="space-y-3">
          <label className="block space-y-1 text-sm font-semibold">
            Enlace HTTPS de la imagen
            <input
              type="url"
              value={url}
              onChange={(event) => setUrl(event.target.value)}
              placeholder="https://ejemplo.org/imagen.jpg"
              className="h-11 w-full rounded-xl border border-border bg-background px-3 font-normal"
            />
          </label>
          <label className="block space-y-1 text-sm font-semibold">
            Crédito o fuente (opcional)
            <input
              value={attribution}
              onChange={(event) => setAttribution(event.target.value)}
              maxLength={500}
              className="h-11 w-full rounded-xl border border-border bg-background px-3 font-normal"
            />
          </label>
          <label className="flex items-start gap-2 text-sm">
            <input
              type="checkbox"
              checked={licenseConfirmed}
              onChange={(event) => setLicenseConfirmed(event.target.checked)}
              className="mt-1 accent-primary"
            />
            <span>Tengo derecho a usar esta imagen o es de libre uso.</span>
          </label>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => void validateUrl()} className="rounded-full border border-border px-4 py-2 text-sm font-semibold">
              Validar enlace
            </button>
            <button type="button" onClick={() => void saveExternalCopy()} className="rounded-full bg-primary px-4 py-2 text-sm font-bold text-primary-foreground">
              Guardar una copia
            </button>
            <button type="button" onClick={useExternalLink} className="rounded-full border border-border px-4 py-2 text-sm font-semibold">
              Solo enlazar
            </button>
          </div>
          <p className="text-xs text-muted-foreground">
            Guardar una copia evita enlaces rotos y reduce el rastreo de terceros. Los enlaces externos pueden desaparecer.
          </p>
        </div>
      )}

      {tab === "gallery" && (
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
          {gallery.map((avatar) => (
            <button
              key={avatar.slug}
              type="button"
              onClick={() => onChange({ url: avatar.asset_url, source: "gallery", attribution: null, altText: avatar.name })}
              className="rounded-xl border border-border p-2 text-center text-xs hover:border-primary"
            >
              <Image src={avatar.asset_url} alt="" width={64} height={64} className="mx-auto rounded-lg" unoptimized />
              <span>{avatar.name}</span>
            </button>
          ))}
          {gallery.length === 0 && <p className="col-span-full text-sm text-muted-foreground">No hay avatares disponibles.</p>}
        </div>
      )}

      <label className="block space-y-1 text-sm font-semibold">
        Texto alternativo (opcional)
        <input
          value={altText}
          onChange={(event) => setAltText(event.target.value)}
          maxLength={500}
          placeholder="Describe brevemente la imagen"
          className="h-11 w-full rounded-xl border border-border bg-background px-3 font-normal"
        />
      </label>

      {progress !== null && (
        <progress aria-label="Progreso de imagen" className="h-2 w-full accent-primary" value={progress} max={100} />
      )}
      {error && <p role="alert" className="text-sm font-medium text-red-700">{error}</p>}
      {message && <p role="status" className="text-sm font-medium text-primary">{message}</p>}
      {value && (
        <div className="flex items-start gap-3 rounded-xl bg-muted p-3">
          <div>
            <Image src={value.url} alt={value.altText ?? "Vista previa de imagen"} width={80} height={80} className="size-20 rounded-lg object-cover" unoptimized />
            {value.attribution && <p className="mt-1 max-w-24 text-xs text-muted-foreground">{value.attribution}</p>}
          </div>
          <div className="min-w-0 flex-1 text-sm">
            <p className="truncate font-semibold">{value.source === "external" ? "Enlace externo" : value.source === "gallery" ? "Avatar de la galería" : "Imagen lista"}</p>
          </div>
          <button type="button" onClick={() => onChange(null)} className="rounded-full border border-border px-3 py-1 text-xs font-semibold">
            Quitar
          </button>
        </div>
      )}
    </section>
  );
}
