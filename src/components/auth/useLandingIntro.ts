"use client";

import { useEffect, useState } from "react";
import { useReducedMotion } from "motion/react";
import {
  arrivedByClientNavigation,
  hasAuthErrorParam,
} from "@/lib/landingIntro";

type IntroPhase = "intro" | "leaving" | "login" | "done";

const INTRO_HOLD_MS = 2800;
const INTRO_LEAVE_MS = 300;
const INTRO_GROW_MS = 500;

let introPlayed = false;

export function useLandingIntro() {
  const reduceMotion = useReducedMotion();
  const [phase, setPhase] = useState<IntroPhase>(() =>
    introPlayed || arrivedByClientNavigation() ? "done" : "intro"
  );

  useEffect(() => {
    if (introPlayed || arrivedByClientNavigation()) return;
    const skip = reduceMotion || hasAuthErrorParam(window.location.search);
    const steps: [IntroPhase, number][] = skip
      ? [["done", 0]]
      : [
          ["leaving", INTRO_HOLD_MS],
          ["login", INTRO_HOLD_MS + INTRO_LEAVE_MS],
          ["done", INTRO_HOLD_MS + INTRO_LEAVE_MS + INTRO_GROW_MS],
        ];
    const timers = steps.map(([next, at]) =>
      window.setTimeout(() => {
        if (next === "done") introPlayed = true;
        setPhase(next);
      }, at)
    );
    return () => timers.forEach((id) => window.clearTimeout(id));
  }, [reduceMotion]);

  return {
    headlineLeaving: phase === "leaving",
    headlineHidden: phase === "login" || phase === "done",
    loginShown: phase === "login" || phase === "done",
    settled: phase === "done",
  };
}
