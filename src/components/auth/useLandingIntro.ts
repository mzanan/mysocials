"use client";

import { useEffect, useState } from "react";
import { useReducedMotion } from "motion/react";

export type IntroPhase = "intro" | "leaving" | "login";

const INTRO_HOLD_MS = 2800;
const INTRO_LEAVE_MS = 300;

export function useLandingIntro() {
  const reduceMotion = useReducedMotion();
  const [phase, setPhase] = useState<IntroPhase>("intro");

  useEffect(() => {
    const steps: [IntroPhase, number][] = reduceMotion
      ? [["login", 0]]
      : [
          ["leaving", INTRO_HOLD_MS],
          ["login", INTRO_HOLD_MS + INTRO_LEAVE_MS],
        ];
    const timers = steps.map(([next, at]) =>
      window.setTimeout(() => setPhase(next), at)
    );
    return () => timers.forEach((id) => window.clearTimeout(id));
  }, [reduceMotion]);

  return { phase };
}
