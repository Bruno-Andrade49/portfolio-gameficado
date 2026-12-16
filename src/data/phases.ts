/** Seções da home como fases, na ordem da página. As cores ficam em globals.css (--phase de cada seção). */
export const phases = [
  { id: "inicio", name: "Início" },
  { id: "sobre", name: "Personagem" },
  { id: "experiencia", name: "Missões" },
  { id: "projetos", name: "Projetos" },
  { id: "tcc", name: "Chefe final" },
  { id: "competencias", name: "Inventário" },
  { id: "contato", name: "Próxima fase" },
] as const;

/** Conquistas que o visitante desbloqueia navegando. */
export const achievements = {
  designer: "Olhar de designer",
  colecionador: "Colecionador de projetos",
  explorador: "Explorador",
  contato: "Primeiro contato",
} as const;

export type AchievementId = keyof typeof achievements;
