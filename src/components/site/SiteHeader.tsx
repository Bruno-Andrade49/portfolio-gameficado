"use client";

import { EnvelopeSimple, List } from "@phosphor-icons/react";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { ThemeToggle } from "@/components/ThemeToggle";
import { profile } from "@/data/profile";
import { MQ, PHASE_EVENT } from "@/lib/motion";
import { BuddyToggle } from "./Buddy";
import { PixelPortrait } from "./PixelPortrait";
import { getLenis, scrollToTarget } from "./SmoothScroll";

const LINKS = [
  { href: "#sobre", label: "Sobre", phases: ["sobre"] },
  { href: "#experiencia", label: "Experiência", phases: ["experiencia"] },
  { href: "#projetos", label: "Projetos", phases: ["projetos", "tcc"] },
  { href: "#competencias", label: "Competências", phases: ["competencias"] },
  { href: "#contato", label: "Contato", phases: ["contato"] },
];
/** No desktop, Contato vira o botão da direita. */
const TABS = LINKS.slice(0, -1);

export function SiteHeader() {
  const bar = useRef<HTMLDivElement>(null);
  const menu = useRef<HTMLDialogElement>(null);
  const [phase, setPhase] = useState("inicio");

  useEffect(() => {
    const onPhase = (e: Event) => setPhase((e as CustomEvent<string>).detail);
    window.addEventListener(PHASE_EVENT, onPhase);
    return () => window.removeEventListener(PHASE_EVENT, onPhase);
  }, []);

  // Some ao descer, volta ao subir. Escreve direto no DOM, sem re-render.
  useEffect(() => {
    let last = window.scrollY;
    const update = () => {
      const el = bar.current;
      const y = window.scrollY;
      if (!el) return;
      const hide = y === last ? el.dataset.hidden === "true" : y > last && y > 240;
      last = y;
      el.setAttribute("data-hidden", String(hide));
      // Fora da tela (ou atrás do loading, que o libera ao abrir) sai da navegação por teclado.
      el.inert = hide || document.documentElement.classList.contains("preload");
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  // No desktop os links estão no header: o menu não pode ficar aberto ao alargar a tela.
  useEffect(() => {
    const mq = window.matchMedia(MQ.desktop);
    const close = () => menu.current?.close();
    mq.addEventListener("change", close);
    return () => mq.removeEventListener("change", close);
  }, []);

  const open = () => {
    menu.current?.showModal();
    getLenis()?.stop();
  };
  const go = (e: MouseEvent, href: string) => {
    e.preventDefault();
    menu.current?.close();
    getLenis()?.start();
    history.pushState(null, "", href);
    scrollToTarget(href);
  };

  return (
    <>
      <div ref={bar} className="site-header pointer-events-none fixed inset-x-0 top-0 z-50">
        <header className="grid grid-cols-[1fr_auto] items-center gap-4 px-[var(--gutter)] pt-4 lg:grid-cols-[1fr_auto_1fr] [&>*]:pointer-events-auto">
          <a
            href="#inicio"
            aria-label={`${profile.name}, voltar ao início`}
            className="pixel-box group flex h-12 items-center gap-3 justify-self-start pr-4 hover:border-red focus-visible:border-red"
          >
            <span aria-hidden className="grid h-full w-[46px] place-items-end justify-center overflow-clip border-r-2 border-line bg-[#e2b04a]">
              <PixelPortrait className="size-10" />
            </span>
            <span className="font-pixel text-[17px] uppercase leading-none text-text">{profile.name}</span>
          </a>

          <nav aria-label="Seções" className="hidden lg:block">
            <ul className="pixel-box flex h-12 divide-x-2 divide-line">
              {TABS.map((l) => (
                <li key={l.href} className="h-full">
                  <a
                    href={l.href}
                    data-phase={l.phases[0]}
                    aria-current={l.phases.includes(phase) ? "true" : undefined}
                    className="nav-tab flex h-full items-center px-4 font-pixel text-[16px] uppercase leading-none xl:px-5"
                  >
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="flex items-center gap-3 justify-self-end">
            <ThemeToggle className="pixel-btn size-12 justify-center !p-0" />
            <a href="#contato" className="pixel-btn !hidden h-12 lg:!inline-flex" data-variant="primary">
              <EnvelopeSimple size={18} weight="bold" aria-hidden /> Contato
            </a>
            <button type="button" onClick={open} aria-haspopup="dialog" aria-label="Abrir menu" className="pixel-btn size-12 justify-center !p-0 lg:!hidden">
              <List size={22} weight="bold" aria-hidden />
            </button>
          </div>
        </header>
      </div>

      {/* Menu de pausa */}
      <dialog ref={menu} aria-label="Menu" onClose={() => getLenis()?.start()} className="pause-menu" data-lenis-prevent>
        <div className="flex min-h-full flex-col items-center justify-center gap-10 px-[var(--gutter)] py-10 text-center">
          <p aria-hidden className="blink font-pixel text-[16px] uppercase tracking-[0.14em] text-red">
            Pausa
          </p>
          <nav aria-label="Seções">
            <ul className="grid gap-1">
              {LINKS.map((l) => (
                <li key={l.href}>
                  <a
                    href={l.href}
                    onClick={(e) => go(e, l.href)}
                    className="inline-flex min-h-[56px] items-center font-pixel text-[clamp(28px,9vw,44px)] uppercase leading-none"
                  >
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <div className="flex flex-wrap justify-center gap-3">
            <button type="button" onClick={() => menu.current?.close()} className="pixel-btn min-h-[46px]" data-variant="primary">
              Continuar
            </button>
            <BuddyToggle className="pixel-btn min-h-[46px]" withLabel />
          </div>
        </div>
      </dialog>
    </>
  );
}
