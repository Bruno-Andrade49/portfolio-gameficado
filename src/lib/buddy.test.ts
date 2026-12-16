import { describe, expect, it } from "vitest";
import { canReach, crossed, freeZones, GRAVITY, jump, nearest } from "./buddy";

describe("boneco", () => {
  it("o pulo pousa exatamente no alvo, subindo ou descendo", () => {
    for (const to of [
      { x: 300, y: 200 },
      { x: 20, y: 700 },
      { x: 100, y: 500 },
    ]) {
      const from = { x: 100, y: 500 };
      const j = jump(from, to);
      expect(from.x + j.vx * j.time).toBeCloseTo(to.x);
      expect(from.y + j.vy * j.time + (GRAVITY * j.time ** 2) / 2).toBeCloseTo(to.y);
    }
  });

  it("só pisa onde não cobre o que está acima", () => {
    expect(freeZones(400, 20, [])).toEqual([[20, 380]]);
    expect(freeZones(400, 20, [[100, 200]])).toEqual([
      [20, 100],
      [200, 380],
    ]);
    expect(freeZones(400, 20, [[-50, 500]])).toEqual([]);
    // Elemento mais estreito que ele: só o centro.
    expect(freeZones(20, 18, [])).toEqual([[10, 10]]);
    expect(freeZones(20, 18, [[0, 20]])).toEqual([]);
  });

  it("vai para a faixa livre mais próxima", () => {
    const zones: [number, number][] = [
      [20, 100],
      [200, 380],
    ];
    expect(nearest(zones, 120).at).toBe(100);
    expect(nearest(zones, 190).at).toBe(200);
    expect(nearest(zones, 300)).toEqual({ zone: [200, 380], at: 300 });
  });

  it("não tenta alcançar o que está alto ou longe demais", () => {
    const from = { x: 100, y: 800 };
    expect(canReach(from, { x: 120, y: 600 })).toBe(true);
    expect(canReach(from, { x: 120, y: 100 })).toBe(false);
    expect(canReach(from, { x: 900, y: 600 })).toBe(false);
  });

  it("pousa quando a rolagem traz o chão até ele", () => {
    expect(crossed(300, 305, 340, 290)).toBe(true);
    expect(crossed(300, 305, 280, 290)).toBe(false);
  });
});
