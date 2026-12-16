import { cacheLife } from "next/cache";
import { GITHUB_USER } from "@/data/profile";
import { showcase } from "@/data/projects";
import githubCards from "@/data/github-cards.json";
import screenshots from "@/data/screenshots.json";
import { buildProjects, type Project } from "./build-projects";
import { getRepos } from "./github";

export type { Project } from "./build-projects";

export async function getProjects(): Promise<Project[]> {
  "use cache";
  cacheLife("days");

  return buildProjects(await getRepos(), showcase, {
    shots: screenshots as Record<string, string>,
    cards: githubCards as Record<string, string>,
    githubUser: GITHUB_USER,
  });
}
