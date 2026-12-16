"use client";

import { ArrowUp, Trophy } from "@phosphor-icons/react";
import { useEffect, useRef, useState } from "react";
import { achievements, phases, type AchievementId } from "@/data/phases";
import { ACHIEVEMENT_EVENT, MQ, PHASE_EVENT, unlock } from "@/lib/motion";
import { BuddyToggle } from "./Buddy";
import { scrollToTarget } from "./SmoothScroll";

const TOTAL = Object.keys(achievements).length;

/**
 * HUD fixo da página: barra de progresso por fase no topo, fase atual e conquistas
 * no canto esquerdo, voltar ao topo no direito.
 */
export function GameHud() {
  const fills = useRef<(HTMLSpanElement | null)[]>([]);
  const [current, setCurrent] = useState(0);
  const [away, setAway] = useState(false);
  const [done, setDone] = useState<AchievementId[]>([]);
  // Fila: conquistas próximas aparecem uma depois da outra.
  const [queue, setQueue] = useState<AchievementId[]>([]);
  const toast = queue[0];

  useEffect(() => {
    const sections = phases.map((p) => document.getElementById(p.id));
    let frame = 0;
    let last = window.scrollY;
    let up = false;
    let explored = false;
    const desktop = window.matchMedia(MQ.desktop);
    const update = () => {
      frame = 0;
      const line = window.innerHeight * 0.5;
      const atEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4;
      let now = 0;
      sections.forEach((el, i) => {
        if (!el) return;
        const r = el.getBoundingClientRect();
        // A primeira fase começa vazia no topo da página, e não já na metade.
        const start = i === 0 ? window.scrollY : line - r.top;
        const size = i === 0 ? r.height - line : r.height;
        const p = atEnd ? 1 : Math.min(1, Math.max(0, start / size));
        if (line >= r.top) now = i;
        const fill = fills.current[i];
        // Enche em degraus, como barra de experiência.
        if (fill) fill.style.transform = `scaleX(${Math.floor(p * 12) / 12})`;
      });
      if (atEnd) now = phases.length - 1;
      setCurrent(now);
      const y = window.scrollY;
      if (y !== last) up = y < last;
      last = y;
      // No celular só aparece ao subir ou no fim, para não cobrir o conteúdo durante a leitura.
      setAway(y > window.innerHeight * 0.6 && (desktop.matches || up || atEnd));
      if (now === phases.length - 1 && !explored) {
        explored = true;
        unlock("explorador");
      }
    };
    const request = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    request();
    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", request);
    // Trocar de projeto muda a altura da página sem rolar.
    const ro = new ResizeObserver(request);
    ro.observe(document.body);
    return () => {
      ro.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", request);
      window.removeEventListener("resize", request);
    };
  }, []);

  useEffect(() => {
    window.dispatchEvent(new CustomEvent(PHASE_EVENT, { detail: phases[current].id }));
  }, [current]);

  const seen = useRef(new Set<AchievementId>());
  useEffect(() => {
    const onUnlock = (e: Event) => {
      const id = (e as CustomEvent<AchievementId>).detail;
      if (seen.current.has(id)) return;
      seen.current.add(id);
      setDone([...seen.current]);
      setQueue((q) => [...q, id]);
    };
    window.addEventListener(ACHIEVEMENT_EVENT, onUnlock);
    return () => window.removeEventListener(ACHIEVEMENT_EVENT, onUnlock);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setQueue((q) => q.slice(1)), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  return (
    <>
      <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-[60] flex h-1.5 gap-[3px]">
        {phases.map((p, i) => (
          <span key={p.id} data-phase={p.id} className="relative flex-1 overflow-clip bg-fg/15">
            <span
              ref={(el) => {
                fills.current[i] = el;
              }}
              className="absolute inset-0 origin-left bg-[var(--phase)]"
              style={{ transform: "scaleX(0)" }}
            />
          </span>
        ))}
      </div>

      <div
        data-show={away}
        inert={!away}
        className="hud-float fixed bottom-5 left-[var(--gutter)] z-40 hidden items-center gap-3 lg:flex"
      >
        <div
          aria-hidden
          data-phase={phases[current].id}
          className="pixel-box pointer-events-none flex h-12 flex-col justify-center gap-1 px-3 font-pixel text-[14px] uppercase leading-none text-text"
        >
          <span className="flex items-center gap-2">
            <span className="mx-px size-3 bg-[var(--phase)]" />
            {phases[current].name}
          </span>
          <span className="flex items-center gap-2 text-[12px] text-muted">
            <Trophy size={14} weight="fill" />
            <span>Conquistas</span>
            <span className="font-mono text-[12px]">
              {done.length}/{TOTAL}
            </span>
          </span>
        </div>
        <BuddyToggle className="pixel-btn size-12 justify-center !p-0" />
      </div>

      <button
        type="button"
        onClick={(e) => {
          // O botão some no topo: solta o foco antes.
          e.currentTarget.blur();
          scrollToTarget(0);
        }}
        aria-label="Voltar ao topo"
        title="Voltar ao topo"
        data-show={away}
        inert={!away}
        className="hud-float pixel-btn fixed bottom-5 right-[var(--gutter)] z-40 size-12 justify-center !p-0"
      >
        <ArrowUp size={20} weight="bold" aria-hidden />
      </button>

      <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 top-[84px] z-[70] flex justify-center px-5">
        {toast && (
          <p key={toast} className="pop-in pixel-box inline-flex items-center gap-3 px-4 py-2.5">
            <Trophy size={22} weight="fill" className="text-red" aria-hidden />
            <span className="text-left font-pixel text-[13px] uppercase leading-tight text-text">
              <span className="block text-accent-text">Conquista desbloqueada</span>
              {achievements[toast]}
            </span>
          </p>
        )}
      </div>
    </>
  );
}
