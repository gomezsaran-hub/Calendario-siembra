import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import {
  downloadExternalImage,
  ImageUrlValidationError,
  validateExternalImageUrl,
} from "@/lib/images/external-url";

export const runtime = "nodejs";

const requestSchema = z.object({
  action: z.enum(["validate", "copy"]),
  url: z.string().url(),
  bucket: z.enum(["avatars", "experience-photos", "plant-images"]).optional(),
  licenseConfirmed: z.boolean(),
});

function getImageExtension(contentType: string | null) {
  switch (contentType) {
    case "image/jpeg": return "jpg";
    case "image/png": return "png";
    case "image/webp": return "webp";
    case "image/avif": return "avif";
    default: return null;
  }
}

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  const parsed = requestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid request." }, { status: 400 });
  }

  const input = parsed.data;
  if (!input.licenseConfirmed) {
    return NextResponse.json(
      { error: "Confirm that you have the right to use this image." },
      { status: 400 },
    );
  }
  if (input.action === "copy" && !input.bucket) {
    return NextResponse.json({ error: "Choose a destination bucket." }, { status: 400 });
  }

  const supabase = await createClient();
  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError || !authData.user) {
    return NextResponse.json({ error: "Sign in before validating or saving an image." }, { status: 401 });
  }

  try {
    if (input.action === "validate") {
      const image = await validateExternalImageUrl(input.url);
      return NextResponse.json({
        valid: true,
        contentType: image.contentType,
        size: image.size,
      });
    }

    const image = await downloadExternalImage(input.url);
    const extension = getImageExtension(image.contentType);
    if (!image.contentType || !extension) {
      return NextResponse.json({ error: "Unsupported image format." }, { status: 415 });
    }

    const path = `${authData.user.id}/${crypto.randomUUID()}.${extension}`;
    const bucket = input.bucket;
    if (!bucket) {
      return NextResponse.json({ error: "Choose a destination bucket." }, { status: 400 });
    }
    const admin = createAdminClient();
    const { error: uploadError } = await admin.storage.from(bucket).upload(path, image.body, {
      contentType: image.contentType,
      cacheControl: "31536000",
      upsert: false,
    });

    if (uploadError) {
      console.error("External image storage upload failed:", uploadError.message);
      return NextResponse.json({ error: "Could not save the image to storage." }, { status: 502 });
    }

    const { data } = admin.storage.from(bucket).getPublicUrl(path);
    return NextResponse.json({
      url: data.publicUrl,
      source: "upload",
      attribution: null,
    });
  } catch (error) {
    if (error instanceof ImageUrlValidationError) {
      const status = error.code === "request_failure" || error.code === "dns_failure" ? 502 : 400;
      return NextResponse.json({ error: error.message, code: error.code }, { status });
    }
    throw error;
  }
}
