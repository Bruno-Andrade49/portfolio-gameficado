import { GithubLogo } from "@phosphor-icons/react/dist/ssr";
import { profile } from "@/data/profile";
import { tcc } from "@/data/projects";
import type { Project } from "@/lib/projects";
import { SectionHead, Slots } from "./kit";
import { Reveal } from "./reveal";
import { StageSelect } from "./StageSelect";
import { ProjectLinks } from "./ui";

export function Projects({ projects }: { projects: Project[] }) {
  return (
    <section id="projetos" aria-labelledby="projetos-titulo" className="relative px-[var(--gutter)] py-24 md:py-36">
      <SectionHead id="projetos-titulo" title="Projetos">
        Escolha uma fase: trabalhos da BarrosSoftware, produtos próprios e as APIs que construí no back-end.
      </SectionHead>
      <Reveal className="mt-12 md:mt-16">
        <StageSelect projects={projects.filter((p) => p.badge !== "TCC")} />
      </Reveal>
      <div className="mt-14 flex justify-center">
        <a href={profile.github} target="_blank" rel="noreferrer" className="pixel-btn min-h-[46px]">
          <GithubLogo size={18} weight="bold" /> Mais no GitHub
        </a>
      </div>
    </section>
  );
}

/** Tela de versus do TCC: as duas arquiteturas em painéis espelhados. */
export function Versus({ projects }: { projects: Project[] }) {
  const repos = projects.filter((p) => p.badge === "TCC");
  const csr = repos.find((r) => r.slug.startsWith("csr"));
  const ssr = repos.find((r) => r.slug.startsWith("ssr"));
  if (!csr || !ssr) return null;

  return (
    <section id="tcc" aria-labelledby="tcc-titulo" className="relative px-[var(--gutter)] py-24 md:py-36">
      <SectionHead id="tcc-titulo" title="Chefe final">
        {tcc.summary}
      </SectionHead>
      <div className="mx-auto mt-12 grid max-w-[1080px] items-stretch gap-4 md:mt-16 md:grid-cols-[1fr_auto_1fr] md:gap-8">
        <Fighter project={csr} name="CSR" />
        <p aria-hidden className="t-game self-center text-center text-[56px] text-fg md:text-[88px]">
          VS
        </p>
        <Fighter project={ssr} name="SSR" />
      </div>
      <ul className="mx-auto mt-10 grid max-w-[1080px] gap-6 text-center md:mt-14 md:grid-cols-3 md:gap-10">
        {tcc.highlights.map((h) => (
          <li key={h} className="flex flex-col items-center gap-4 text-[20px] leading-[1.4] text-fg-2 [text-wrap:balance]">
            <span aria-hidden className="size-2.5 bg-red" />
            {h}
          </li>
        ))}
      </ul>
    </section>
  );
}

function Fighter({ project: p, name }: { project: Project; name: string }) {
  return (
    <Reveal className="pixel-box flex flex-col items-center px-5 py-9 text-center sm:px-8">
      <p aria-hidden className="font-pixel text-[64px] leading-none text-accent-text md:text-[88px]">
        {name}
      </p>
      <h3 className="mt-5 font-pixel text-[20px] uppercase text-text">{p.title}</h3>
      <p className="mt-3 max-w-[36ch] text-[20px] leading-[1.4] text-muted">{p.summary}</p>
      <Slots label="Tecnologias" items={p.tags} className="mt-5" />
      <div className="mt-auto" data-project={p.slug}>
        <ProjectLinks project={p} />
      </div>
    </Reveal>
  );
}
