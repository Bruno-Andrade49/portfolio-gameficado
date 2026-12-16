"use client";

import { useSyncExternalStore } from "react";
import { ACHIEVEMENT_IDS, type AchievementId } from "@/data/phases";

/** Anunciada na primeira vez que uma conquista é ganha; o detalhe é o id. */
export const ACHIEVEMENT_EVENT = "achievement";
const KEY = "game";
/** Quantos projetos distintos rendem a conquista "colecionador". */
export const PROJECTS_GOAL = 5;

export type GameState = { done: AchievementId[]; projects: string[] };
export const EMPTY: GameState = { done: [], projects: [] };

/* Lógica pura: sem DOM, para dar para testar. */

/** Lê o que veio do armazenamento; qualquer coisa fora do formato vira estado vazio e ids desconhecidos caem fora. */
export function parseGame(raw: string | null): GameState {
  if (!raw) return EMPTY;
  try {
    const data: unknown = JSON.parse(raw);
    if (typeof data !== "object" || data === null) return EMPTY;
    const { done, projects } = data as Record<string, unknown>;
    return {
      done: Array.isArray(done) ? ACHIEVEMENT_IDS.filter((id) => done.includes(id)) : [],
      projects: Array.isArray(projects) ? [...new Set(projects.filter((p): p is string => typeof p === "string"))] : [],
    };
  } catch {
    return EMPTY;
  }
}

/** Devolve o mesmo objeto quando nada muda, para o snapshot continuar estável. */
export function withAchievement(state: GameState, id: AchievementId): GameState {
  return state.done.includes(id) ? state : { ...state, done: [...state.done, id] };
}

export function withProject(state: GameState, slug: string): GameState {
  return state.projects.includes(slug) ? state : { ...state, projects: [...state.projects, slug] };
}

/* Store em módulo, lido com useSyncExternalStore. */

let state: GameState | undefined;
const listeners = new Set<() => void>();

export function getGame(): GameState {
  if (state === undefined) {
    try {
      state = parseGame(localStorage.getItem(KEY));
    } catch {
      state = EMPTY;
    }
  }
  return state;
}

function commit(next: GameState) {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {}
  listeners.forEach((l) => l());
}

/** Ganha uma conquista; o aviso só dispara na primeira vez. */
export function unlock(id: AchievementId) {
  const current = getGame();
  const next = withAchievement(current, id);
  if (next === current) return;
  commit(next);
  window.dispatchEvent(new CustomEvent(ACHIEVEMENT_EVENT, { detail: id }));
}

/** Conta um projeto visto; cinco distintos rendem a conquista. */
export function seeProject(slug: string) {
  const next = withProject(getGame(), slug);
  if (next !== getGame()) commit(next);
  if (getGame().projects.length >= PROJECTS_GOAL) unlock("colecionador");
}

export function resetGame() {
  commit(EMPTY);
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

export const useGame = () => useSyncExternalStore(subscribe, getGame, () => EMPTY);
