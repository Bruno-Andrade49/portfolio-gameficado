"use client";

import { ArrowUp, Trophy } from "@phosphor-icons/react";
import { useEffect, useRef, useState } from "react";
import { ACHIEVEMENT_IDS, achievements, phases } from "@/data/phases";
import { ACHIEVEMENT_EVENT, getGame, unlock, useGame } from "@/lib/game";
import { MQ, onIntro, PHASE_EVENT } from "@/lib/motion";
import { Achievements } from "./Achievements";
import { BuddyToggle } from "./Buddy";
import { PixelHero } from "./PixelPortrait";
import { getLenis, scrollToTarget } from "./SmoothScroll";

const TOTAL = ACHIEVEMENT_IDS.length;
const INVITE_KEY = "game-invite";

type Notice = { id: number; title: string; body: string; ms: number };

/** Um troféu por conquista, na ordem do quadro: vermelho se ganhou, apagado se não. */
function Trophies({ done, flash, className = "" }: { done: string[]; flash: number; className?: string }) {
  return (
    <span key={flash} aria-hidden className={`inline-flex gap-1 ${flash ? "trophy-flash" : ""}`}>
      {/* Acendem em ordem, como um placar: qual conquista é qual fica no quadro. */}
      {ACHIEVEMENT_IDS.map((id, i) => (
        <Trophy key={id} size={16} weight="fill" className={`${className} ${i < done.length ? "text-red" : "text-line"}`} />
      ))}
    </span>
  );
}

/**
 * HUD fixo da página: barra de progresso por fase no topo e, no widget de jogo, a fase atual
 * e as conquistas (barra embaixo no celular, canto esquerdo no desktop), mais voltar ao topo.
 */
export function GameHud() {
  const fills = useRef<(HTMLSpanElement | null)[]>([]);
  const board = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const [current, setCurrent] = useState(0);
  const [away, setAway] = useState(false);
  const [atTop, setAtTop] = useState(true);
  const { done } = useGame();
  const [flash, setFlash] = useState(0);
  // Fila: avisos próximos aparecem um depois do outro.
  const [queue, setQueue] = useState<Notice[]>([]);
  const notice = queue[0];
  const uid = useRef(0);

  useEffect(() => {
    const sections = phases.map((p) => document.getElementById(p.id));
    let frame = 0;
    let last = window.scrollY;
    let up = false;
    /** Última fase em que o "explorador" foi avaliado; só a MUDANÇA para a última conta. */
    let seen = -1;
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
      setAtTop(y < 40);
      if (y !== last) up = y < last;
      last = y;
      // No celular só aparece ao subir ou no fim, para não cobrir o conteúdo durante a leitura.
      setAway(y > window.innerHeight * 0.6 && (desktop.matches || up || atEnd));
      // Só depois da abertura (antes dela a página ainda não tem a altura final) e só quando a fase muda,
      // para um reset no rodapé não devolver a conquista na hora. Abrir a página já no fim também vale.
      if (window.__introDone && now !== seen) {
        seen = now;
        if (now === phases.length - 1) unlock("explorador");
      }
    };
    const request = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    request();
    const offIntro = onIntro(request);
    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", request);
    // Trocar de projeto muda a altura da página sem rolar.
    const ro = new ResizeObserver(request);
    ro.observe(document.body);
    return () => {
      offIntro();
      ro.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", request);
      window.removeEventListener("resize", request);
    };
  }, []);

  useEffect(() => {
    window.dispatchEvent(new CustomEvent(PHASE_EVENT, { detail: phases[current].id }));
  }, [current]);

  // Aviso de conquista: na 4ª, o título muda.
  useEffect(() => {
    const onUnlock = (e: Event) => {
      const id = (e as CustomEvent<keyof typeof achievements>).detail;
      const all = getGame().done.length === TOTAL;
      const next: Notice = {
        id: ++uid.current,
        title: all ? "Você zerou o jogo" : "Conquista desbloqueada",
        body: achievements[id].name,
        ms: 3200,
      };
      setFlash((n) => n + 1);
      setQueue((q) => [...q, next]);
    };
    window.addEventListener(ACHIEVEMENT_EVENT, onUnlock);
    return () => window.removeEventListener(ACHIEVEMENT_EVENT, onUnlock);
  }, []);

  // Convite: uma vez só, logo depois da abertura, para quem ainda não tem nenhuma conquista.
  useEffect(() => {
    let timer = 0;
    const off = onIntro(() => {
      timer = window.setTimeout(() => {
        if (getGame().done.length > 0) return;
        try {
          if (localStorage.getItem(INVITE_KEY)) return;
          localStorage.setItem(INVITE_KEY, "1");
        } catch {}
        setQueue((q) => [...q, { id: ++uid.current, title: "Nova partida", body: `${TOTAL} conquistas para desbloquear`, ms: 5000 }]);
      }, 1500);
    });
    return () => {
      off();
      clearTimeout(timer);
    };
  }, []);

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setQueue((q) => q.slice(1)), notice.ms);
    return () => clearTimeout(t);
  }, [notice]);

  const openBoard = (e: { currentTarget: HTMLElement }) => {
    opener.current = e.currentTarget;
    board.current?.showModal();
    getLenis()?.stop();
  };
  const phase = phases[current];
  const next = ACHIEVEMENT_IDS.find((id) => !done.includes(id));
  const label = `Conquistas: ${done.length} de ${TOTAL}. Abrir quadro`;
  // No hero do desktop o widget fica para dentro dos cantos, alinhado ao painel P1.
  const hero = current === 0 && atTop;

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

      {/* Celular e tablet: barra fixa com a fase, o palco do boneco e as conquistas. */}
      <div
        data-hud-bar
        data-phase={phase.id}
        className="fixed inset-x-0 bottom-0 z-40 box-border grid h-[var(--hud)] grid-cols-[1fr_76px_1fr] items-center border-t-4 bg-panel pb-[env(safe-area-inset-bottom)] lg:hidden"
        style={{ borderTopColor: "var(--phase)" }}
      >
        <p className="min-w-0 pl-3 text-left font-pixel uppercase leading-none max-[359px]:pl-2">
          <span className="block text-[13px] text-muted">
            Fase{" "}
            {/* Na fonte pixelada, 5 e 7 se confundem com S e 1. */}
            <span className="font-mono text-[12px] font-semibold">
              {current + 1}/{phases.length}
            </span>
          </span>
          <span className="mt-1.5 block whitespace-nowrap text-[15px] text-text max-[359px]:text-[13px]">{phase.name}</span>
        </p>

        <div data-buddy-slot aria-hidden className="relative h-full self-stretch">
          <span className="absolute inset-x-0 bottom-0 h-1 bg-line" />
          <PixelHero className="hud-hero absolute bottom-1 left-1/2 -translate-x-1/2" />
        </div>

        <button
          type="button"
          onClick={openBoard}
          aria-label={label}
          aria-haspopup="dialog"
          className="flex h-full flex-col items-end justify-center focus-visible:!-outline-offset-4 gap-1.5 pr-3 max-[359px]:pr-2"
        >
          <span aria-hidden className="font-pixel text-[13px] uppercase leading-none text-muted">
            Conquistas
          </span>
          <Trophies done={done} flash={flash} />
        </button>
      </div>

      {/* Desktop: widget no canto esquerdo e controles no direito, espelhados. */}
      <button
        type="button"
        onClick={openBoard}
        aria-label={label}
        aria-haspopup="dialog"
        data-phase={phase.id}
        data-hero={hero}
        className="pixel-box hud-move fixed bottom-5 left-[var(--gutter)] z-40 hidden w-[180px] flex-col gap-1.5 px-2.5 py-2.5 text-left min-[1100px]:data-[hero=true]:bottom-[calc(3dvh+36px)] min-[1100px]:data-[hero=true]:left-[calc(var(--gutter)+36px)] min-[1400px]:w-[300px] min-[1400px]:px-3 lg:flex"
      >
        <span aria-hidden className="flex items-center gap-2 font-pixel text-[15px] uppercase leading-none text-text">
          <span className="mx-px size-3 bg-[var(--phase)]" />
          {phase.name}
        </span>
        <span aria-hidden className="flex items-center gap-2 font-pixel text-[13px] uppercase leading-none text-muted min-[1400px]:gap-2.5">
          Conquistas
          <Trophies done={done} flash={flash} className="max-[1399px]:size-3.5" />
        </span>
        <span aria-hidden className="hidden text-[14px] leading-tight text-muted min-[1400px]:block">
          {next ? `Próxima: ${achievements[next].how}` : "Zerou, mano!"}
        </span>
      </button>

      <div
        data-hero={hero}
        className="hud-move fixed bottom-5 right-[calc(var(--gutter)+60px)] z-40 hidden min-[1100px]:data-[hero=true]:bottom-[calc(3dvh+36px)] min-[1100px]:data-[hero=true]:right-[calc(var(--gutter)+36px)] lg:block"
      >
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
        className="hud-float pixel-btn fixed bottom-[calc(var(--hud)+12px)] right-[var(--gutter)] z-40 size-12 justify-center !p-0 lg:bottom-5"
      >
        <ArrowUp size={20} weight="bold" aria-hidden />
      </button>

      {/* Aviso: no alto no desktop e no hero (para não cobrir os botões); no resto do celular, faixa colada em cima da barra. */}
      <div
        role="status"
        aria-live="polite"
        className={`pointer-events-none fixed inset-x-0 top-[84px] z-[70] flex justify-center px-5 ${hero ? "" : "max-lg:bottom-[var(--hud)] max-lg:top-auto max-lg:z-[41] max-lg:px-0"}`}
      >
        {notice && (
          <p
            key={notice.id}
            className={`pop-in pixel-box inline-flex items-center gap-3 px-4 py-2.5 ${hero ? "" : "max-lg:h-12 max-lg:w-full max-lg:justify-center max-lg:border-x-0 max-lg:py-0 max-lg:shadow-none"}`}
          >
            <Trophy size={22} weight="fill" className="shrink-0 text-red" aria-hidden />
            <span className="text-left font-pixel text-[13px] uppercase leading-tight text-text">
              <span className="block text-accent-text">{notice.title}</span>
              {notice.body}
            </span>
          </p>
        )}
      </div>

      <Achievements
        ref={board}
        onClose={() => {
          // O foco volta ao botão que abriu, sem rolar a página.
          opener.current?.focus({ preventScroll: true });
        }}
      />
    </>
  );
}
