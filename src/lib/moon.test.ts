import { describe, expect, it } from "vitest";
import {
  getCurrentMoonPhase,
  getNextFullMoon,
  getNextNewMoon,
} from "./moon";

describe("getCurrentMoonPhase", () => {
  it.each([
    ["2024-04-08T18:21:00Z", "newMoon"],
    ["2024-04-15T19:13:00Z", "firstQuarter"],
    ["2024-04-23T23:49:00Z", "fullMoon"],
    ["2024-04-02T03:15:00Z", "lastQuarter"],
  ])("recognizes the phase near %s", (date, expected) => {
    const result = getCurrentMoonPhase(new Date(date));

    expect(result.name).toBe(expected);
    expect(result.ageDays).toBeGreaterThanOrEqual(0);
    expect(result.ageDays).toBeLessThan(29.54);
    expect(result.illumination).toBeGreaterThanOrEqual(0);
    expect(result.illumination).toBeLessThanOrEqual(100);
  });

  it("finds the next full and new moons after the input date", () => {
    const start = new Date("2024-04-09T00:00:00Z");
    const fullMoon = getNextFullMoon(start);
    const newMoon = getNextNewMoon(start);

    expect(fullMoon.getTime()).toBeGreaterThan(start.getTime());
    expect(fullMoon.toISOString()).toContain("2024-04-23");
    expect(newMoon.getTime()).toBeGreaterThan(fullMoon.getTime());
    expect(newMoon.toISOString()).toContain("2024-05-08");
  });
});
