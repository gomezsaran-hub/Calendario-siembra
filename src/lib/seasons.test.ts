import { describe, expect, it } from "vitest";
import { getHemisphere, getSeason, getSeasonForLatitude } from "./seasons";

describe("season helpers", () => {
  it("classifies hemispheres and the tropical zone", () => {
    expect(getHemisphere(40)).toBe("north");
    expect(getHemisphere(-40)).toBe("south");
    expect(getHemisphere(23.5)).toBe("tropical");
    expect(getHemisphere(-23.6)).toBe("south");
  });

  it("inverts seasons in the southern hemisphere", () => {
    const date = new Date("2026-03-20T12:00:00Z");

    expect(getSeason(date, "north")).toBe("spring");
    expect(getSeason(date, "south")).toBe("autumn");
    expect(getSeasonForLatitude(date, 0)).toBe("tropical");
  });

  it("rejects invalid latitudes", () => {
    expect(() => getHemisphere(91)).toThrow(RangeError);
  });
});
