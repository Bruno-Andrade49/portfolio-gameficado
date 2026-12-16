"use client";

import type { ReactNode } from "react";
import { gsap, MQ, useGsap } from "@/lib/motion";

/** Entrada simples na rolagem: sobe e aparece. */
export function Reveal({ children, className = "" }: { children: ReactNode; className?: string }) {
  const ref = useGsap<HTMLDivElement>((mm, el) => {
    mm.add(MQ.motion, () => {
      gsap.from(el, {
        y: 28,
        opacity: 0,
        duration: 0.9,
        ease: "reveal",
        scrollTrigger: { trigger: el, start: "top 88%", once: true },
      });
    });
  });

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
