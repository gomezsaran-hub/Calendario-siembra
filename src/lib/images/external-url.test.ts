import { describe, expect, it } from "vitest";
import {
  MAX_IMAGE_BYTES,
  validateExternalImageUrl,
  type ImageProbeResult,
} from "./external-url";

function imageResponse(overrides: Partial<ImageProbeResult> = {}): ImageProbeResult {
  return {
    status: 200,
    contentType: "image/png",
    contentLength: 1024,
    contentRange: null,
    body: new Uint8Array(),
    ...overrides,
  };
}

describe("validateExternalImageUrl", () => {
  it("rejects non-HTTPS URLs before making a request", async () => {
    await expect(validateExternalImageUrl("http://images.example.com/photo.png")).rejects.toMatchObject({
      code: "invalid_url",
    });
  });

  it("rejects localhost and private IP addresses", async () => {
    await expect(validateExternalImageUrl("https://localhost/photo.png")).rejects.toMatchObject({
      code: "invalid_url",
    });
    await expect(validateExternalImageUrl("https://192.168.1.20/photo.png")).rejects.toMatchObject({
      code: "private_address",
    });
  });

  it("rejects DNS names resolving to private addresses", async () => {
    await expect(
      validateExternalImageUrl("https://image.example/photo.png", {
        resolve: async () => [{ address: "10.0.0.8", family: 4 }],
      }),
    ).rejects.toMatchObject({ code: "private_address" });
  });

  it("rejects non-image content types", async () => {
    await expect(
      validateExternalImageUrl("https://image.example/file", {
        resolve: async () => [{ address: "93.184.216.34", family: 4 }],
        probe: async () => imageResponse({ contentType: "text/html" }),
      }),
    ).rejects.toMatchObject({ code: "not_an_image" });
  });

  it("rejects images larger than 5 MB", async () => {
    await expect(
      validateExternalImageUrl("https://image.example/large.png", {
        resolve: async () => [{ address: "93.184.216.34", family: 4 }],
        probe: async () => imageResponse({ contentLength: MAX_IMAGE_BYTES + 1 }),
      }),
    ).rejects.toMatchObject({ code: "too_large" });
  });
});
