import type { PrecacheEntry, SerwistGlobalConfig } from "serwist";
import {
  CacheFirst,
  ExpirationPlugin,
  NetworkFirst,
  NetworkOnly,
  Serwist,
} from "serwist";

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

const pageCacheName = "siembra-lunar-pages-v3";
const weatherCacheName = "siembra-lunar-weather-v1";

const serwist = new Serwist({
  precacheEntries: self.__SW_MANIFEST,
  skipWaiting: true,
  clientsClaim: true,
  navigationPreload: true,
  cacheId: "siembra-lunar-v3",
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
      matcher: ({ sameOrigin, url: { pathname } }) =>
        sameOrigin && pathname === "/api/weather",
      method: "GET",
      handler: new NetworkFirst({
        cacheName: weatherCacheName,
        networkTimeoutSeconds: 5,
        plugins: [
          new ExpirationPlugin({
            maxEntries: 16,
            maxAgeSeconds: 10 * 60,
          }),
        ],
      }),
    },
    {
      matcher: ({ request, sameOrigin }) => sameOrigin && request.headers.get("RSC") === "1",
      handler: new NetworkOnly(),
    },
    {
      matcher: ({ sameOrigin, url: { pathname } }) =>
        sameOrigin &&
        pathname.startsWith("/api/"),
      method: "GET",
      handler: new NetworkOnly(),
    },
    {
      matcher: ({ sameOrigin, url: { pathname } }) =>
        sameOrigin &&
        (pathname.startsWith("/_next/static/") ||
          /^\/avatars\/.*\.(?:svg|png|jpe?g|webp|avif)$/i.test(pathname)),
      handler: new CacheFirst({
        cacheName: "siembra-lunar-static-v1",
        plugins: [
          new ExpirationPlugin({
            maxEntries: 128,
            maxAgeSeconds: 30 * 24 * 60 * 60,
          }),
        ],
      }),
    },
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

const legacyCacheNames = new Set([
  "google-fonts-webfonts",
  "google-fonts-stylesheets",
  "static-font-assets",
  "static-image-assets",
  "next-static-js-assets",
  "next-image",
  "static-audio-assets",
  "static-video-assets",
  "static-js-assets",
  "static-style-assets",
  "next-data",
  "static-data-assets",
  "pages",
  "pages-rsc",
  "pages-rsc-prefetch",
  "others",
  "apis",
  "cross-origin",
]);

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) =>
      Promise.all(
        cacheNames
          .filter(
            (cacheName) =>
              legacyCacheNames.has(cacheName) ||
              (cacheName.startsWith("siembra-lunar-pages-") &&
                cacheName !== pageCacheName),
          )
          .map((cacheName) => caches.delete(cacheName)),
      ),
    ),
  );
});

serwist.addEventListeners();
