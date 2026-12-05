import { describe, expect, it } from "vitest";
import { getCurrentMoonPhase } from "./moon";

describe("getCurrentMoonPhase", () => {
  it("returns a valid phase and illumination for a fixed date", () => {
    const result = getCurrentMoonPhase(new Date("2026-12-04T00:00:00Z"));

    expect(result.name).toMatch(
      /^(newMoon|waxingCrescent|firstQuarter|waxingGibbous|fullMoon|waningGibbous|lastQuarter|waningCrescent)$/,
    );
    expect(result.illumination).toBeGreaterThanOrEqual(0);
    expect(result.illumination).toBeLessThanOrEqual(100);
  });
});
