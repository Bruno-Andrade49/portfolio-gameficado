import { describe, expect, it } from "vitest";
import { EMPTY, parseGame, PROJECTS_GOAL, withAchievement, withProject } from "./game";

describe("estado do jogo", () => {
  it("desbloquear de novo não muda nada", () => {
    const once = withAchievement(EMPTY, "designer");
    expect(once.done).toEqual(["designer"]);
    expect(withAchievement(once, "designer")).toBe(once);
  });

  it("conta só projetos distintos", () => {
    let s = EMPTY;
    for (const slug of ["a", "b", "a", "c", "b"]) s = withProject(s, slug);
    expect(s.projects).toEqual(["a", "b", "c"]);
    for (const slug of ["d", "e"]) s = withProject(s, slug);
    expect(s.projects).toHaveLength(PROJECTS_GOAL);
  });

  it("lê o que foi salvo e descarta ids desconhecidos", () => {
    const raw = JSON.stringify({ done: ["contato", "inventado", 3], projects: ["x", "x", 7] });
    expect(parseGame(raw)).toEqual({ done: ["contato"], projects: ["x"] });
  });

  it("dado corrompido vira estado vazio", () => {
    expect(parseGame(null)).toBe(EMPTY);
    expect(parseGame("{quebrado")).toBe(EMPTY);
    expect(parseGame("42")).toBe(EMPTY);
    expect(parseGame("null")).toBe(EMPTY);
    expect(parseGame(JSON.stringify({ done: "x", projects: {} }))).toEqual(EMPTY);
  });

  it("o estado vazio serve de reset", () => {
    const played = withProject(withAchievement(EMPTY, "explorador"), "a");
    expect(played).not.toEqual(EMPTY);
    expect(EMPTY).toEqual({ done: [], projects: [] });
  });
});
