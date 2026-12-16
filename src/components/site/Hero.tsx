"use client";

import {
  DownloadSimple,
  EnvelopeSimple,
  SquaresFour,
} from "@phosphor-icons/react";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { attributes, profile } from "@/data/profile";
import { BLUEPRINT_EVENT, gsap, markSceneReady, MQ, onIntro, useGsap } from "@/lib/motion";
import { unlock } from "@/lib/game";
import type { Slot } from "./HeroCore";
import { SceneBoundary } from "./SceneBoundary";
import { scrollToTarget } from "./SmoothScroll";

// A cena 3D é pesada (three.js): só carrega no navegador, depois do HTML do hero.
const HeroCore = dynamic(
  () =>
    import("./HeroCore").catch(() => {
      markSceneReady();
      return { default: () => null };
    }),
  { ssr: false },
);

const WORDS = ["Bruno", "Andrade"];
const STATS = attributes.slice(0, 4);

/** Cantos em colchete pixelado, como a mira de um HUD. */
function Corners() {
  const base = "absolute size-6 border-red md:size-8";
  return (
    <div
      aria-hidden
      className="hero-fade pointer-events-none absolute inset-x-[var(--gutter)] bottom-[calc(3dvh+var(--hud))] top-[calc(68px+1dvh)]"
    >
      <span className={`${base} left-0 top-0 border-l-4 border-t-4`} />
      <span className={`${base} right-0 top-0 border-r-4 border-t-4`} />
      <span className={`${base} bottom-0 left-0 border-b-4 border-l-4`} />
      <span className={`${base} bottom-0 right-0 border-b-4 border-r-4`} />
    </div>
  );
}

/** Painel de HUD; "side" alinha o texto para fora, espelhando o par. */
function Panel({
  side,
  label,
  children,
}: {
  side: "left" | "right";
  label: string;
  children: ReactNode;
}) {
  return (
    <div
      className={`pixel-box px-3 py-2 ${side === "right" ? "text-right" : ""}`}
    >
      <p className="font-pixel text-[13px] uppercase tracking-[0.12em] text-red">
        {label}
      </p>
      <div className="mt-0.5 font-pixel text-[15px] uppercase leading-tight text-fg">
        {children}
      </div>
    </div>
  );
}

/** Barra de atributo em 10 segmentos, com os níveis reais do perfil. */
function Stat({ name, level }: { name: string; level: number }) {
  return (
    <li className="flex flex-col items-center gap-2.5">
      <span className="font-pixel text-[13px] uppercase tracking-[0.1em] text-fg-2">
        {name} <span className="font-mono font-semibold text-fg">{level}</span>
      </span>
      <span data-avoid
        role="img"
        aria-label={`${name}: nível ${level} de 10`}
        className="flex gap-[3px]"
      >
        {Array.from({ length: 10 }, (_, n) => (
          <span
            key={n}
            data-seg
            className={`h-2.5 w-2 ${n < level ? "bg-red" : "bg-fg/15"}`}
          />
        ))}
      </span>
    </li>
  );
}

/** Botão de menu de jogo; a tecla de atalho só aparece onde há teclado. */
const btn = "pixel-btn justify-center min-h-[46px] !px-1 !py-2.5 !text-[13px] uppercase max-[359px]:!text-[11px] md:!px-4 md:!text-[15px] [&>svg]:hidden md:[&>svg]:inline";
const Kbd = ({ k }: { k: string }) => (
  <span
    aria-hidden
    className="kbd hidden !h-6 !min-w-6 !text-[11px] md:inline-grid"
  >
    {k}
  </span>
);

/**
 * Hero como tela de título de jogo: a ilha 3D no eixo, HUD espelhado em volta,
 * atributos, comandos com atalho de teclado e o modo planta da ilha.
 */
export function Hero() {
  const cvRef = useRef<HTMLAnchorElement>(null);
  const [mode, setMode] = useState<"idle" | "plan" | "render">("idle");
  const slotRef = useRef<HTMLDivElement>(null);
  const [slot, setSlot] = useState<Slot>(null);

  // Mede o espaço livre reservado para a ilha; a cena 3D se encaixa nele em qualquer tela.
  useEffect(() => {
    const el = slotRef.current;
    const stage = el?.closest("section");
    if (!el || !stage) return;
    const measure = () => {
      const a = el.getBoundingClientRect();
      const b = stage.getBoundingClientRect();
      setSlot({ top: a.top - b.top, height: a.height });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    ro.observe(stage);
    return () => ro.disconnect();
  }, []);
  const total = WORDS.join("").length;

  // Modo planta: cada clique na ilha (ou Q) alterna.
  useEffect(() => {
    const onToggle = () => {
      setMode((m) => (m === "plan" ? "render" : "plan"));
      unlock("designer");
    };
    window.addEventListener(BLUEPRINT_EVENT, onToggle);
    return () => window.removeEventListener(BLUEPRINT_EVENT, onToggle);
  }, []);

  // Atalhos de teclado, como num menu de jogo. Só valem depois da abertura (preloader).
  useEffect(() => {
    let ready = false;
    const stopIntro = onIntro(() => (ready = true));
    const onKey = (e: KeyboardEvent) => {
      if (!ready || e.defaultPrevented || e.isComposing) return;
      if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey || e.repeat) return;
      // São comandos da tela de título: não valem com o menu aberto nem depois de rolar para fora dela.
      if (window.scrollY > window.innerHeight / 2 || document.querySelector("dialog[open]")) return;
      const el = e.target as HTMLElement | null;
      if (el?.closest("input, textarea, select, [contenteditable], [role=textbox]")) return;
      const key = e.key.toLowerCase();
      if (key === "q") window.dispatchEvent(new Event(BLUEPRINT_EVENT));
      else if (key === "e" && profile.email)
        window.location.href = `mailto:${profile.email}`;
      else if (key === "c") cvRef.current?.click();
      else if (key === "p") scrollToTarget("#projetos");
    };
    window.addEventListener("keydown", onKey);
    return () => {
      stopIntro();
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  const ref = useGsap<HTMLElement>((mm, root) => {
    const chars = gsap.utils.toArray<HTMLElement>("[data-char]", root);
    const fades = gsap.utils.toArray<HTMLElement>(".hero-fade", root);
    const segs = gsap.utils.toArray<HTMLElement>("[data-seg]", root);

    mm.add(MQ.motion, () => {
      const fromCenter = (_: number, el: Element) =>
        Math.abs(Number((el as HTMLElement).dataset.i) - (total - 1) / 2) *
        0.05;
      const intro = gsap.timeline({
        paused: true,
        defaults: { ease: "reveal" },
      });
      intro
        .fromTo(
          fades,
          { opacity: 0, y: 12 },
          { opacity: 1, y: 0, duration: 0.8, stagger: 0.05 },
          0.6,
        )
        .fromTo(
          chars,
          { y: 0, yPercent: 102 },
          { y: 0, yPercent: 0, duration: 1.1, stagger: fromCenter },
          0.9,
        )
        // As barras enchem segmento a segmento, em degraus, como num jogo.
        .fromTo(
          segs,
          { opacity: 0 },
          { opacity: 1, duration: 0.01, stagger: 0.022, ease: "none" },
          1.5,
        );
      return onIntro(() => intro.play());
    });

    mm.add(MQ.reduce, () => {
      gsap.set([...chars, ...fades, ...segs], { clearProps: "all" });
    });
  });

  let i = 0;

  return (
    <section
      ref={ref}
      id="inicio"
      aria-labelledby="hero-name"
      className="relative h-[100dvh] min-h-[640px] tight:min-h-[520px] overflow-clip [@media(max-height:500px)_and_(min-width:640px)]:min-h-[470px]"
    >
      <SceneBoundary>
        <HeroCore slot={slot} plan={mode === "plan"} />
      </SceneBoundary>

      {/* Scanlines de CRT, bem sutis, só neste palco. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[repeating-linear-gradient(to_bottom,var(--scanline)_0_1px,transparent_1px_3px)]"
      />

      <Corners />

      {/* Camada de conteúdo em coluna: HUD, espaço livre da ilha e base, tudo no eixo. */}
      <div className="pointer-events-none relative flex h-full flex-col px-[calc(var(--gutter)+20px)] pb-[calc(3dvh+28px+var(--hud))] pt-[calc(68px+1dvh+20px)] tight:pb-[calc(1dvh+24px+var(--hud))] md:px-[calc(var(--gutter)+36px)] md:pb-[calc(3dvh+36px+var(--hud))] md:pt-[calc(68px+1dvh+28px)]">
        {/* HUD espelhado no alto. */}
        <div className="pointer-events-none flex justify-center md:justify-between lg:-mb-[72px] [@media(max-height:500px)_and_(min-width:768px)]:-mb-[72px]">
          <div className="hero-fade hidden md:block">
            <Panel side="left" label="P1">
              Rank: pleno
              <span className="block text-[13px] text-fg-2">
                Classe: full-stack
              </span>
            </Panel>
          </div>
          {/* No celular o status vira uma linha só, para a ilha ganhar altura. */}
          <p className="hero-fade pixel-box inline-flex items-center gap-2 px-3 py-1.5 font-pixel text-[14px] uppercase md:hidden">
            {profile.availability && <span aria-hidden className="blink size-2 bg-red" />}
            {profile.availability ? "Disponível" : "Em missão"}
          </p>
          <div className="hero-fade hidden md:block">
            <Panel side="right" label="Status">
              <span className="inline-flex items-center gap-2">
                {profile.availability && (
                  <span aria-hidden className="blink size-2 bg-red" />
                )}
                {profile.availability ? "Disponível" : "Em missão"}
              </span>
              <span className="block text-[13px] text-fg-2">
                {profile.location}
              </span>
            </Panel>
          </div>
        </div>

        <div ref={slotRef} aria-hidden className="mt-4 min-h-[140px] flex-1 tight:mt-2 tight:min-h-[130px] cramped:min-h-[110px] md:mt-0" />

        {/* Base: dica, nome, atributos e comandos, tudo no eixo. */}
        <div className="pointer-events-none flex flex-col items-center text-center [container-type:inline-size]">
          <p className="hero-fade mt-6 font-pixel text-[13px] uppercase tracking-[0.14em] text-fg-2 tight:mt-2">
            {mode === "idle" ? (
              <span className="blink">▶ <span className="md:hidden">Toque na ilha</span><span className="hidden md:inline">Clique na ilha ou aperte Q</span></span>
            ) : (
              <>
                Modo <span className="text-red">{mode === "plan" ? "Planta" : "Render"}</span>
                <span className="hidden md:inline"><span className="mx-2 opacity-50">·</span>Q alterna</span>
              </>
            )}
          </p>

          <h1
            id="hero-name"
            aria-label={profile.name}
            className="t-game mt-6 tight:mt-3 flex flex-col md:mt-8 [@media(max-height:780px)]:md:mt-5 items-center text-[calc(100cqw/4.6)] cramped:text-[calc(100cqw/5.2)] md:flex-row md:gap-[0.4em] md:text-[min(calc(100cqw/8.1),11dvh)]"
          >
            {WORDS.map((w, wi) => (
              <span
                key={w}
                aria-hidden
                data-word={wi}
                className="line-mask flex"
              >
                {Array.from(w).map((c) => {
                  const n = i++;
                  return (
                    <span
                      key={n}
                      data-char
                      data-i={n}
                      className="hero-char inline-block"
                    >
                      {c}
                    </span>
                  );
                })}
              </span>
            ))}
          </h1>

          <p className="hero-fade mt-5 tight:mt-3 font-pixel text-[14px] uppercase leading-relaxed tracking-[0.08em] text-fg-2 max-[359px]:text-[13px] max-[359px]:tracking-normal md:mt-7 md:text-[17px]">
            <span className="block md:inline">{profile.role}</span>
            <span className="mx-3 hidden text-red md:inline">/</span>
            <span className="block md:inline">Vue 3 e Nuxt</span>
          </p>

          <ul
            aria-label="Atributos"
            className="hero-fade mt-8 hidden gap-x-12 md:grid md:grid-cols-4 [@media(max-height:780px)]:!hidden"
          >
            {STATS.map((s) => (
              <Stat key={s.name} name={s.name} level={s.level} />
            ))}
          </ul>

          {/* C, E, P na mesma ordem visual e de foco; a principal no centro. No celular, sem ícones para caber em linha. */}
          <div className="hero-fade pointer-events-auto mt-8 tight:mt-4 grid w-full max-w-[360px] grid-cols-[1fr_1.25fr_1fr] gap-2 md:flex md:w-auto md:max-w-none md:justify-center md:gap-4">
            <a
              ref={cvRef}
              href={profile.resume}
              download
              className={btn}
              aria-keyshortcuts="C"
            >
              <Kbd k="C" />
              <DownloadSimple size={16} weight="bold" /> Currículo
            </a>
            {profile.email && (
              <a
                href={`mailto:${profile.email}`}
                className={btn}
                data-variant="primary"
                aria-keyshortcuts="E"
              >
                <Kbd k="E" />
                <EnvelopeSimple size={16} weight="bold" /> Falar comigo
              </a>
            )}
            <a href="#projetos" className={btn} aria-keyshortcuts="P">
              <Kbd k="P" />
              <SquaresFour size={16} weight="bold" /> Projetos
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
