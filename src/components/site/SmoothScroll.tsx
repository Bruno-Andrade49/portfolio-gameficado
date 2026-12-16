"use client";

import Lenis from "lenis";
import { useEffect } from "react";
import { gsap, MQ, ScrollTrigger } from "@/lib/motion";

let lenis: Lenis | null = null;

/** Instância ativa do Lenis (null com movimento reduzido). */
export const getLenis = () => lenis;

/** Leva até um seletor, com Lenis quando houver e nativo quando não. */
export function scrollToTarget(target: string | number) {
  if (lenis) {
    lenis.scrollTo(target, { duration: 1.4, easing: (t) => 1 - Math.pow(1 - t, 4) });
    return;
  }
  if (typeof target === "number") window.scrollTo({ top: target });
  else document.querySelector(target)?.scrollIntoView();
}

export function SmoothScroll() {
  useEffect(() => {
    document.documentElement.classList.add("hydrated");
    if (!window.matchMedia(MQ.motion).matches) return;

    lenis = new Lenis({ lerp: 0.09, wheelMultiplier: 1, anchors: true, autoRaf: false });
    lenis.on("scroll", ScrollTrigger.update);
    const tick = (time: number) => lenis?.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    // Fontes e imagens mudam alturas depois do primeiro layout.
    document.fonts?.ready.then(() => ScrollTrigger.refresh());

    return () => {
      gsap.ticker.remove(tick);
      lenis?.destroy();
      lenis = null;
    };
  }, []);

  return null;
}
