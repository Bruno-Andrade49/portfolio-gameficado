"use client";

import { CaretLeft, CaretRight } from "@phosphor-icons/react";
import { useEffect, useRef, useState } from "react";
import { MQ } from "@/lib/motion";

const DONE = Number.POSITIVE_INFINITY;

/** Caixa de diálogo de RPG: o texto é digitado; tocar nele mostra tudo de uma vez. */
export function Dialogue({ name, pages }: { name: string; pages: string[] }) {
  const box = useRef<HTMLDivElement>(null);
  const [page, setPage] = useState(0);
  const [shown, setShown] = useState(DONE);
  const text = pages[page];
  const typing = shown < text.length;

  // A primeira fala começa assim que a caixa aparece, ainda transparente pelo Reveal.
  useEffect(() => {
    if (!box.current || !window.matchMedia(MQ.motion).matches) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        setShown(0);
        io.disconnect();
      },
    );
    io.observe(box.current);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!typing) return;
    const t = setInterval(() => setShown((n) => n + 3), 24);
    return () => clearInterval(t);
  }, [typing, page]);

  const go = (step: number) => {
    setPage((p) => p + step);
    setShown(window.matchMedia(MQ.motion).matches ? 0 : DONE);
  };

  const nav = "pixel-btn min-h-[46px] min-w-[46px] justify-center";
  return (
    <div ref={box} className="pixel-box relative mx-auto max-w-[860px] px-5 pb-5 pt-10 sm:px-10 sm:pb-8 sm:pt-12">
      <p data-avoid className="absolute left-1/2 top-0 -translate-x-1/2 -translate-y-1/2 border-2 border-line bg-accent px-4 py-1 font-pixel text-[16px] uppercase text-white">
        {name}
      </p>

      {/* Todas as falas ocupam a mesma célula: a caixa tem sempre a altura da maior. */}
      <div className="grid text-[21px] leading-[1.4] text-text md:text-[24px]" onClick={() => setShown(DONE)}>
        {pages.map((p) => (
          <p key={p} aria-hidden className="invisible col-start-1 row-start-1">
            {p}
          </p>
        ))}
        <div className="col-start-1 row-start-1" aria-live="polite">
          <p className="sr-only">{text}</p>
          <p aria-hidden>
            {text.slice(0, shown)}
            <span className="opacity-0">{text.slice(shown)}</span>
          </p>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-[1fr_auto_1fr] items-center gap-4">
        <button type="button" onClick={() => go(-1)} disabled={page === 0} className={`${nav} justify-self-start disabled:opacity-35`}>
          <CaretLeft size={16} weight="bold" /> <span className="sr-only sm:not-sr-only">Voltar</span>
        </button>
        <span className="flex gap-2" role="img" aria-label={`Fala ${page + 1} de ${pages.length}`}>
          {pages.map((p, i) => (
            <span key={p} className={`size-2.5 ${i === page ? "bg-accent" : "bg-line"}`} />
          ))}
        </span>
        <button
          type="button"
          onClick={() => go(1)}
          disabled={page === pages.length - 1}
          className={`${nav} justify-self-end disabled:opacity-35`}
        >
          <span className="sr-only sm:not-sr-only">Continuar</span> <CaretRight size={16} weight="bold" />
        </button>
      </div>
    </div>
  );
}
