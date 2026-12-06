import type { MoonPhaseName } from "./moon";

export type PlantMoonGroup = "leaf" | "fruit" | "root" | "flower" | "general";
export type MessageLocale = "es" | "en";

export interface MoonRuleAdvice {
  favorable: boolean;
  why: Record<MessageLocale, string>;
}

const aerialGroups: PlantMoonGroup[] = ["leaf", "fruit", "flower"];

const phaseAdvice: Record<MoonPhaseName, MoonRuleAdvice> = {
  newMoon: {
    favorable: false,
    why: {
      es: "La tradición reserva la luna nueva para descanso, limpieza y mantenimiento del huerto.",
      en: "Tradition reserves the new moon for rest, cleaning, and garden maintenance.",
    },
  },
  waxingCrescent: {
    favorable: true,
    why: {
      es: "La tradición asocia la luna creciente con el desarrollo de hojas, flores y frutos aéreos.",
      en: "Tradition associates the waxing moon with the growth of leaves, flowers, and above-ground fruit.",
    },
  },
  firstQuarter: {
    favorable: true,
    why: {
      es: "La tradición considera favorable esta fase creciente para cultivos de hojas y frutos aéreos.",
      en: "Tradition considers this waxing phase favorable for leafy and above-ground fruit crops.",
    },
  },
  waxingGibbous: {
    favorable: true,
    why: {
      es: "La tradición vincula la luna creciente avanzada con el crecimiento de partes aéreas.",
      en: "Tradition links the advanced waxing moon with above-ground growth.",
    },
  },
  fullMoon: {
    favorable: false,
    why: {
      es: "La tradición suele reservar la luna llena para observar, cosechar o realizar labores de mantenimiento.",
      en: "Tradition often reserves the full moon for observing, harvesting, or maintenance tasks.",
    },
  },
  waningGibbous: {
    favorable: true,
    why: {
      es: "La tradición asocia la luna menguante con raíces y tubérculos.",
      en: "Tradition associates the waning moon with roots and tubers.",
    },
  },
  lastQuarter: {
    favorable: true,
    why: {
      es: "La tradición considera esta fase menguante favorable para cultivos de raíz.",
      en: "Tradition considers this waning phase favorable for root crops.",
    },
  },
  waningCrescent: {
    favorable: true,
    why: {
      es: "La tradición vincula la luna menguante con el desarrollo de raíces y tubérculos.",
      en: "Tradition links the waning moon with root and tuber development.",
    },
  },
};

export function getMoonRuleAdvice(
  phase: MoonPhaseName,
  group: PlantMoonGroup,
): MoonRuleAdvice {
  const advice = phaseAdvice[phase];
  if (!advice.favorable || group === "general") return advice;

  const favorableGroup =
    phase.startsWith("waxing") ||
    phase === "firstQuarter"
      ? aerialGroups.includes(group)
      : group === "root";

  if (favorableGroup) return advice;

  return {
    favorable: false,
    why: {
      es: "Según esta tradición, conviene priorizar otro momento lunar para este grupo de plantas.",
      en: "According to this tradition, another lunar phase may suit this plant group better.",
    },
  };
}

export const moonRules = phaseAdvice;
