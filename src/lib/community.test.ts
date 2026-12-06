import { describe, expect, it } from "vitest";
import {
  commentSchema,
  experienceSchema,
  filterCommunityExperiences,
  getExperienceModerationStatus,
  getPhaseSuccessStats,
  normalizeCommunitySearch,
  sortCommunityExperiences,
} from "./community";

const yesterday = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);

const experience = {
  plantId: "f1b3c78c-c692-485c-a6e3-f605df24d901",
  title: "Tomates de verano",
  body: "Aprendí a regarlas con cuidado.",
  sownAt: yesterday,
  result: "success" as const,
  tips: null,
  countryCode: "MX",
  region: "Oaxaca",
  media: [],
};

const cards = [
  {
    id: "one",
    title: "Tomates de verano",
    body: "Buena cosecha en Oaxaca",
    plant_id: "tomato",
    plant_name: "Tomate",
    plant_slug: "tomato",
    plant_type: "vegetable",
    result: "success" as const,
    created_at: "2026-12-03T10:00:00Z",
    sown_at: "2026-09-10",
    moon_phase_at_sowing: "waxing_crescent",
    moon_illumination: 25,
    country_code: "MX",
    region: "Oaxaca",
    helpful_count: 2,
    try_count: 1,
    comment_count: 1,
  },
  {
    id: "two",
    title: "Frijoles",
    body: "Una prueba sencilla",
    plant_id: "bean",
    plant_name: "Frijol",
    plant_slug: "bean",
    plant_type: "vegetable",
    result: "average" as const,
    created_at: "2026-12-04T10:00:00Z",
    sown_at: "2026-09-12",
    moon_phase_at_sowing: "full",
    moon_illumination: 99,
    country_code: "CO",
    region: null,
    helpful_count: 0,
    try_count: 3,
    comment_count: 4,
  },
];

describe("community input validation", () => {
  it("accepts valid experience data and rejects future dates or more than six photos", () => {
    expect(experienceSchema.safeParse(experience).success).toBe(true);
    expect(experienceSchema.safeParse({ ...experience, sownAt: "2999-01-01" }).success).toBe(false);
    expect(
      experienceSchema.safeParse({
        ...experience,
        media: Array.from({ length: 7 }, () => ({
          url: "https://example.test/photo.jpg",
          source: "external",
          altText: null,
          attribution: null,
        })),
      }).success,
    ).toBe(false);
  });

  it("sanitizes comment markup and rejects empty or overlong comments", () => {
    expect(commentSchema.parse({
      experienceId: "f1b3c78c-c692-485c-a6e3-f605df24d901",
      body: "<b>Buen consejo</b>",
    }).body).toBe("Buen consejo");
    expect(commentSchema.safeParse({
      experienceId: "f1b3c78c-c692-485c-a6e3-f605df24d901",
      body: "<script></script>",
    }).success).toBe(false);
    expect(commentSchema.safeParse({
      experienceId: "f1b3c78c-c692-485c-a6e3-f605df24d901",
      body: "x".repeat(4001),
    }).success).toBe(false);
  });
});

describe("community filtering and ordering", () => {
  it("searches without case or accent sensitivity and combines filters", () => {
    expect(normalizeCommunitySearch("ÁRBOL")).toBe("arbol");
    expect(filterCommunityExperiences(cards, {
      search: "tomate",
      plantType: "vegetable",
      result: "success",
      nearCountry: "MX",
    }).map((item) => item.id)).toEqual(["one"]);
  });

  it("orders by interactions and falls back to recency", () => {
    expect(sortCommunityExperiences(cards, "recent").map((item) => item.id)).toEqual(["two", "one"]);
    expect(sortCommunityExperiences(cards, "helpful").map((item) => item.id)).toEqual(["one", "two"]);
    expect(sortCommunityExperiences(cards, "comments").map((item) => item.id)).toEqual(["two", "one"]);
  });
});

describe("approved experience lunar statistics", () => {
  it("calculates rates and flags small samples", () => {
    const stats = getPhaseSuccessStats([
      { moon_phase_at_sowing: "full", result: "success" },
      { moon_phase_at_sowing: "full", result: "failure" },
      { moon_phase_at_sowing: "waxing", result: "success" },
      { moon_phase_at_sowing: null, result: "average" },
    ]);
    expect(stats).toEqual([
      { phase: "full", total: 2, success: 1, percent: 50, fewData: true },
      { phase: "waxing", total: 1, success: 1, percent: 100, fewData: true },
    ]);
  });
});

describe("trust threshold", () => {
  it("requires review until the configurable approved-post threshold is reached", () => {
    expect(getExperienceModerationStatus(0, 3)).toBe("pending");
    expect(getExperienceModerationStatus(2, 3)).toBe("pending");
    expect(getExperienceModerationStatus(3, 3)).toBe("approved");
    expect(getExperienceModerationStatus(1, 1)).toBe("approved");
    expect(() => getExperienceModerationStatus(-1)).toThrow(RangeError);
  });
});
