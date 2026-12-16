import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { careerStart, education, jobs } from "./experience";
import { attributes, profile } from "./profile";
import { showcase, tcc } from "./projects";
import snapshot from "./repos-snapshot.json";

const publicFile = (src: string) => existsSync(join(process.cwd(), "public", src));

describe("vitrine de projetos", () => {
  it("tem exatamente os projetos escolhidos, na ordem de curadoria", () => {
    expect(showcase.filter((e) => e.category === "fullstack").map((e) => e.repo)).toEqual([
      "barros-software",
      "malu-cookies",
    ]);
    expect(showcase.filter((e) => e.category === "frontend").map((e) => e.repo)).toEqual([
      "conecta",
      "farmasousa",
      "bruno-financas",
      "managment-clinic",
      "fullstack-barberBooking",
      "DTMoney",
      "new-portfolio-bruno",
      "ssr-repository",
      "csr-repository",
    ]);
    expect(showcase.filter((e) => e.category === "backend").map((e) => e.repo)).toEqual([
      "springboot-tests",
      "Projeto_Site_Impulse",
      "petshop_BrunoApp",
      "BrMovie-SpringReact",
    ]);
  });

  it("os trabalhos da BarrosSoftware abrem a vitrine, com imagens locais", () => {
    const works = showcase.slice(0, 4);
    expect(works.map((e) => e.repo)).toEqual(["barros-software", "malu-cookies", "conecta", "farmasousa"]);
    for (const e of works) if (e.external?.image) expect(publicFile(e.external.image), e.repo).toBe(true);
  });

  it("todo repositório da vitrine existe no snapshot do GitHub", () => {
    const names = new Set((snapshot as { name: string }[]).map((r) => r.name.toLowerCase()));
    for (const e of showcase.filter((x) => !x.external)) expect(names.has(e.repo.toLowerCase()), e.repo).toBe(true);
  });

  it("só os dois repositórios do TCC levam o selo", () => {
    expect(showcase.filter((e) => e.badge === "TCC").map((e) => e.repo)).toEqual([
      "ssr-repository",
      "csr-repository",
    ]);
    expect(tcc.highlights.length).toBeGreaterThanOrEqual(2);
  });

  it("projetos de back-end explicam o que têm de técnico", () => {
    for (const e of showcase.filter((x) => x.category === "backend")) {
      expect(e.highlights?.length ?? 0, e.repo).toBeGreaterThanOrEqual(2);
    }
  });
});

describe("experiência", () => {
  it("BarrosSoftware é a experiência mais recente e a atual", () => {
    expect(jobs[0].company).toBe("BarrosSoftware");
    expect(jobs[0].current).toBe(true);
    expect(jobs[0].href).toBe("https://barrossoftware.com.br");
    expect(jobs[0].roles).toHaveLength(1);
    expect(jobs[0].roles[0].end).toBeNull();
    expect(jobs.filter((j) => j.current)).toHaveLength(1);
  });

  it("Single Software segue encerrada em out/2026", () => {
    const single = jobs[1];
    expect(single.company).toBe("Single Software");
    expect(single.current).toBe(false);
    expect(single.period).toBe("mai/2024 a out/2026");
    expect(single.roles.map((r) => r.title)).toEqual([
      "Desenvolvedor Front-end Pleno",
      "Desenvolvedor Front-end Júnior",
    ]);
    expect(single.roles[0].end).not.toBeNull();
    expect(profile.about.join(" ")).not.toMatch(/Hoje atuo/);
    expect(profile.availability).toBe("Disponível para novas oportunidades");
  });

  it("a galeria da BarrosSoftware tem os quatro trabalhos no ar", () => {
    const gallery = jobs[0].gallery ?? [];
    expect(gallery.map((g) => g.title)).toEqual(["Site BarrosSoftware", "Malu Cookies", "Conecta", "FarmaSousa"]);
    for (const g of gallery) {
      expect(publicFile(g.src), g.src).toBe(true);
      expect(g.href, g.title).toMatch(/^https:/);
    }
    // farmasousa.com.br é de outra farmácia, em Pernambuco.
    expect(gallery[3].href).toBe("https://farmasousa.vercel.app");
  });

  it("depois vem a Single e a Impulse, com a galeria dos trabalhos de cliente", () => {
    expect(jobs.map((j) => j.company)).toEqual(["BarrosSoftware", "Single Software", "Impulse Business Solutions"]);
    const gallery = jobs[2].gallery ?? [];
    expect(gallery.map((g) => g.title)).toEqual(["CRM Impulse", "Site EasyData", "Lojas Tem Jeito"]);
    for (const g of gallery) expect(publicFile(g.src!), g.src).toBe(true);
  });

  it("carreira começa na Impulse em nov/2022", () => {
    expect(careerStart.startsWith("2022-11")).toBe(true);
  });
});

describe("atributos", () => {
  it("tem os dez atributos com nível entre 0 e 10", () => {
    expect(attributes).toHaveLength(10);
    for (const a of attributes) {
      expect(a.level, a.name).toBeGreaterThanOrEqual(0);
      expect(a.level, a.name).toBeLessThanOrEqual(10);
    }
    expect(attributes.find((a) => a.name === "PostgreSQL")?.level).toBe(5);
  });
});

describe("textos", () => {
  it("períodos não usam travessão", () => {
    const periods = [education.period, ...jobs.flatMap((j) => [j.period, ...j.roles.map((r) => r.period)])];
    for (const p of periods) expect(p, p).not.toMatch(/[–—]/);
  });
});

describe("perfil", () => {
  it("expõe os contatos e o PDF do currículo existe", () => {
    expect(profile.email).toBe("brunoa71240@gmail.com");
    expect(profile.whatsapp).toBe("https://wa.me/5583982121351");
    expect(profile.linkedin).toBe("https://www.linkedin.com/in/brunoandrade-386b331b6");
    expect(publicFile(profile.resume)).toBe(true);
  });
});
