import { describe, expect, it } from "vitest";
import {
  assessSowingDate,
  findNextIdealSowingDate,
  isPlantInSowingWindow,
  type PlantRegionWindow,
} from "./sowing";

const northAndSouthWindows: PlantRegionWindow[] = [
  {
    climate_zone: "temperate",
    hemisphere: "north",
    sowing_months: [2, 3, 8],
    harvest_months: [6, 9],
  },
  {
    climate_zone: "temperate",
    hemisphere: "south",
    sowing_months: [8, 9, 2],
    harvest_months: [12, 3],
  },
];

describe("sowing windows", () => {
  it("uses the matching hemisphere and accepts global windows without a location", () => {
    const date = new Date("2026-02-15T12:00:00Z");
    expect(
      isPlantInSowingWindow(northAndSouthWindows, date, { latitude: 45 }),
    ).toBe(true);
    expect(
      isPlantInSowingWindow(northAndSouthWindows, date, { latitude: -45 }),
    ).toBe(true);
    expect(isPlantInSowingWindow(northAndSouthWindows, date)).toBe(true);
  });

  it("applies dry and rainy tropical windows", () => {
    const tropical: PlantRegionWindow[] = [
      {
        climate_zone: "tropical",
        hemisphere: "tropical",
        sowing_months: [1, 2, 3, 4],
        harvest_months: [6, 7],
        sowing_seasons: ["dry"],
      },
    ];
    const date = new Date("2026-02-15T12:00:00Z");
    expect(
      isPlantInSowingWindow(tropical, date, {
        latitude: 10,
        tropicalSeason: "dry",
      }),
    ).toBe(true);
    expect(
      isPlantInSowingWindow(tropical, date, {
        latitude: 10,
        tropicalSeason: "rainy",
      }),
    ).toBe(false);
  });

  it("finds the next date across a year boundary and handles multiple sowing windows", () => {
    const plant = { moon_phase_recommended: null, moon_group: "general" as const };
    const regions: PlantRegionWindow[] = [
      {
        climate_zone: "temperate",
        hemisphere: "north",
        sowing_months: [1, 8],
        harvest_months: [5, 11],
      },
    ];
    const next = findNextIdealSowingDate(
      plant,
      regions,
      new Date("2026-12-31T12:00:00Z"),
      { latitude: 40 },
    );

    expect(next?.toISOString().slice(0, 7)).toBe("2027-01");
    expect(
      assessSowingDate(
        plant,
        regions,
        new Date("2026-08-15T12:00:00Z"),
        { latitude: 40 },
      ).inSeason,
    ).toBe(true);
  });

  it("rejects unsafe weather while retaining the seasonal and lunar assessment", () => {
    const plant = { moon_phase_recommended: null, moon_group: "general" as const };
    const assessment = assessSowingDate(
      plant,
      northAndSouthWindows,
      new Date("2026-02-15T12:00:00Z"),
      { latitude: 45 },
      false,
    );
    expect(assessment.inSeason).toBe(true);
    expect(assessment.weatherSuitable).toBe(false);
    expect(assessment.ideal).toBe(false);
  });

  it("uses the lunar group rules when a plant has no explicit moon phase", () => {
    const date = new Date("2024-04-02T03:15:00Z");
    const regions: PlantRegionWindow[] = [
      {
        climate_zone: "temperate",
        hemisphere: "north",
        sowing_months: [4],
        harvest_months: [8],
      },
    ];

    expect(
      assessSowingDate(
        { moon_phase_recommended: null, moon_group: "root" },
        regions,
        date,
        { latitude: 45 },
      ).ideal,
    ).toBe(true);
    expect(
      assessSowingDate(
        { moon_phase_recommended: null, moon_group: "leaf" },
        regions,
        date,
        { latitude: 45 },
      ).ideal,
    ).toBe(false);
  });
});
