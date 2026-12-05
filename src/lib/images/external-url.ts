import { lookup as dnsLookup } from "node:dns/promises";
import { isIP } from "node:net";
import { request as httpsRequest, type RequestOptions } from "node:https";
import type { LookupAddress } from "node:dns";
import ipaddr from "ipaddr.js";

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
]);

export class ImageUrlValidationError extends Error {
  constructor(
    message: string,
    readonly code:
      | "invalid_url"
      | "private_address"
      | "dns_failure"
      | "request_failure"
      | "not_an_image"
      | "too_large"
      | "remote_error",
  ) {
    super(message);
    this.name = "ImageUrlValidationError";
  }
}

export interface ImageProbeResult {
  status: number;
  contentType: string | null;
  contentLength: number | null;
  contentRange: string | null;
  body: Uint8Array;
}

type Probe = (
  url: URL,
  addresses: LookupAddress[],
  method: "HEAD" | "GET",
  range: boolean,
) => Promise<ImageProbeResult>;

interface ValidationDependencies {
  resolve?: (hostname: string) => Promise<LookupAddress[]>;
  probe?: Probe;
}

function parsePublicHttpsUrl(value: string) {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new ImageUrlValidationError("Provide a valid image URL.", "invalid_url");
  }

  const hostname = url.hostname.replace(/^\[|\]$/g, "").toLowerCase();
  if (
    url.protocol !== "https:" ||
    url.username ||
    url.password ||
    (url.port && url.port !== "443") ||
    hostname === "localhost" ||
    hostname.endsWith(".localhost") ||
    hostname.endsWith(".local") ||
    hostname.endsWith(".internal")
  ) {
    throw new ImageUrlValidationError(
      "Only public HTTPS image URLs are allowed.",
      "invalid_url",
    );
  }

  return { url, hostname };
}

function assertPublicAddress(address: string) {
  try {
    if (ipaddr.process(address).range() !== "unicast") {
      throw new ImageUrlValidationError(
        "The image host resolves to a private or reserved address.",
        "private_address",
      );
    }
  } catch (error) {
    if (error instanceof ImageUrlValidationError) throw error;
    throw new ImageUrlValidationError("The image host has an invalid IP address.", "private_address");
  }
}

async function resolvePublicAddresses(hostname: string, resolve: ValidationDependencies["resolve"]) {
  let addresses: LookupAddress[];
  const family = isIP(hostname);

  try {
    addresses = family
      ? [{ address: hostname, family }]
      : await (resolve ?? ((host) => dnsLookup(host, { all: true, verbatim: true })))(hostname);
  } catch {
    throw new ImageUrlValidationError("The image host could not be resolved.", "dns_failure");
  }

  if (addresses.length === 0) {
    throw new ImageUrlValidationError("The image host has no public address.", "dns_failure");
  }
  addresses.forEach(({ address }) => assertPublicAddress(address));
  return addresses;
}

function getPinnedLookup(addresses: LookupAddress[]): NonNullable<RequestOptions["lookup"]> {
  return (_hostname, options, callback) => {
    if (options.all) {
      callback(null, addresses);
      return;
    }

    const first = addresses[0];
    if (!first) {
      callback(new Error("No validated address is available."), "", 0);
      return;
    }
    callback(null, first.address, first.family);
  };
}

function probeHttps(
  url: URL,
  addresses: LookupAddress[],
  method: "HEAD" | "GET",
  range: boolean,
): Promise<ImageProbeResult> {
  return new Promise((resolve, reject) => {
    const hostname = url.hostname.replace(/^\[|\]$/g, "");
    const req = httpsRequest(
      {
        protocol: "https:",
        hostname,
        port: 443,
        path: `${url.pathname}${url.search}`,
        method,
        servername: isIP(hostname) ? undefined : hostname,
        lookup: getPinnedLookup(addresses),
        agent: false,
        signal: AbortSignal.timeout(5000),
        headers: {
          "User-Agent": "SiembraLunarImageCheck/1.0",
          ...(range ? { Range: "bytes=0-0" } : {}),
        },
      },
      (response) => {
        const chunks: Buffer[] = [];
        let received = 0;
        const contentLengthHeader = response.headers["content-length"];
        const contentLength =
          typeof contentLengthHeader === "string" ? Number(contentLengthHeader) : null;

        if (contentLength !== null && contentLength > MAX_IMAGE_BYTES) {
          response.destroy();
          reject(new ImageUrlValidationError("The image exceeds the 5 MB limit.", "too_large"));
          return;
        }

        response.on("data", (chunk: Buffer | string) => {
          if (method === "HEAD") return;
          const bytes = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
          received += bytes.length;
          if (received > MAX_IMAGE_BYTES) {
            response.destroy();
            req.destroy(
              new ImageUrlValidationError("The image exceeds the 5 MB limit.", "too_large"),
            );
            return;
          }
          chunks.push(bytes);
        });

        response.on("error", reject);
        response.on("end", () => {
          resolve({
            status: response.statusCode ?? 0,
            contentType: response.headers["content-type"]?.split(";")[0]?.trim().toLowerCase() ?? null,
            contentLength: Number.isFinite(contentLength) ? contentLength : null,
            contentRange: response.headers["content-range"] ?? null,
            body: Buffer.concat(chunks),
          });
        });
        response.resume();
      },
    );

    req.on("error", (error) => {
      if (error instanceof ImageUrlValidationError) reject(error);
      else reject(new ImageUrlValidationError("The image host did not respond safely.", "request_failure"));
    });
    req.end();
  });
}

function validateProbeResult(result: ImageProbeResult) {
  if (result.status < 200 || result.status >= 300) {
    throw new ImageUrlValidationError("The image host returned an error.", "remote_error");
  }
  if (!result.contentType || !ALLOWED_IMAGE_TYPES.has(result.contentType)) {
    throw new ImageUrlValidationError(
      "The URL does not point to a supported image format.",
      "not_an_image",
    );
  }
}

function getTotalSize(result: ImageProbeResult) {
  const rangeTotal = result.contentRange?.match(/\/(\d+)$/);
  if (rangeTotal) return Number(rangeTotal[1]);
  if (result.contentLength !== null) return result.contentLength;
  return result.body.length;
}

export async function validateExternalImageUrl(
  value: string,
  dependencies: ValidationDependencies = {},
) {
  const { url, hostname } = parsePublicHttpsUrl(value);
  const addresses = await resolvePublicAddresses(hostname, dependencies.resolve);
  const probe = dependencies.probe ?? probeHttps;
  let result = await probe(url, addresses, "HEAD", false);

  if (
    result.status === 405 ||
    result.status === 501 ||
    result.contentType === null ||
    (result.contentLength === null && result.contentRange === null)
  ) {
    result = await probe(url, addresses, "GET", true);
  }

  validateProbeResult(result);
  const size = getTotalSize(result);
  if (size > MAX_IMAGE_BYTES) {
    throw new ImageUrlValidationError("The image exceeds the 5 MB limit.", "too_large");
  }

  return { url: url.toString(), contentType: result.contentType, size };
}

export async function downloadExternalImage(
  value: string,
  dependencies: ValidationDependencies = {},
) {
  const { url, hostname } = parsePublicHttpsUrl(value);
  const addresses = await resolvePublicAddresses(hostname, dependencies.resolve);
  const result = await (dependencies.probe ?? probeHttps)(url, addresses, "GET", false);
  validateProbeResult(result);
  const size = getTotalSize(result);
  if (size > MAX_IMAGE_BYTES) {
    throw new ImageUrlValidationError("The image exceeds the 5 MB limit.", "too_large");
  }
  if (result.body.length === 0) {
    throw new ImageUrlValidationError("The image download was empty.", "remote_error");
  }

  return { ...result, size, url: url.toString() };
}
