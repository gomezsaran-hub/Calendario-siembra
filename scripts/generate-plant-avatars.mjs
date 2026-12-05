import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const plants = [
  ["tomato", "fruit"], ["corn", "leaf"], ["potato", "root"], ["cassava", "root"],
  ["bean", "leaf"], ["lettuce", "leaf"], ["carrot", "root"], ["onion", "root"],
  ["chili", "fruit"], ["garlic", "root"], ["pumpkin", "fruit"], ["cucumber", "fruit"],
  ["eggplant", "fruit"], ["broccoli", "leaf"], ["spinach", "leaf"], ["cabbage", "leaf"],
  ["celery", "leaf"], ["radish", "root"], ["beet", "root"], ["strawberry", "fruit"],
  ["banana", "fruit"], ["coffee", "fruit"], ["cacao", "fruit"], ["avocado", "fruit"],
  ["orange", "fruit"], ["apple", "fruit"], ["papaya", "fruit"], ["pineapple", "fruit"],
  ["watermelon", "fruit"], ["grape", "fruit"], ["blueberry", "fruit"], ["mango", "fruit"],
  ["basil", "leaf"], ["mint", "leaf"], ["cilantro", "leaf"], ["parsley", "leaf"],
  ["rosemary", "leaf"], ["thyme", "leaf"], ["oregano", "leaf"], ["dill", "leaf"],
  ["chamomile", "flower"], ["sunflower", "flower"], ["lavender", "flower"],
  ["calendula", "flower"], ["nasturtium", "flower"], ["olive", "tree"],
  ["aloe", "cactus"], ["ginger", "root"], ["turmeric", "root"], ["mushroom", "mushroom"],
];

const palette = [
  ["#f3d9b1", "#bd6248"], ["#d9e8c1", "#4d8757"], ["#e7d8f1", "#805e9c"],
  ["#d5e8ee", "#468194"], ["#f0dfc8", "#a16b37"], ["#f3d5d8", "#b94f63"],
  ["#dce9d0", "#6a963f"], ["#e4e0c7", "#8c8842"],
];

function artwork(kind, accent, highlight) {
  if (kind === "flower") {
    return `<path d="M80 80v55" stroke="${accent}" stroke-width="8" stroke-linecap="round"/><path d="M80 118c-20-20-32-14-36-8 9 19 23 22 36 17m0-14c18-21 31-15 36-9-9 19-22 22-36 17" fill="${highlight}"/>${[0, 1, 2, 3, 4, 5].map((n) => `<ellipse cx="80" cy="50" rx="13" ry="25" fill="${accent}" transform="rotate(${n * 60} 80 64)"/>`).join("")}<circle cx="80" cy="64" r="13" fill="${highlight}"/>`;
  }
  if (kind === "fruit") {
    return `<path d="M80 55c-27-15-49 7-43 38 5 26 20 39 43 40 23-1 38-14 43-40 6-31-16-53-43-38Z" fill="${accent}"/><path d="M80 56c0-17 8-27 21-31" fill="none" stroke="#527b49" stroke-width="8" stroke-linecap="round"/><path d="M88 31c18-12 30-7 32 2-8 12-20 13-32 8" fill="#6d9d5a"/><ellipse cx="64" cy="77" rx="7" ry="14" fill="${highlight}" opacity=".72"/>`;
  }
  if (kind === "root") {
    return `<path d="M80 57c-6 28-17 45-12 73 4 14 20 14 24 0 5-28-6-45-12-73Z" fill="${accent}"/><path d="M80 64c-4-25-20-31-29-28 1 17 10 27 29 34m0-8c4-25 20-31 29-28-1 17-10 27-29 34" fill="${highlight}"/><path d="M80 71v49" stroke="${highlight}" stroke-width="4" opacity=".8"/>`;
  }
  if (kind === "tree") {
    return `<path d="M80 76v57m0-28-19-20m19 13 19-22" stroke="#805e42" stroke-width="11" stroke-linecap="round"/><circle cx="58" cy="57" r="25" fill="${accent}"/><circle cx="101" cy="55" r="27" fill="${highlight}"/><circle cx="80" cy="42" r="28" fill="${accent}"/>`;
  }
  if (kind === "cactus") {
    return `<path d="M80 43v90m0-57c-22-20-37-8-34 11v9m34-2c22-20 37-8 34 11v9" fill="none" stroke="${accent}" stroke-width="17" stroke-linecap="round"/><path d="M80 54v10m0 22v10m0 22v8m-22-37 8 6m-8 14 8 3m46-23-8 6m8 14-8 3" stroke="${highlight}" stroke-width="4" stroke-linecap="round"/>`;
  }
  if (kind === "mushroom") {
    return `<path d="M68 85h24l8 49H60l8-49Z" fill="#f3e7d4"/><path d="M28 82c3-29 24-48 52-48s49 19 52 48H28Z" fill="${accent}"/><circle cx="57" cy="64" r="6" fill="${highlight}"/><circle cx="90" cy="53" r="5" fill="${highlight}"/><circle cx="108" cy="72" r="4" fill="${highlight}"/>`;
  }
  return `<path d="M80 133V61" stroke="#56824d" stroke-width="8" stroke-linecap="round"/><path d="M78 104c-31-1-44-20-37-39 21-1 37 11 42 32m-3-15c2-28 20-41 39-35 2 21-11 38-37 42m-5 34c-23-4-31-18-26-31 17 0 29 8 33 23m2-18c4-21 17-29 31-25 1 16-9 29-30 32" fill="${accent}"/><path d="M77 98c-16-17-24-20-33-20m34 5c12-17 22-23 34-24m-31 50c-12-9-19-12-29-11m30-2c10-9 17-13 28-13" fill="none" stroke="${highlight}" stroke-width="4" stroke-linecap="round"/>`;
}

const outputDirectory = resolve("public/avatars");
await mkdir(outputDirectory, { recursive: true });

for (const [index, [slug, kind]] of plants.entries()) {
  const [background, accent] = palette[index % palette.length];
  const highlight = palette[(index + 3) % palette.length][1];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160" role="img" aria-labelledby="title"><title id="title">${slug.replaceAll("-", " ")} plant avatar</title><rect width="160" height="160" rx="42" fill="${background}"/><circle cx="80" cy="80" r="59" fill="#ffffff" opacity=".22"/>${artwork(kind, accent, highlight)}</svg>`;
  await writeFile(resolve(outputDirectory, `${slug}.svg`), svg);
}
