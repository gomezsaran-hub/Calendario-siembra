import { getMoonIllumination } from "suncalc";

const phaseNames = [
  "newMoon",
  "waxingCrescent",
  "firstQuarter",
  "waxingGibbous",
  "fullMoon",
  "waningGibbous",
  "lastQuarter",
  "waningCrescent",
] as const;

export type MoonPhaseName = (typeof phaseNames)[number];

export function getCurrentMoonPhase(date: Date = new Date()) {
  const { phase, fraction } = getMoonIllumination(date);
  let phaseIndex: number;

  if (phase < 0.03 || phase >= 0.97) phaseIndex = 0;
  else if (phase < 0.22) phaseIndex = 1;
  else if (phase < 0.28) phaseIndex = 2;
  else if (phase < 0.47) phaseIndex = 3;
  else if (phase < 0.53) phaseIndex = 4;
  else if (phase < 0.72) phaseIndex = 5;
  else if (phase < 0.78) phaseIndex = 6;
  else phaseIndex = 7;

  return {
    name: phaseNames[phaseIndex],
    illumination: Math.round(fraction * 100),
  } as const;
}
