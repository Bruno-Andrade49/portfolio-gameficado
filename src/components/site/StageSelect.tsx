"use client";

import { CaretLeft, CaretRight } from "@phosphor-icons/react";
import Image from "next/image";
import { useRef, useState, type KeyboardEvent } from "react";
import { worlds } from "@/data/projects";
import type { Project } from "@/lib/projects";
import { seeProject } from "@/lib/game";
import { ScrollTrigger } from "@/lib/motion";
import { Slots } from "./kit";
import { ProjectLinks } from "./ui";

const CATEGORY_LABEL = { fullstack: "Full-stack", backend: "Back-end", frontend: "Front-end" } as const;

/** Projetos sem print (back-end) ganham uma tela de título na cor do mundo deles. */
const artStyle = (p: Project) => ({
  background: `repeating-linear-gradient(to bottom, rgb(0 0 0 / 0.16) 0 3px, transparent 3px 6px), color-mix(in srgb, ${worlds.find((w) => w.id === p.worldId)?.color ?? "#777"} 72%, black)`,
});

/** Seleção de fase: miniaturas como abas e um monitor com o projeto escolhido. */
export function StageSelect({ projects }: { projects: Project[] }) {
  const [current, setCurrent] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const n = projects.length;

  const select = (i: number, focus = false) => {
    const next = (i + n) % n;
    setCurrent(next);
    // Ver cinco projetos rende uma conquista. O que já estava aberto entra na conta junto com a primeira escolha.
    seeProject(projects[current].slug);
    seeProject(projects[next].slug);
    if (focus) tabs.current[next]?.focus();
    // A altura da seção muda com o projeto: as animações de baixo precisam recalcular.
    requestAnimationFrame(() => ScrollTrigger.refresh());
  };

  const onKey = (e: KeyboardEvent) => {
    const to = { ArrowRight: current + 1, ArrowLeft: current - 1, Home: 0, End: n - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    select(to, true);
  };

  const arrow = "pixel-btn size-[52px] shrink-0 justify-center !p-0";

  return (
    <div className="mx-auto max-w-[1080px]">
      <div
        role="tablist"
        aria-label="Escolha um projeto"
        onKeyDown={onKey}
        className="mx-auto flex max-w-[520px] flex-wrap justify-center gap-2 lg:max-w-none lg:flex-nowrap"
      >
        {projects.map((p, i) => (
          <button
            key={p.slug}
            ref={(el) => {
              tabs.current[i] = el;
            }}
            type="button"
            role="tab"
            id={`fase-${p.slug}`}
            aria-controls={`tela-${p.slug}`}
            aria-selected={i === current}
            aria-label={p.title}
            title={p.title}
            tabIndex={i === current ? 0 : -1}
            onClick={() => select(i)}
            className="stage-tile relative aspect-square w-[calc((100%-2rem)/5)] lg:w-auto lg:flex-1 overflow-clip border-2 border-line bg-panel-2"
          >
            {p.images.length ? (
              <Image src={p.cover} alt="" fill sizes="110px" className="object-cover object-top" />
            ) : (
              <span data-art className="absolute inset-0 grid place-items-center font-pixel text-[24px] uppercase text-white" style={artStyle(p)}>
                {p.title.slice(0, 2)}
              </span>
            )}
          </button>
        ))}
      </div>

      {projects.map((p, i) => (
        <article
          key={p.slug}
          role="tabpanel"
          id={`tela-${p.slug}`}
          aria-labelledby={`fase-${p.slug}`}
          hidden={i !== current}
          data-project={p.slug}
          className="mt-8 md:mt-12"
        >
          <div className="flex items-center justify-center gap-6 lg:gap-10">
            <button type="button" onClick={() => select(i - 1)} aria-label="Projeto anterior" className={`${arrow} !hidden md:!inline-flex`}>
              <CaretLeft size={22} weight="bold" />
            </button>
            <div className="w-full max-w-[780px]">
              <div className="pixel-box p-2 sm:p-3">
                <div className="channel relative aspect-[16/10] overflow-clip bg-panel-2">
                  {p.images.length ? (
                    <Image
                      src={p.cover}
                      alt={`Tela do projeto ${p.title}`}
                      fill
                      sizes="(min-width: 860px) 760px, 92vw"
                      className="object-cover object-top"
                    />
                  ) : (
                    <div aria-hidden className="absolute inset-0 grid place-items-center p-6" style={artStyle(p)}>
                      <span className="text-center font-pixel text-[clamp(30px,8vw,84px)] uppercase leading-none text-white">
                        {p.title}
                      </span>
                    </div>
                  )}
                </div>
              </div>
              {/* Pé do monitor */}
              <div aria-hidden className="mx-auto h-5 w-16 bg-line" />
              <div aria-hidden className="mx-auto h-2 w-40 bg-line" />
            </div>
            <button type="button" onClick={() => select(i + 1)} aria-label="Próximo projeto" className={`${arrow} !hidden md:!inline-flex`}>
              <CaretRight size={22} weight="bold" />
            </button>
          </div>

          <div className="mt-8 grid grid-cols-[52px_minmax(0,1fr)_52px] items-center gap-3 text-center md:grid-cols-1">
            <button type="button" onClick={() => select(i - 1)} aria-label="Projeto anterior" className={`${arrow} md:!hidden`}>
              <CaretLeft size={22} weight="bold" />
            </button>
            <div>
              <h3 className="font-pixel text-[clamp(17px,5.6vw,48px)] uppercase leading-none text-fg [overflow-wrap:anywhere] [text-wrap:balance]">{p.title}</h3>
              <p className="mt-3 text-[19px] text-fg-2">
                {CATEGORY_LABEL[p.category]}, {p.year}
              </p>
            </div>
            <button type="button" onClick={() => select(i + 1)} aria-label="Próximo projeto" className={`${arrow} md:!hidden`}>
              <CaretRight size={22} weight="bold" />
            </button>
          </div>

          <div className="mx-auto mt-5 flex max-w-[720px] flex-col items-center text-center">
            <p className="max-w-[58ch] text-[21px] leading-[1.4] text-fg-2 [text-wrap:pretty]">{p.summary}</p>
            {p.highlights.length > 0 && (
              <ul className="mt-5 grid gap-2 text-left text-[20px] leading-[1.4] text-fg-2">
                {p.highlights.map((h) => (
                  <li key={h} className="flex gap-3">
                    <span aria-hidden className="mt-[0.65em] size-1.5 shrink-0 bg-red" />
                    {h}
                  </li>
                ))}
              </ul>
            )}
            <Slots label="Tecnologias" items={p.tags} className="mt-6" />
            <ProjectLinks project={p} />
          </div>
        </article>
      ))}
    </div>
  );
}
