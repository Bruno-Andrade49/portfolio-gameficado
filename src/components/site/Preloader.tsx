"use client";

import { useEffect, useRef } from "react";
import { gsap, markIntroDone, onSceneReady } from "@/lib/motion";
import { PixelPortrait } from "./PixelPortrait";
import { getLenis } from "./SmoothScroll";

const BLOCKS = 20;
/** Teto de espera pela cena 3D: depois disso o site abre de qualquer jeito. */
const MAX_WAIT = 5000;

/**
 * Tela de carregamento. O <html> já chega com a classe "preload" (script no layout), então ela
 * aparece antes de qualquer pintura. A barra só completa quando a ilha 3D está pronta.
 */
export function Preloader() {
  const root = useRef<HTMLDivElement>(null);
  const count = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const html = document.documentElement;
    const el = root.current;
    if (!html.classList.contains("preload") || !el) {
      markIntroDone();
      return;
    }

    // Enquanto carrega, nada por baixo rola nem recebe foco.
    const locked = Array.from(el.parentElement?.children ?? []).filter(
      (c): c is HTMLElement => c instanceof HTMLElement && c !== el && !c.inert,
    );
    locked.forEach((c) => (c.inert = true));
    getLenis()?.stop();
    const unlockPage = () => {
      locked.forEach((c) => (c.inert = false));
      getLenis()?.start();
    };

    const blocks = el.querySelectorAll<HTMLElement>("[data-block]");
    const progress = { v: 0 };
    const paint = () => {
      if (count.current) count.current.textContent = `${Math.round(progress.v)}%`;
      blocks.forEach((b, i) => (b.style.opacity = progress.v >= ((i + 1) / BLOCKS) * 100 ? "1" : "0"));
    };

    let open: gsap.core.Timeline | null = null;
    const finish = () => {
      open = gsap
        .timeline({
          onComplete: () => {
            html.classList.remove("preload");
            unlockPage();
          },
        })
        .to(progress, { v: 100, duration: 0.35, ease: "none", onUpdate: paint })
        .add(() => {
          unlockPage();
          markIntroDone();
        }, "+=0.25")
        // Desliga como um tubo: fecha para a linha do meio.
        .to(el, { clipPath: "inset(50% 0% 50% 0%)", duration: 0.45, ease: "steps(9)" }, "<");
    };

    let filled = false;
    let ready = false;
    let finished = false;
    const tryFinish = () => {
      if (finished || !filled || !ready) return;
      finished = true;
      finish();
    };
    const fill = gsap.to(progress, {
      v: 85,
      duration: 1.2,
      ease: "power1.out",
      onUpdate: paint,
      onComplete: () => {
        filled = true;
        tryFinish();
      },
    });
    const setReady = () => {
      ready = true;
      tryFinish();
    };
    const stop = onSceneReady(setReady);
    const timer = setTimeout(setReady, MAX_WAIT);

    return () => {
      stop();
      clearTimeout(timer);
      fill.kill();
      open?.kill();
      unlockPage();
    };
  }, []);

  return (
    <div
      ref={root}
      aria-hidden
      className="preloader fixed inset-0 z-[100] flex-col items-center justify-center bg-ink px-[var(--gutter)] text-center text-fg"
      style={{ clipPath: "inset(0% 0% 0% 0%)" }}
    >
      <PixelPortrait className="preloader-hero size-[120px] md:size-[140px]" />
      <p className="t-game mt-8 text-[clamp(34px,7vw,72px)]">Bruno Andrade</p>
      <div className="mt-10 w-full max-w-[420px]">
        <div className="flex gap-1 border-2 border-fg/40 p-1.5">
          {Array.from({ length: BLOCKS }, (_, i) => (
            <span key={i} className="relative h-4 flex-1 bg-fg/10">
              <span data-block className="absolute inset-0 bg-red opacity-0" />
            </span>
          ))}
        </div>
        <p className="mt-4 flex items-center justify-between font-pixel text-[15px] uppercase text-fg-2">
          <span>Carregando a ilha</span>
          <span ref={count} className="font-mono text-[14px] font-semibold text-fg">
            0%
          </span>
        </p>
      </div>
    </div>
  );
}
