import { defaultCache } from "@serwist/next/worker";
import type { PrecacheEntry, SerwistGlobalConfig } from "serwist";
import { ExpirationPlugin, NetworkFirst, NetworkOnly, Serwist } from "serwist";

interface ServiceWorkerActivationEvent extends Event {
  waitUntil(promise: Promise<unknown>): void;
}

declare global {
  interface WorkerGlobalScope extends SerwistGlobalConfig {
    __SW_MANIFEST: (PrecacheEntry | string)[] | undefined;
    addEventListener(
      type: "activate",
      listener: (event: ServiceWorkerActivationEvent) => void,
    ): void;
  }
}

declare const self: WorkerGlobalScope;

const pageCacheName = "siembra-lunar-pages-v2";

const serwist = new Serwist({
  precacheEntries: self.__SW_MANIFEST,
  skipWaiting: true,
  clientsClaim: true,
  navigationPreload: true,
  cacheId: "siembra-lunar-v2",
  precacheOptions: { cleanupOutdatedCaches: true },
  runtimeCaching: [
    {
      matcher: ({ request, sameOrigin }) => sameOrigin && request.mode === "navigate",
      handler: new NetworkFirst({
        cacheName: pageCacheName,
        networkTimeoutSeconds: 5,
        plugins: [
          new ExpirationPlugin({
            maxEntries: 64,
            maxAgeSeconds: 24 * 60 * 60,
          }),
        ],
      }),
    },
    {
      matcher: ({ request, sameOrigin }) => sameOrigin && request.headers.get("RSC") === "1",
      handler: new NetworkOnly(),
    },
    ...defaultCache,
  ],
  fallbacks: {
    entries: [
      {
        url: "/es/offline",
        matcher({ request }) {
          return request.destination === "document";
        },
      },
    ],
  },
});

const legacyPageCacheNames = new Set([
  "pages",
  "pages-rsc",
  "pages-rsc-prefetch",
  "others",
]);

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) =>
      Promise.all(
        cacheNames
          .filter(
            (cacheName) =>
              legacyPageCacheNames.has(cacheName) ||
              (cacheName.startsWith("siembra-lunar-pages-") &&
                cacheName !== pageCacheName),
          )
          .map((cacheName) => caches.delete(cacheName)),
      ),
    ),
  );
});

serwist.addEventListeners();
