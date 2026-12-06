import { getMoonIllumination } from "suncalc";

const SYNODIC_MONTH_DAYS = 29.530588853;
const HOURS_BETWEEN_CHECKS = 6;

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
export type MoonPhaseTarget = "fullMoon" | "newMoon";

export interface MoonPhase {
  name: MoonPhaseName;
  phase: number;
  illumination: number;
  ageDays: number;
}

function getPhaseIndex(phase: number): number {
  if (phase < 0.03 || phase >= 0.97) return 0;
  if (phase < 0.22) return 1;
  if (phase < 0.28) return 2;
  if (phase < 0.47) return 3;
  if (phase < 0.53) return 4;
  if (phase < 0.72) return 5;
  if (phase < 0.78) return 6;
  return 7;
}

export function getMoonPhase(date: Date): MoonPhase {
  const { phase, fraction } = getMoonIllumination(date);
  return {
    name: phaseNames[getPhaseIndex(phase)],
    phase,
    illumination: Math.round(fraction * 100),
    ageDays: phase * SYNODIC_MONTH_DAYS,
  };
}

export const getCurrentMoonPhase = getMoonPhase;

function bisectPhaseCrossing(
  low: number,
  high: number,
  target: number,
  isNewMoon: boolean,
): Date {
  for (let iteration = 0; iteration < 40; iteration += 1) {
    const midpoint = (low + high) / 2;
    let phase = getMoonIllumination(new Date(midpoint)).phase;

    if (isNewMoon && phase < 0.5) phase += 1;

    if (phase < target) low = midpoint;
    else high = midpoint;
  }

  return new Date((low + high) / 2);
}

export function getNextMoonPhase(
  date: Date,
  target: MoonPhaseTarget,
): Date {
  const isNewMoon = target === "newMoon";
  const targetPhase = isNewMoon ? 1 : 0.5;
  const step = HOURS_BETWEEN_CHECKS * 60 * 60 * 1000;
  const start = date.getTime();
  let previousTime = start;
  let previousPhase = getMoonIllumination(date).phase;

  for (let index = 1; index <= (35 * 24) / HOURS_BETWEEN_CHECKS; index += 1) {
    const currentTime = start + index * step;
    const currentPhase = getMoonIllumination(new Date(currentTime)).phase;

    if (
      isNewMoon
        ? previousPhase > 0.5 && currentPhase < 0.5
        : previousPhase < targetPhase && currentPhase >= targetPhase
    ) {
      return bisectPhaseCrossing(
        previousTime,
        currentTime,
        targetPhase,
        isNewMoon,
      );
    }

    previousTime = currentTime;
    previousPhase = currentPhase;
  }

  throw new Error(`Could not find the next ${target} within 35 days.`);
}

export function getNextFullMoon(date: Date): Date {
  return getNextMoonPhase(date, "fullMoon");
}

export function getNextNewMoon(date: Date): Date {
  return getNextMoonPhase(date, "newMoon");
}
