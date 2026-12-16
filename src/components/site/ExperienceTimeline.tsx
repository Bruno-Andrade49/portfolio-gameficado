import { ArrowUpRight, CaretDoubleUp, CheckSquare } from "@phosphor-icons/react/dist/ssr";
import Image from "next/image";
import { Fragment } from "react";
import { education, jobs, languages, type Job } from "@/data/experience";
import { SectionHead, Slots, Trail } from "./kit";
import { Reveal } from "./reveal";

export function ExperienceTimeline() {
  return (
    <section id="experiencia" aria-labelledby="experiencia-titulo" className="relative scroll-mt-16 px-[var(--gutter)] py-20 md:py-36">
      <SectionHead id="experiencia-titulo" title="Missões">
        Quatro anos construindo produtos web. Hoje toco a minha própria empresa, a BarrosSoftware.
      </SectionHead>

      <ol className="mx-auto mt-14 max-w-[920px]">
        {jobs.map((job) => (
          <li key={job.id}>
            <Trail />
            <Reveal className="pixel-box p-5 sm:p-8 md:p-12">
              <JobPanel job={job} />
            </Reveal>
          </li>
        ))}
        <li>
          <Trail />
          <Reveal className="pixel-box p-5 sm:p-8 md:p-12">
            <EducationPanel />
          </Reveal>
        </li>
      </ol>
    </section>
  );
}

function JobPanel({ job }: { job: Job }) {
  // Galeria sempre em fileiras completas: pares em 2x2, trios em linha. Abaixo de 640px vira carrossel
  // que sangra até as bordas do painel (-mx-5 cancela o p-5).
  const pairs = (job.gallery?.length ?? 0) % 2 === 0;
  return (
    <article className="flex flex-col items-center text-center">
      <header className="flex flex-col items-center">
        <p className="flex items-center gap-2 font-pixel text-[13px] uppercase text-text">
          {job.current ? (
            <span aria-hidden className="blink size-3 bg-red" />
          ) : (
            <CheckSquare size={18} weight="fill" className="text-red" aria-hidden />
          )}
          {job.current ? "Missão em andamento" : "Missão concluída"}
        </p>
        <h3 className="mt-4 font-pixel uppercase leading-none text-text text-balance [overflow-wrap:anywhere] text-[clamp(28px,5vw,52px)]">
          {job.company}
        </h3>
        <p className="mt-4 flex flex-col items-center gap-1 text-[19px] text-muted sm:flex-row sm:flex-wrap sm:justify-center sm:gap-x-3">
          <span>{job.period}</span>
          {job.team && <span>{job.team}</span>}
          <span>{job.location}</span>
        </p>
        {job.href && (
          <a href={job.href} target="_blank" rel="noreferrer" className="pixel-btn mt-6 min-h-[46px]" data-variant="primary">
            Visitar o site
            <ArrowUpRight size={18} weight="bold" aria-hidden />
          </a>
        )}
      </header>

      <div className="mt-10 w-full">
        {job.roles.map((r, i) => (
          <Fragment key={r.title}>
            {i > 0 && (
              <div aria-hidden className="my-10 flex items-center gap-4">
                <span className="h-[2px] flex-1 bg-line" />
                <span className="flex items-center gap-2 font-pixel text-[14px] uppercase text-red">
                  <CaretDoubleUp size={16} weight="bold" />
                  Level up
                </span>
                <span className="h-[2px] flex-1 bg-line" />
              </div>
            )}
            <div>
              <h4 className="font-pixel text-[20px] uppercase leading-tight text-text text-balance md:text-[22px]">{r.title}</h4>
              <p className="mt-2 text-[19px] text-red">{r.period}</p>
              <ul className="mx-auto mt-6 grid max-w-[64ch] gap-3 text-left text-[20px] leading-[1.4] text-text md:text-[21px]">
                {r.bullets.map((b) => (
                  <li key={b} className="flex gap-3">
                    <span aria-hidden className="mt-[0.6em] size-[6px] shrink-0 bg-red" />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            </div>
          </Fragment>
        ))}
      </div>

      <Slots label="Stack" items={job.stack} className="mt-10" />

      {job.gallery && (
        <ul
          className={`-mx-5 mt-10 flex w-[calc(100%+2.5rem)] snap-x snap-mandatory gap-3 overflow-x-auto px-[8%] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:grid sm:w-full sm:snap-none sm:gap-4 sm:overflow-visible sm:px-0 ${pairs ? "sm:grid-cols-2" : "sm:grid-cols-3"}`}
        >
          {job.gallery.map((g) => {
            const body = (
              <>
                <span className="relative block aspect-[16/10] overflow-clip bg-panel-2">
                  <Image
                    src={g.src}
                    alt={`Tela do projeto ${g.title}`}
                    fill
                    sizes={pairs ? "(min-width: 920px) 410px, (min-width: 640px) 45vw, 84vw" : "(min-width: 920px) 270px, (min-width: 640px) 30vw, 84vw"}
                    className="object-cover object-top"
                  />
                </span>
                <span className="block px-3 pt-3 font-pixel text-[14px] uppercase text-text">{g.title}</span>
                <span className="block px-3 pb-3 pt-1 text-[18px] leading-snug text-muted">{g.caption}</span>
              </>
            );
            const frame = "block h-full border-2 border-line bg-panel text-center";
            return (
              <li key={g.title} className="w-full shrink-0 snap-center sm:w-auto sm:shrink">
                {g.href ? (
                  <a href={g.href} target="_blank" rel="noreferrer" className={`${frame} hover:border-red focus-visible:border-red`}>
                    {body}
                  </a>
                ) : (
                  <div className={frame}>{body}</div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </article>
  );
}

function EducationPanel() {
  return (
    <article className="flex flex-col items-center text-center">
      <p className="flex items-center gap-2 font-pixel text-[13px] uppercase text-text">
        <CheckSquare size={18} weight="fill" className="text-red" aria-hidden />
        Missão concluída
      </p>
      <h3 className="mt-4 font-pixel uppercase leading-none text-text text-balance text-[clamp(24px,4vw,40px)]">
        {education.course}
      </h3>
      <p className="mt-4 flex flex-col items-center gap-1 text-[19px] text-muted sm:flex-row sm:gap-x-3">
        <span>{education.school}</span>
        <span>{education.period}</span>
      </p>
      <p className="mx-auto mt-6 max-w-[56ch] text-[20px] leading-[1.4] text-text md:text-[21px]">{education.summary}</p>

      <ul aria-label="Idiomas" className="mt-8 grid w-full grid-cols-1 gap-3 min-[420px]:grid-cols-2">
        {languages.map((l) => (
          <li key={l.name} className="border-2 border-line bg-panel-2 p-4">
            <span className="block font-pixel text-[16px] uppercase text-text">{l.name}</span>
            <span className="mt-1 block text-[18px] text-muted">{l.level}</span>
          </li>
        ))}
      </ul>
    </article>
  );
}
