import { GITHUB_USER, profile } from "@/data/profile";
import { CopyEmail } from "./CopyEmail";
import { SectionHead } from "./kit";
import { Reveal } from "./reveal";

type Channel = { href: string; label: string; value: string; external: boolean; download?: boolean };

const strip = (u: string) => u.replace(/^https?:\/\/(www\.)?/, "");

export function Contact() {
  const channels: Channel[] = [];
  if (profile.email) channels.push({ href: `mailto:${profile.email}`, label: "E-mail", value: profile.email, external: false });
  if (profile.whatsapp)
    channels.push({ href: profile.whatsapp, label: "WhatsApp", value: profile.phone ?? strip(profile.whatsapp), external: true });
  if (profile.linkedin) channels.push({ href: profile.linkedin, label: "LinkedIn", value: strip(profile.linkedin), external: true });
  channels.push({ href: profile.github, label: "GitHub", value: `github.com/${GITHUB_USER}`, external: true });
  if (profile.resume) channels.push({ href: profile.resume, label: "Currículo", value: "Baixar PDF", external: false, download: true });

  return (
    <section id="contato" aria-labelledby="contato-titulo" className="relative scroll-mt-16 px-[var(--gutter)] py-20 md:py-36">
      <SectionHead id="contato-titulo" title="Próxima fase?">
        Estou aberto a novas oportunidades e projetos desafiadores. O jeito mais rápido de falar comigo é por e-mail ou WhatsApp.
      </SectionHead>

      <Reveal className="pixel-box mx-auto mt-14 max-w-[640px] p-3 sm:p-5">
        <ul className="divide-y-2 divide-line">
          {channels.map((c) => (
            <li key={c.label}>
              <a
                href={c.href}
                {...(c.external ? { target: "_blank", rel: "noreferrer" } : {})}
                {...(c.download ? { download: true } : {})}
                className="group flex min-h-[60px] flex-col justify-center gap-1 px-3 py-3 hover:bg-panel-2 focus-visible:bg-panel-2 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
              >
                <span className="flex items-center gap-3">
                  <span aria-hidden className="w-4 text-red opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100">
                    ▶
                  </span>
                  <span className="font-pixel text-[20px] uppercase text-text">{c.label}</span>
                </span>
                <span className="pl-7 text-[18px] text-muted [overflow-wrap:anywhere] sm:pl-0 sm:text-right">{c.value}</span>
              </a>
            </li>
          ))}
        </ul>
      </Reveal>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        {profile.email && <CopyEmail email={profile.email} />}
      </div>
    </section>
  );
}
