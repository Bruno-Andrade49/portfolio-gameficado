"use client";

import type { ReactNode } from "react";
import { gsap, MQ, useGsap } from "@/lib/motion";

/** Cabeçalho de seção no eixo: título em fonte de jogo, com as letras surgindo do centro. */
export function SectionHead({ id, title, children }: { id: string; title: string; children?: ReactNode }) {
  const ref = useGsap<HTMLDivElement>((mm, el) => {
    mm.add(MQ.motion, () => {
      const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: "top 85%", once: true } });
      tl.from(el.querySelectorAll("[data-c]"), {
        opacity: 0,
        y: 18,
        duration: 0.35,
        ease: "steps(4)",
        stagger: { each: 0.035, from: "center" },
      });
      const lead = el.querySelector("[data-lead]");
      if (lead) tl.from(lead, { opacity: 0, y: 14, duration: 0.7, ease: "reveal" }, 0.25);
    });
  });

  return (
    <>
    <SideBlocks />
    <div ref={ref} className="mx-auto flex max-w-[900px] flex-col items-center text-center">
      <h2 id={id} aria-label={title} className="t-game text-[clamp(38px,8vw,104px)]">
        {title.split(" ").map((word, w) => (
          <span key={w} aria-hidden className="inline-block whitespace-nowrap">
            {w > 0 && <span className="inline-block w-[0.35em]" />}
            {Array.from(word).map((c, i) => (
              <span key={i} data-c className="inline-block">
                {c}
              </span>
            ))}
          </span>
        ))}
      </h2>
      {children && (
        <p data-lead className="mt-6 max-w-[52ch] text-[21px] leading-[1.4] text-fg-2 [text-wrap:balance] md:mt-8 md:text-[24px]">
          {children}
        </p>
      )}
    </div>
    </>
  );
}

/** Blocos flutuantes nas margens, espelhados, na cor da fase. x em px a partir da borda, y em % da seção. */
const BLOCKS = [
  { x: 56, y: 12, size: 28, drift: 90 },
  { x: 20, y: 30, size: 16, drift: 180 },
  { x: 64, y: 52, size: 20, drift: 130 },
  { x: 28, y: 72, size: 32, drift: 70 },
  { x: 60, y: 90, size: 16, drift: 160 },
];

function SideBlocks() {
  const ref = useGsap<HTMLDivElement>((mm, el) => {
    mm.add(MQ.motion, () => {
      el.querySelectorAll<HTMLElement>("[data-drift]").forEach((b) => {
        const d = Number(b.dataset.drift);
        gsap.fromTo(b, { y: d }, { y: -d, ease: "none", scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: true } });
      });
    });
  });
  return (
    <div ref={ref} aria-hidden className="pointer-events-none absolute inset-0 hidden overflow-clip xl:block">
      {BLOCKS.flatMap((b) =>
        (["left", "right"] as const).map((side) => (
          <span
            key={`${side}-${b.y}`}
            data-drift={b.drift}
            className="voxel absolute"
            style={{ [side]: b.x, top: `${b.y}%`, width: b.size, height: b.size }}
          />
        )),
      )}
    </div>
  );
}

/** Trilha de blocos, na vertical: acende em degraus conforme a rolagem. */
export function Trail({ blocks = 5 }: { blocks?: number }) {
  const ref = useGsap<HTMLDivElement>((mm, el) => {
    mm.add(MQ.motion, () => {
      gsap.fromTo(
        el.querySelectorAll("[data-lit]"),
        { opacity: 0 },
        {
          opacity: 1,
          duration: 0.01,
          stagger: 1,
          ease: "none",
          scrollTrigger: { trigger: el, start: "top 80%", end: "bottom 55%", scrub: true },
        },
      );
    });
  });
  return (
    <div ref={ref} aria-hidden className="flex flex-col items-center gap-3 py-5">
      {Array.from({ length: blocks }, (_, i) => (
        <span key={i} className="relative size-3 bg-fg/15">
          <span data-lit className="absolute inset-0 bg-[var(--phase)]" />
        </span>
      ))}
    </div>
  );
}

/** Slot de inventário: um item por caixa. */
export function Slots({ label, items, className = "" }: { label: string; items: string[]; className?: string }) {
  return (
    <ul aria-label={label} className={`flex flex-wrap justify-center gap-2 ${className}`}>
      {items.map((s) => (
        <li key={s} className="border-2 border-line bg-panel-2 px-2.5 py-1 font-pixel text-[14px] text-text">
          {s}
        </li>
      ))}
    </ul>
  );
}
