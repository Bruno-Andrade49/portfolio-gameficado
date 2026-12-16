"use client";

import { ArrowCounterClockwise } from "@phosphor-icons/react";
import { useEffect, useRef, useState } from "react";
import { ACHIEVEMENT_IDS, phases } from "@/data/phases";
import { profile } from "@/data/profile";
import { getGame, resetGame } from "@/lib/game";
import { MQ } from "@/lib/motion";
import { PixelHero } from "./PixelPortrait";
import { scrollToTarget } from "./SmoothScroll";

/** Degraus do centro para fora, um por fase. */
const STEPS = ["sobre", "experiencia", "projetos", "competencias", "contato"];

function Stairs({ side }: { side: "left" | "right" }) {
  return (
    <div className={`flex items-end ${side === "left" ? "flex-row-reverse" : ""}`}>
      {STEPS.map((id, i) => (
        <div key={id} data-phase={id} data-ledge>
          {Array.from({ length: i + 1 }, (_, n) => (
            <span key={n} className="voxel block size-5 sm:size-8 md:size-10" />
          ))}
        </div>
      ))}
    </div>
  );
}

/** Fim da fase: o personagem no chão, a contagem de fliperama e os créditos. */
export function SiteFooter() {
  const ref = useRef<HTMLElement>(null);
  const [count, setCount] = useState(9);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || !window.matchMedia(MQ.motion).matches) return;
    const io = new IntersectionObserver(
      ([e]) => {
        setVisible(e.isIntersecting);
        // Cada visita ao rodapé recomeça a contagem.
        if (!e.isIntersecting) setCount(9);
      },
      { threshold: 0.4 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!visible || count === 0) return;
    const t = setTimeout(() => setCount((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [visible, count]);

  const over = count === 0;

  return (
    <footer ref={ref} className="overflow-clip pt-16 text-center">
      <div aria-hidden className="flex items-end justify-center gap-5 sm:gap-10 md:gap-16">
        <Stairs side="left" />
        <PixelHero className="footer-hero h-[88px] w-[64px] shrink-0 sm:h-[132px] sm:w-[96px] md:h-[154px] md:w-[112px]" />
        <Stairs side="right" />
      </div>
      <div aria-hidden className="ground" />

      <div className="bg-panel px-[var(--gutter)] pb-[calc(6rem+var(--hud))] pt-14 text-text md:pt-20">
        <p className="t-game text-[clamp(38px,8vw,96px)]">{over ? "Fim de jogo" : "Continuar?"}</p>
        <p aria-hidden className="mt-6 font-mono text-[40px] font-semibold leading-none text-accent-text md:text-[56px]">
          {count}
        </p>

        <button
          type="button"
          data-replay
          onClick={() => {
            // Com o jogo zerado, jogar de novo recomeça as conquistas.
            if (getGame().done.length === ACHIEVEMENT_IDS.length) resetGame();
            scrollToTarget(0);
          }}
          className="pixel-btn mt-8 min-h-[52px] !px-6 !text-[17px]"
          data-variant="primary"
        >
          <ArrowCounterClockwise size={18} weight="bold" aria-hidden /> Jogar de novo
        </button>

        <nav aria-label="Fases" className="mt-12">
          <ul className="mx-auto flex max-w-[860px] flex-wrap justify-center gap-x-7 gap-y-1">
            {phases.slice(1).map((p) => (
              <li key={p.id}>
                <a
                  href={`#${p.id}`}
                  data-phase={p.id}
                  className="group inline-flex min-h-11 items-center gap-2.5 font-pixel text-[16px] uppercase text-muted hover:text-text focus-visible:text-text"
                >
                  <span aria-hidden className="size-2.5 bg-[var(--phase)]" />
                  {p.name}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="mt-12 font-pixel uppercase">
          <p className="text-[24px] leading-tight text-text md:text-[30px]">{profile.name}</p>
          <p className="mt-2 text-[16px] tracking-[0.06em] text-accent-text md:text-[18px]">{profile.role}</p>
        </div>
      </div>
    </footer>
  );
}
