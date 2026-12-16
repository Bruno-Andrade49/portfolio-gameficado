"use client";

import gsap from "gsap";
import { CustomEase } from "gsap/CustomEase";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useEffect, useLayoutEffect, useRef, type DependencyList, type RefObject } from "react";
import type { AchievementId } from "@/data/phases";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger, CustomEase);
  // Curvas do Emil Kowalski, com nome, para usar em qualquer tween.
  CustomEase.create("out", "0.23,1,0.32,1");
  CustomEase.create("inOut", "0.77,0,0.175,1");
  CustomEase.create("drawer", "0.32,0.72,0,1");
  // Curva longa de entrada, para coreografia de marketing (hero, títulos).
  CustomEase.create("reveal", "0.16,1,0.3,1");
}

export { gsap, ScrollTrigger };

/** Condições do gsap.matchMedia usadas em todo o site. */
export const MQ = {
  motion: "(prefers-reduced-motion: no-preference)",
  reduce: "(prefers-reduced-motion: reduce)",
  desktop: "(min-width: 1024px)",
} as const;

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/**
 * Roda animações GSAP dentro de um contexto preso ao elemento e desfaz tudo ao desmontar.
 * O callback recebe o gsap.matchMedia já criado, para separar movimento e redução de movimento.
 */
export function useGsap<T extends HTMLElement>(
  setup: (mm: gsap.MatchMedia, scope: T) => void | (() => void),
  deps: DependencyList = [],
): RefObject<T | null> {
  const ref = useRef<T>(null);
  useIsoLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const mm = gsap.matchMedia(el);
    const cleanup = setup(mm, el);
    return () => {
      if (typeof cleanup === "function") cleanup();
      mm.revert();
    };
  }, deps);
  return ref;
}

/** Alterna o modo planta da ilha 3D (clique nela ou tecla Q); fica aqui para o hero não importar o three.js. */
export const BLUEPRINT_EVENT = "island:blueprint";

/** Fase (seção) em que o visitante está, anunciada pelo GameHud. */
export const PHASE_EVENT = "phase";

/** Conquistas do visitante, mostradas pelo GameHud. */
export const ACHIEVEMENT_EVENT = "achievement";
export const unlock = (id: AchievementId) => window.dispatchEvent(new CustomEvent(ACHIEVEMENT_EVENT, { detail: id }));

/* Sincronia entre o preloader e a entrada do hero. */

declare global {
  interface Window {
    __introDone?: boolean;
    __sceneReady?: boolean;
  }
}

export function onIntro(cb: () => void) {
  if (window.__introDone) {
    cb();
    return () => {};
  }
  window.addEventListener("intro:done", cb, { once: true });
  return () => window.removeEventListener("intro:done", cb);
}

export function markIntroDone() {
  if (window.__introDone) return;
  window.__introDone = true;
  window.dispatchEvent(new Event("intro:done"));
}

/** A ilha 3D avisa quando desenhou o primeiro quadro; o preloader espera por isso. */
export function onSceneReady(cb: () => void) {
  if (window.__sceneReady) {
    cb();
    return () => {};
  }
  window.addEventListener("scene:ready", cb, { once: true });
  return () => window.removeEventListener("scene:ready", cb);
}

export function markSceneReady() {
  if (window.__sceneReady) return;
  window.__sceneReady = true;
  window.dispatchEvent(new Event("scene:ready"));
}
