import { z } from "zod";

export const moonPhaseSchema = z.enum([
  "new",
  "waxing_crescent",
  "first_quarter",
  "waxing_gibbous",
  "full",
  "waning_gibbous",
  "last_quarter",
  "waning_crescent",
]);

export const experienceResultSchema = z.enum(["success", "average", "failure"]);

export const imageSelectionSchema = z.object({
  url: z.string().url().max(2048),
  source: z.enum(["upload", "external"]),
  altText: z.string().trim().max(500).nullable(),
  attribution: z.string().trim().max(500).nullable(),
}).superRefine((image, context) => {
  const parsedUrl = new URL(image.url);
  const localUpload =
    image.source === "upload" &&
    ["localhost", "127.0.0.1", "::1"].includes(parsedUrl.hostname);
  if (parsedUrl.protocol !== "https:" && !localUpload) {
    context.addIssue({
      code: "custom",
      path: ["url"],
      message: "image_must_use_https",
    });
  }
});

export const experienceSchema = z.object({
  experienceId: z.string().uuid().nullable().optional(),
  plantId: z.string().uuid(),
  title: z.string().trim().min(3).max(160),
  body: z.string().trim().min(1).max(10000),
  sownAt: z.iso.date().refine((value) => value <= new Date().toISOString().slice(0, 10), {
    message: "future_sowing_date",
  }),
  result: experienceResultSchema,
  tips: z.string().trim().max(2000).nullable(),
  countryCode: z.string().regex(/^[A-Z]{2}$/).nullable(),
  region: z.string().trim().max(120).nullable(),
  media: z.array(imageSelectionSchema).max(6),
});

export const commentSchema = z.object({
  experienceId: z.string().uuid(),
  parentId: z.string().uuid().nullable().optional(),
  body: z
    .string()
    .transform((value) => value.replace(/<[^>]*>/g, "").trim())
    .pipe(z.string().min(1).max(4000)),
});

export const updateCommentSchema = z.object({
  body: z
    .string()
    .transform((value) => value.replace(/<[^>]*>/g, "").trim())
    .pipe(z.string().min(1).max(4000)),
});

export const reportSchema = z.object({
  targetType: z.enum(["experience", "comment", "media", "plant"]),
  targetId: z.string().uuid(),
  reasonCode: z.enum([
    "spam",
    "harassment",
    "misinformation",
    "copyright",
    "inappropriate",
    "other",
  ]),
  note: z.string().trim().max(1000).nullable().optional(),
});

export const communityFeedQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(50).default(20),
  offset: z.coerce.number().int().min(0).max(100000).default(0),
  sort: z.enum(["recent", "helpful", "comments"]).default("recent"),
  plantId: z.string().uuid().optional(),
  plantType: z.enum([
    "vegetable",
    "fruit",
    "herb",
    "flower",
    "tree",
    "medicinal",
    "ornamental",
    "fungus",
  ]).optional(),
  season: z.enum(["spring", "summer", "autumn", "winter", "tropical"]).optional(),
  hemisphere: z.enum(["north", "south", "tropical"]).default("north"),
  phase: moonPhaseSchema.optional(),
  countryCode: z.string().regex(/^[A-Z]{2}$/).optional(),
  nearCountryCode: z.string().regex(/^[A-Z]{2}$/).optional(),
  climate: z.enum(["tropical", "temperate", "cold", "arid"]).optional(),
  result: experienceResultSchema.optional(),
  nearLocation: z.enum(["true", "false"]).default("false"),
  favoriteOnly: z.enum(["true", "false"]).default("false"),
  search: z.string().trim().max(120).optional(),
});

export interface CommunityExperience {
  id: string;
  title: string;
  body: string;
  plant_id: string;
  plant_name: string;
  plant_slug: string;
  plant_type: string;
  result: z.infer<typeof experienceResultSchema>;
  created_at: string;
  sown_at: string;
  moon_phase_at_sowing: string | null;
  moon_illumination: number | null;
  country_code: string | null;
  region: string | null;
  helpful_count: number;
  try_count: number;
  comment_count: number;
}

export interface CommunityFilters {
  search?: string;
  plantId?: string;
  plantType?: string;
  phase?: string;
  countryCode?: string;
  climate?: string;
  result?: string;
  nearCountry?: string;
}

export function normalizeCommunitySearch(value: string) {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLocaleLowerCase();
}

export function filterCommunityExperiences<T extends CommunityExperience>(
  experiences: T[],
  filters: CommunityFilters,
) {
  const search = filters.search ? normalizeCommunitySearch(filters.search) : "";

  return experiences.filter((experience) => {
    const text = normalizeCommunitySearch(`${experience.title} ${experience.body}`);
    return (
      (!search || text.includes(search)) &&
      (!filters.plantId || experience.plant_id === filters.plantId) &&
      (!filters.plantType || experience.plant_type === filters.plantType) &&
      (!filters.phase || experience.moon_phase_at_sowing === filters.phase) &&
      (!filters.countryCode || experience.country_code === filters.countryCode) &&
      (!filters.result || experience.result === filters.result) &&
      (!filters.nearCountry || experience.country_code === filters.nearCountry)
    );
  });
}

export function sortCommunityExperiences<T extends CommunityExperience>(
  experiences: T[],
  sort: "recent" | "helpful" | "comments",
) {
  return [...experiences].sort((a, b) => {
    if (sort === "helpful" && a.helpful_count !== b.helpful_count) {
      return b.helpful_count - a.helpful_count;
    }
    if (sort === "comments" && a.comment_count !== b.comment_count) {
      return b.comment_count - a.comment_count;
    }
    return b.created_at.localeCompare(a.created_at);
  });
}

export function getPhaseSuccessStats(
  experiences: Array<{
    moon_phase_at_sowing: string | null;
    result: z.infer<typeof experienceResultSchema>;
  }>,
) {
  const stats = new Map<string, { total: number; success: number }>();
  for (const experience of experiences) {
    if (!experience.moon_phase_at_sowing) continue;
    const current = stats.get(experience.moon_phase_at_sowing) ?? {
      total: 0,
      success: 0,
    };
    current.total += 1;
    if (experience.result === "success") current.success += 1;
    stats.set(experience.moon_phase_at_sowing, current);
  }
  return [...stats.entries()].map(([phase, value]) => ({
    phase,
    total: value.total,
    success: value.success,
    percent: Math.round((value.success / value.total) * 100),
    fewData: value.total < 5,
  }));
}

export function getExperienceModerationStatus(
  approvedCount: number,
  threshold = 3,
): "pending" | "approved" {
  if (!Number.isInteger(approvedCount) || approvedCount < 0) {
    throw new RangeError("Approved experience count must be a non-negative integer.");
  }
  if (!Number.isInteger(threshold) || threshold < 1) {
    throw new RangeError("Trust threshold must be a positive integer.");
  }
  return approvedCount < threshold ? "pending" : "approved";
}
