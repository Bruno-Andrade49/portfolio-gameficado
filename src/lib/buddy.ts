/** Física do boneco que anda pelo site, em px e segundos. Sem DOM, para dar para testar. */
export const GRAVITY = 1900;
/** Alcance de um pulo. */
export const REACH = { up: 330, down: 900, side: 460 };

export type Point = { x: number; y: number };
/** Topo de um elemento onde ele pode pisar, em coordenadas da janela. */
export type Ledge = { top: number; left: number; right: number };
/** Faixa livre [início, fim], em px a partir da esquerda do elemento. */
export type Zone = [number, number];

/** Velocidade inicial e duração do pulo que sai de `from` e pousa em `to`, passando `lift` acima do ponto mais alto. */
export function jump(from: Point, to: Point, lift = 46) {
  const apex = Math.min(from.y, to.y) - lift;
  const vy = -Math.sqrt(2 * GRAVITY * (from.y - apex));
  const time = -vy / GRAVITY + Math.sqrt((2 * (to.y - apex)) / GRAVITY);
  return { vx: (to.x - from.x) / time, vy, time };
}

export const clamp = (n: number, min: number, max: number) => Math.min(Math.max(n, min), Math.max(min, max));

/** Onde ele cabe em pé sem cobrir nada: a largura do elemento menos o que está logo acima dele. */
export function freeZones(width: number, inset: number, blocks: Zone[]): Zone[] {
  const edge = Math.min(inset, width / 2);
  let free: Zone[] = [[edge, width - edge]];
  for (const [from, to] of blocks) {
    free = free.flatMap(([a, b]): Zone[] => {
      if (to <= a || from >= b) return [[a, b]];
      return [...(from > a ? [[a, from] as Zone] : []), ...(to < b ? [[to, b] as Zone] : [])];
    });
  }
  return free;
}

/** A faixa mais perto de `x`, e o ponto dela mais perto de `x`. */
export function nearest(zones: Zone[], x: number) {
  let best = { zone: zones[0], at: clamp(x, ...zones[0]) };
  for (const zone of zones) {
    const at = clamp(x, ...zone);
    if (Math.abs(at - x) < Math.abs(best.at - x)) best = { zone, at };
  }
  return best;
}

export function canReach(from: Point, to: Point) {
  const rise = from.y - to.y;
  return rise <= REACH.up && rise >= -REACH.down && Math.abs(to.x - from.x) <= REACH.side;
}

/** Ele cruzou o topo do elemento neste quadro? `prevTop` cobre a rolagem, que move o chão. */
export const crossed = (prevY: number, y: number, prevTop: number, top: number) => prevY <= prevTop + 1 && y >= top;
