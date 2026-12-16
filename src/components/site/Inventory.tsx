import { skills } from "@/data/experience";
import { SectionHead, Slots } from "./kit";
import { Reveal } from "./reveal";

export function Inventory() {
  return (
    <section id="competencias" aria-labelledby="competencias-titulo" className="relative px-[var(--gutter)] py-24 md:py-36">
      <SectionHead id="competencias-titulo" title="Inventário">
        As ferramentas e práticas que levo para cada projeto.
      </SectionHead>
      <div className="mx-auto mt-12 grid max-w-[1080px] gap-4 md:mt-16 md:grid-cols-2 md:gap-6">
        {skills.map((s) => (
          <Reveal key={s.group} className="pixel-box flex flex-col items-center px-4 py-8 text-center sm:px-8">
            <h3 className="font-pixel text-[20px] uppercase text-accent-text">{s.group}</h3>
            <Slots label={s.group} items={s.items} className="mt-5" />
          </Reveal>
        ))}
      </div>
    </section>
  );
}
