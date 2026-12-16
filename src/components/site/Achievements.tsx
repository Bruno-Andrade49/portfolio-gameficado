"use client";

import { CheckSquare, EnvelopeSimple, Flag, PencilRuler, SquaresFour, type Icon } from "@phosphor-icons/react";
import type { MouseEvent, RefObject } from "react";
import { ACHIEVEMENT_IDS, achievements, type AchievementId } from "@/data/phases";
import { profile } from "@/data/profile";
import { PROJECTS_GOAL, useGame } from "@/lib/game";
import { BuddyToggle } from "./Buddy";
import { getLenis, scrollToTarget } from "./SmoothScroll";

const ICONS: Record<AchievementId, Icon> = {
  designer: PencilRuler,
  colecionador: SquaresFour,
  explorador: Flag,
  contato: EnvelopeSimple,
};

/** Quadro de conquistas: o que existe, o que falta e como ganhar. O GameHud abre e controla o foco. */
export function Achievements({ ref, onClose }: { ref: RefObject<HTMLDialogElement | null>; onClose: () => void }) {
  const { done, projects } = useGame();
  const total = ACHIEVEMENT_IDS.length;
  const clear = done.length === total;

  const close = () => ref.current?.close();
  const go = (href: string) => {
    close();
    getLenis()?.start();
    history.pushState(null, "", href);
    scrollToTarget(href);
  };
  // O diálogo não tem padding: o único alvo possível do clique nele mesmo é o fundo escurecido.
  const onBackdrop = (e: MouseEvent<HTMLDialogElement>) => {
    if (e.target === e.currentTarget) close();
  };

  return (
    <dialog
      ref={ref}
      aria-labelledby="conquistas-titulo"
      onClose={() => {
        getLenis()?.start();
        onClose();
      }}
      onClick={onBackdrop}
      className="board"
      data-lenis-prevent
    >
      <div className="p-4 sm:p-6">
        <h2 id="conquistas-titulo" className="t-game text-center text-[36px] sm:text-[44px]">
          Conquistas
        </h2>

        <div className="mt-5 flex flex-col items-center gap-3 text-center">
          {clear ? (
            <p className="font-pixel text-[18px] uppercase leading-tight text-accent-text">Zerou, mano! Que bacana!</p>
          ) : (
            <p className="font-pixel text-[16px] uppercase leading-none text-muted">
              <span className="font-mono font-semibold">{done.length}</span> de <span className="font-mono font-semibold">{total}</span>
            </p>
          )}
          <div aria-hidden className="flex w-full max-w-[260px] gap-1">
            {ACHIEVEMENT_IDS.map((id) => (
              <span key={id} className={`h-3 flex-1 ${done.includes(id) ? "bg-accent" : "bg-line"}`} />
            ))}
          </div>
          {clear && profile.email && (
            <a href={`mailto:${profile.email}`} className="pixel-btn min-h-[46px]" data-variant="primary">
              <EnvelopeSimple size={18} weight="bold" aria-hidden /> Falar comigo
            </a>
          )}
        </div>

        <ul className="mt-5 grid gap-2">
          {ACHIEVEMENT_IDS.map((id) => {
            const a = achievements[id];
            const Glyph = ICONS[id];
            const got = done.includes(id);
            return (
              <li key={id} className="flex items-center gap-3 border-2 border-line p-2">
                <span aria-hidden className={`grid size-11 shrink-0 place-items-center ${got ? "bg-accent text-white" : "bg-panel-2 text-muted"}`}>
                  <Glyph size={24} weight="bold" />
                </span>
                <span className="min-w-0 flex-1 text-left">
                  <span className="block font-pixel text-[15px] uppercase leading-tight text-text">{a.name}</span>
                  <span className="mt-1 block text-[18px] leading-tight text-muted">
                    {a.how}
                    {id === "colecionador" && !got && (
                      <span className="ml-2 font-mono text-[14px] text-text">
                        {Math.min(projects.length, PROJECTS_GOAL)}/{PROJECTS_GOAL}
                      </span>
                    )}
                  </span>
                </span>
                {got ? (
                  <CheckSquare size={28} weight="fill" className="mr-1 shrink-0 text-accent-text" aria-label="Conquistada" role="img" />
                ) : (
                  <button type="button" onClick={() => go(a.href)} aria-label={`Ir: ${a.name}`} className="pixel-btn min-h-11 shrink-0 justify-center">
                    Ir
                  </button>
                )}
              </li>
            );
          })}
        </ul>

        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <button type="button" onClick={close} className="pixel-btn min-h-[46px]" data-variant={clear ? undefined : "primary"}>
            Continuar
          </button>
          <BuddyToggle className="pixel-btn min-h-[46px]" withLabel />
        </div>
      </div>
    </dialog>
  );
}
