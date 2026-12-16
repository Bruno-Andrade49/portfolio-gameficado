import { attributes, profile } from "@/data/profile";
import { Dialogue } from "./Dialogue";
import { SectionHead } from "./kit";
import { PixelPortrait } from "./PixelPortrait";
import { Reveal } from "./reveal";

const half = Math.ceil(attributes.length / 2);

/** Ficha do personagem: retrato no eixo, atributos espelhados e a história em falas. */
export function About() {
  return (
    <section id="sobre" aria-labelledby="sobre-titulo" className="relative px-[var(--gutter)] py-24 md:py-36">
      <SectionHead id="sobre-titulo" title="Personagem" />

      <Reveal className="pixel-box mx-auto mt-12 max-w-[1080px] p-5 sm:p-8 md:mt-16 lg:p-12">
        <div className="grid grid-cols-2 items-center gap-x-5 gap-y-8 md:grid-cols-[1fr_auto_1fr] md:gap-x-8 lg:gap-x-14">
          <div className="col-span-2 flex flex-col items-center text-center md:col-span-1 md:col-start-2 md:row-start-1">
            <div className="border-2 border-line bg-panel-2 p-3 pb-0">
              <PixelPortrait className="block size-[180px] lg:size-[220px]" />
            </div>
            <p className="mt-5 font-pixel text-[24px] uppercase leading-none text-text">{profile.name}</p>
            <p className="mt-2 text-[19px] text-muted">{profile.role}</p>
          </div>
          <Bars items={attributes.slice(0, half)} side="left" />
          <Bars items={attributes.slice(half)} side="right" />
        </div>
      </Reveal>

      <Reveal className="mt-16 md:mt-20">
        <Dialogue name="Bruno" pages={[profile.bio, ...profile.about]} />
      </Reveal>
    </section>
  );
}

/** As barras crescem a partir do retrato, em espelho. */
function Bars({ items, side }: { items: typeof attributes; side: "left" | "right" }) {
  const left = side === "left";
  return (
    <ul
      aria-label={left ? "Atributos, primeira parte" : "Atributos, segunda parte"}
      className={`grid gap-5 md:row-start-1 ${left ? "md:col-start-1" : "md:col-start-3"}`}
    >
      {items.map((a) => (
        <li key={a.name}>
          <span className="sr-only">{`${a.name}: nível ${a.level} de 10`}</span>
          <span
            aria-hidden
            className={`flex justify-between gap-2 font-pixel text-[14px] uppercase text-text lg:text-[17px] ${left ? "md:flex-row-reverse" : ""}`}
          >
            <span className="whitespace-nowrap">{a.name}</span>
            <span className="font-mono font-semibold text-accent-text">{a.level}</span>
          </span>
          <span data-avoid aria-hidden className={`mt-2 flex gap-[3px] ${left ? "md:flex-row-reverse" : ""}`}>
            {Array.from({ length: 10 }, (_, n) => (
              <span key={n} className={`h-3 flex-1 ${n < a.level ? "bg-accent" : "bg-line"}`} />
            ))}
          </span>
        </li>
      ))}
    </ul>
  );
}
