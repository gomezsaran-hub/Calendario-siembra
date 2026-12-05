import { rm } from "node:fs/promises";

await rm(new URL("../public/sw.js", import.meta.url), { force: true });
