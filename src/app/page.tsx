import type { Metadata } from "next";
import { About } from "@/components/site/About";
import { Buddy } from "@/components/site/Buddy";
import { Contact } from "@/components/site/Contact";
import { ExperienceTimeline } from "@/components/site/ExperienceTimeline";
import { GameHud } from "@/components/site/GameHud";
import { Hero } from "@/components/site/Hero";
import { Inventory } from "@/components/site/Inventory";
import { Preloader } from "@/components/site/Preloader";
import { Projects, Versus } from "@/components/site/Projects";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SmoothScroll } from "@/components/site/SmoothScroll";
import { getProjects } from "@/lib/projects";
import { siteUrl } from "@/lib/site-url";
import { structuredData } from "@/lib/structured-data";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export default async function Home() {
  const projects = await getProjects();

  return (
    <div className="site">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData(siteUrl())).replace(/</g, "\\u003c") }}
      />
      <SmoothScroll />
      <Preloader />
      <GameHud />
      <SiteHeader />
      <main>
        <Hero />
        <About />
        <ExperienceTimeline />
        <Projects projects={projects} />
        <Versus projects={projects} />
        <Inventory />
        <Contact />
      </main>
      <SiteFooter />
      <Buddy />
    </div>
  );
}
