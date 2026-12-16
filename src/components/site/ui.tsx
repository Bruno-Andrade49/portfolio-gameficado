import { ArrowUpRight, Code } from "@phosphor-icons/react/dist/ssr";
import type { Project } from "@/lib/projects";

export function ProjectLinks({ project }: { project: Project }) {
  if (!project.liveUrl && !project.repoUrl) return null;
  return (
    <div className="mt-7 flex flex-wrap justify-center gap-3">
      {project.liveUrl && (
        <a
          href={project.liveUrl}
          target="_blank"
          rel="noreferrer"
          className="pixel-btn min-h-[46px]"
          data-variant="primary"
          aria-label={`Ver site do projeto ${project.title}`}
        >
          Ver site <ArrowUpRight size={16} weight="bold" />
        </a>
      )}
      {project.repoUrl && (
        <a
          href={project.repoUrl}
          target="_blank"
          rel="noreferrer"
          className="pixel-btn min-h-[46px]"
          aria-label={`Ver código do projeto ${project.title}`}
        >
          Código <Code size={16} weight="bold" />
        </a>
      )}
    </div>
  );
}
