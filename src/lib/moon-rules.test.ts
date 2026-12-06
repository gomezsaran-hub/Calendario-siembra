import { describe, expect, it } from "vitest";
import { getMoonRuleAdvice } from "./moon-rules";

describe("getMoonRuleAdvice", () => {
  it("favors aerial crops during waxing phases", () => {
    expect(getMoonRuleAdvice("waxingCrescent", "leaf").favorable).toBe(true);
    expect(getMoonRuleAdvice("firstQuarter", "fruit").favorable).toBe(true);
    expect(getMoonRuleAdvice("waxingGibbous", "root").favorable).toBe(false);
  });

  it("favors roots during waning phases and suggests maintenance at full/new moon", () => {
    expect(getMoonRuleAdvice("lastQuarter", "root").favorable).toBe(true);
    expect(getMoonRuleAdvice("waningGibbous", "leaf").favorable).toBe(false);
    expect(getMoonRuleAdvice("newMoon", "root").favorable).toBe(false);
    expect(getMoonRuleAdvice("fullMoon", "fruit").favorable).toBe(false);
  });

  it("returns localized reasons and treats general plants as informational", () => {
    const english = getMoonRuleAdvice("fullMoon", "general");
    const spanish = getMoonRuleAdvice("fullMoon", "general");

    expect(english.why.en).toContain("Tradition");
    expect(spanish.why.es).toContain("tradición");
  });
});
