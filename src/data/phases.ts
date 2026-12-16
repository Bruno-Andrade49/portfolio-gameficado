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

/** Conquistas que o visitante desbloqueia navegando: nome, como ganhar e para onde ir. */
export const achievements = {
  designer: { name: "Olhar de designer", how: "Toque na ilha 3D do início", href: "#inicio" },
  colecionador: { name: "Colecionador de projetos", how: "Veja 5 projetos na seleção de fases", href: "#projetos" },
  explorador: { name: "Explorador", how: "Chegue até a última fase", href: "#contato" },
  contato: { name: "Primeiro contato", how: "Copie o meu e-mail", href: "#contato" },
} as const;

export type AchievementId = keyof typeof achievements;
export const ACHIEVEMENT_IDS = Object.keys(achievements) as AchievementId[];
