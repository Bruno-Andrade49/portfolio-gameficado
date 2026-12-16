"use client";

import { PersonSimple, PersonSimpleRun } from "@phosphor-icons/react";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { ACHIEVEMENT_IDS } from "@/data/phases";
import { canReach, clamp, crossed, freeZones, GRAVITY, jump, nearest, type Ledge, type Zone } from "@/lib/buddy";
import { ACHIEVEMENT_EVENT, getGame } from "@/lib/game";
import { MQ, onIntro, PHASE_EVENT } from "@/lib/motion";
import { drawFrame, FRAME_H, FRAME_W, SIT_DROP, type Frame } from "./PixelPortrait";

/* Ligado ou pausado: preferência do visitante, guardada entre visitas. */

const KEY = "buddy";
const TOGGLE_EVENT = "buddy:toggle";

/** Guarda também em memória: com o armazenamento bloqueado, o botão continua funcionando. */
let off: boolean | undefined;
function isOff() {
  if (off === undefined) {
    try {
      off = localStorage.getItem(KEY) === "off";
    } catch {
      off = false;
    }
  }
  return off;
}
function setOff(next: boolean) {
  off = next;
  try {
    localStorage.setItem(KEY, next ? "off" : "on");
  } catch {}
  window.dispatchEvent(new Event(TOGGLE_EVENT));
}
const isActive = () => window.matchMedia(MQ.motion).matches && !isOff();
function subscribe(cb: () => void) {
  const mq = window.matchMedia(MQ.motion);
  window.addEventListener(TOGGLE_EVENT, cb);
  mq.addEventListener("change", cb);
  return () => {
    window.removeEventListener(TOGGLE_EVENT, cb);
    mq.removeEventListener("change", cb);
  };
}
const useBuddyActive = () => useSyncExternalStore(subscribe, isActive, () => false);
/** Sem movimento no sistema, o boneco não existe e o botão também não. */
const useMotionOk = () =>
  useSyncExternalStore(
    subscribe,
    () => window.matchMedia(MQ.motion).matches,
    () => false,
  );

export function BuddyToggle({ className, withLabel = false }: { className: string; withLabel?: boolean }) {
  const active = useBuddyActive();
  const motionOk = useMotionOk();
  if (!motionOk) return null;
  const label = active ? "Guardar boneco" : "Soltar boneco";
  const Icon = active ? PersonSimpleRun : PersonSimple;
  return (
    <button type="button" onClick={() => setOff(active)} className={className} aria-label={label} title={label}>
      <Icon size={20} weight="bold" aria-hidden />
      {withLabel && label}
    </button>
  );
}

/* Onde ele pisa. */

/** Títulos: ele pisa no topo das letras, palavra por palavra. */
const TEXTS = "main h1, main h2, main h3, main p.t-game, footer p.t-game";
/** Caixas: ele pisa na borda de cima. */
const BOXES = "main .pixel-box, main .pixel-btn, main .stage-tile, footer .pixel-btn, [data-ledge], .ground";
/** Onde dá para sentar com as pernas penduradas sem cobrir um rótulo. */
const SEATS = ".pixel-box, [data-ledge]";
const INTERACTIVE = "a, button, input, textarea, select, summary, label, dialog, [role=button], [role=tab]";

/** Trecho de um elemento onde dá para pisar, guardado em relação ao próprio elemento. */
type Spot = {
  el: Element;
  dx: number;
  dy: number;
  /** null = a largura toda do elemento. */
  width: number | null;
  /** Acentos e letras mais altas que a linha das maiúsculas. */
  bumps: { from: number; to: number; up: number }[];
  /** Faixas em que ele cabe sem cobrir outro texto. */
  zones: Zone[];
  /** Última altura vista, para perceber quando a rolagem traz o chão até ele. */
  top: number;
};

const rectOf = (s: Spot): Ledge => {
  const r = s.el.getBoundingClientRect();
  const left = r.left + s.dx;
  return { top: r.top + s.dy, left, right: s.width === null ? r.right : left + s.width };
};
const bumpAt = (s: Spot, rel: number) => s.bumps.reduce((up, b) => (rel > b.from && rel < b.to ? Math.max(up, b.up) : up), 0);

type Box = { el?: Element | null; top: number; bottom: number; left: number; right: number };
const range = () => document.createRange();

/** Uma caixa por palavra de um título, mesmo com as letras separadas em spans. */
function textSpots(el: Element): Spot[] {
  const css = getComputedStyle(el);
  const ruler = (canvasCtx ??= document.createElement("canvas").getContext("2d"));
  if (!ruler) return [];
  ruler.font = `${css.fontWeight} ${css.fontSize} ${css.fontFamily}`;
  const upper = css.textTransform === "uppercase";
  const h = ruler.measureText("H");
  const cap = h.fontBoundingBoxAscent - h.actualBoundingBoxAscent;
  const gap = parseFloat(css.fontSize) * 0.22;

  const box = el.getBoundingClientRect();
  const words: (Box & { bumps: { from: number; to: number; up: number }[] })[] = [];
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const r = range();
  while (walker.nextNode()) {
    const text = walker.currentNode.nodeValue ?? "";
    for (let i = 0; i < text.length; i++) {
      if (!text[i].trim()) continue;
      r.setStart(walker.currentNode, i);
      r.setEnd(walker.currentNode, i + 1);
      const c = r.getBoundingClientRect();
      if (c.width < 1) continue;
      const up = ruler.measureText(upper ? text[i].toUpperCase() : text[i]).actualBoundingBoxAscent - h.actualBoundingBoxAscent;
      let word = words.find((w) => Math.abs(w.top - c.top) < c.height / 2 && c.left - w.right < gap && c.left >= w.left - 1);
      if (word) word.right = Math.max(word.right, c.right);
      else words.push((word = { top: c.top, bottom: c.bottom, left: c.left, right: c.right, bumps: [] }));
      if (up > 2) word.bumps.push({ from: c.left - word.left - 6, to: c.right - word.left + 6, up });
    }
  }
  return words.map((w) => ({
    el,
    dx: w.left - box.left,
    dy: w.top - box.top + cap,
    width: w.right - w.left,
    bumps: w.bumps,
    zones: [],
    top: w.top + cap,
  }));
}
let canvasCtx: CanvasRenderingContext2D | null = null;

/**
 * Modo compacto (abaixo de 1024px): a barra do jogo tem um palco, `[data-buddy-slot]`, que é a casa dele.
 * Nesse modo o limite de baixo da tela é o topo da barra, e não o fim da janela.
 */
const stageEl = () => document.querySelector<HTMLElement>("[data-buddy-slot]");
const isCompact = () => (stageEl()?.getBoundingClientRect().width ?? 0) > 0;
const bottomLimit = () => (isCompact() ? (document.querySelector("[data-hud-bar]")?.getBoundingClientRect().top ?? window.innerHeight) : window.innerHeight);

/** Navegadores antigos não têm checkVisibility: ali vale só o tamanho do elemento. */
const visible = (el: Element) => el.checkVisibility?.({ opacityProperty: true, visibilityProperty: true }) ?? true;

/** Tudo o que ele não deve cobrir: os textos na tela e o que estiver marcado com data-avoid. */
function findText(bottom: number) {
  const boxes: Box[] = [];
  const add = (r: DOMRect, trim: number, el: Element | null) => {
    if (r.width > 2 && r.bottom > 0 && r.top < bottom) {
      boxes.push({ el, top: r.top + r.height * trim, bottom: r.bottom - r.height * trim, left: r.left, right: r.right });
    }
  };
  const r = range();
  for (const part of document.querySelectorAll("main > *, main > * > *, footer")) {
    const b = part.getBoundingClientRect();
    if (part.parentElement?.matches("main") && part.childElementCount) continue;
    if (b.bottom < 0 || b.top > bottom) continue;
    const walker = document.createTreeWalker(part, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      if (!walker.currentNode.nodeValue?.trim()) continue;
      r.selectNodeContents(walker.currentNode);
      // A caixa da linha tem folga em cima e embaixo das letras.
      for (const line of r.getClientRects()) add(line, 0.18, walker.currentNode.parentElement);
    }
    for (const el of part.querySelectorAll("[data-avoid]")) add(el.getBoundingClientRect(), 0, el);
  }
  return boxes;
}

/** Apoios na tela onde ele cabe em pé, com `px` de lado para cada pixel do desenho. */
function findSpots(px: number): Spot[] {
  const bottom = bottomLimit();
  const near = (el: Element) => {
    const r = el.getBoundingClientRect();
    return r.width >= 18 && r.bottom > 0 && r.top < bottom && visible(el);
  };
  const boxes = [...document.querySelectorAll(BOXES)]
    .filter(near)
    .map((el): Spot => ({ el, dx: 0, dy: 0, width: null, bumps: [], zones: [], top: el.getBoundingClientRect().top }));
  const spots = [...[...document.querySelectorAll(TEXTS)].filter(near).flatMap(textSpots), ...boxes];
  const texts = findText(bottom);
  // Meio corpo e uma folga, para não ficar espremido entre dois textos.
  const half = (FRAME_W / 2 - 1) * px + 8;
  const height = FRAME_H * px;
  return spots.filter((s) => {
    const l = rectOf(s);
    const above = texts.filter((t) => t.bottom > l.top - height + 4 && t.top < l.top - (s.el.contains(t.el ?? null) ? height * 0.2 : 2));
    s.zones = freeZones(
      l.right - l.left,
      5 * px,
      above.map((t): Zone => [t.left - l.left - half, t.right - l.left + half]),
    );
    return s.zones.length > 0;
  });
}

/* Falas, do jeito que o Bruno fala. */

const HELLO = ["E aí, mano, beleza?", "Como é que você tá?", "Fala, mano! Tudo certo?", "Tá gostando do site?", "Opa! Bora jogar?"];
const CLICK = ["Uhuu! kkkkk", "De novo, mano!", "Pô, que legal!", "Ficou absurdo!"];
const ALONE = ["Vamos lá!", "Pô, que bacana essa vista", "Será que eu alcanço ali?", "Subi, mano!", "Tô amando isso aqui"];
const WIN = ["Pô, que legal, mano! Que bom que você tá conquistando!", "Pô, que bacana! Mais uma conquista"];
const BY_PHASE: Record<string, string> = {
  sobre: "Esse aí sou eu, mano!",
  experiencia: "Vamos lá, essas são as minhas missões",
  projetos: "Pô, esses aqui ficaram absurdos. Escolhe um!",
  tcc: "Esse chefe deu trabalho, sabe?",
  competencias: "Meu inventário e tal. Dá uma olhada!",
  contato: "E aí, bora trocar uma ideia?",
};
const pick = <T,>(list: T[]) => list[Math.floor(Math.random() * list.length)];
const between = (a: number, b: number) => a + Math.random() * (b - a);

/** O personagem solto pelo site: anda nos elementos da tela, pula entre eles e responde ao mouse. */
export function Buddy() {
  const active = useBuddyActive();
  useEffect(() => {
    document.documentElement.dataset.buddy = active ? "on" : "off";
  }, [active]);
  return active ? <Runner /> : null;
}

function Runner() {
  const body = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const bubble = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const root = body.current!;
    const sprite = canvas.current!;
    const say = bubble.current!;
    const ctx = sprite.getContext("2d");
    if (!ctx) return;

    /** Lado de um pixel do desenho: 3px na tela, 2px no celular. */
    let px = 3;
    const size = () => {
      // Na barra do celular ele precisa caber: 2px por pixel também no tablet.
      px = window.innerWidth < 640 || isCompact() ? 2 : 3;
      sprite.style.width = `${FRAME_W * px}px`;
      sprite.style.height = `${FRAME_H * px}px`;
    };
    size();

    let spots: Spot[] = [];
    let scanned = 0;
    /** null com os pés no chão = rodapé da janela. */
    let spot: Spot | null = null;
    let last: Spot | null = null;
    let target: Spot | null = null;
    let x = window.innerWidth * 0.35;
    let y = -10;
    /** Posição dentro do elemento, para andar junto com ele na rolagem. */
    let rel = 0;
    let vx = 0;
    let vy = 0;
    let facing = 1;
    let mode: "air" | "idle" | "walk" | "sit" | "wave" | "crouch" = "air";
    /** Pulo armado: ele agacha antes de sair do chão. */
    let armed: { to: Spot | null; at: number; lift?: number } | null = null;
    /** Tempo restante do achatamento de pouso. */
    let squash = 0;
    /** Altura extra do acento em que ele está pisando. */
    let raised = 0;
    let timer = 0;
    let goal = 0;
    let clock = 0;
    let quiet = 0;
    let sayFor = 0;
    let hovering = false;
    let mouse: { x: number; y: number } | null = null;
    let drawn = "";
    let bubbleWidth = 0;

    const speak = (text: string, seconds = 2.2) => {
      say.textContent = text;
      say.style.visibility = "visible";
      bubbleWidth = say.offsetWidth;
      sayFor = seconds;
      quiet = 9;
    };

    /** O chão: o palco da barra no modo compacto (topo da faixa de 4px), ou o rodapé da janela. */
    const floor = (): Ledge => {
      const stage = stageEl();
      const r = stage?.getBoundingClientRect();
      if (r && r.width > 0) return { top: r.bottom - 4, left: r.left, right: r.right };
      return { top: window.innerHeight, left: 0, right: document.documentElement.clientWidth };
    };
    /** Pulo direto de volta para o palco, sem parar em nenhum apoio no caminho. */
    let homing = false;
    const goHome = () => {
      const f = floor();
      const at = { x: (f.left + f.right) / 2, y: f.top };
      armed = null;
      homing = true;
      leap(null, at, 14 + Math.abs(at.x - x) * 0.15 + Math.max(0, at.y - y) * 0.02);
    };
    const ground = () => (spot ? rectOf(spot) : floor());
    const pad = () => 6 * px;
    /** Ponto livre do apoio mais perto de onde ele está. */
    const reachable = (s: Spot) => {
      const l = rectOf(s);
      return { x: l.left + nearest(s.zones, x - l.left).at, y: l.top };
    };
    /** Espaço livre no alto: header e barra de progresso. */
    const ceiling = () => 74 + FRAME_H * px;

    const rest = (seconds: number) => {
      mode = "idle";
      timer = seconds;
      if (Math.random() < 0.4) facing = -facing;
    };
    const leap = (to: Spot | null, at: { x: number; y: number }, lift?: number) => {
      const j = jump({ x, y }, at, lift);
      vx = j.vx;
      vy = j.vy;
      if (Math.abs(vx) > 5) facing = Math.sign(vx);
      last = spot;
      target = to;
      spot = null;
      mode = "air";
    };
    const ready = (to: Spot | null, at: number, lift?: number) => {
      armed = { to, at, lift };
      mode = "crouch";
      timer = 0.13;
    };
    const hop = (lift = 60) => ready(spot, rel, lift);
    const launch = () => {
      const a = armed;
      armed = null;
      if (!a || (a.to && !a.to.el.isConnected)) return rest(0.3);
      const l = a.to ? rectOf(a.to) : floor();
      leap(a.to, { x: l.left + a.at, y: l.top - (a.to ? bumpAt(a.to, a.at) : 0) }, a.lift);
    };

    const land = (on: Spot | null, g: Ledge) => {
      const hard = vy > 500;
      spot = on;
      target = null;
      homing = false;
      rel = x - g.left;
      raised = on ? bumpAt(on, rel) : 0;
      y = g.top - raised;
      vx = vy = 0;
      squash = 0.16;
      rest(between(0.4, 1.2));
      // O elemento cede um pouco com o peso dele.
      if (hard && on) {
        on.el.animate([{ transform: "translateY(0)" }, { transform: "translateY(4px)" }, { transform: "translateY(0)" }], {
          duration: 200,
          easing: "steps(4)",
          composite: "add",
        });
      }
      if (on && quiet <= 0 && Math.random() < 0.18) speak(pick(ALONE));
    };

    const distance = (s: Spot) => {
      const p = reachable(s);
      return Math.hypot(p.x - x, p.y - y);
    };
    const closest = (list: Spot[]) => (list.length ? [list.reduce((a, b) => (distance(b) < distance(a) ? b : a))] : []);
    const same = (a: Spot, b: Spot | null) => !!b && a.el === b.el && Math.abs(a.dy - b.dy) < 4 && Math.abs(a.dx - b.dx) < 4;

    /** Escolhe o que fazer depois de um descanso. */
    const decide = () => {
      spots = findSpots(px);
      // O que há em volta pode ter mudado: atualiza as faixas livres de onde ele está.
      const here = spots.find((s) => same(s, spot));
      const g = ground();
      const zones: Zone[] = spot ? (here?.zones ?? []) : [[pad(), g.right - g.left - pad()]];
      const zone = zones.length ? nearest(zones, rel).zone : null;
      const covering = !zone || rel < zone[0] - 2 || rel > zone[1] + 2;
      if (here) spot = here;

      const compact = isCompact();
      const bottom = bottomLimit();
      const fits = spots.filter((s) => s !== here && s.top > ceiling() && s.top < bottom - 8);
      const near = fits.filter((s) => canReach({ x, y }, reachable(s)));
      const fresh = near.filter((s) => !same(s, last));
      let options = fresh.length ? fresh : near;
      // No palco ele está em casa: só sai para a página de vez em quando. Fora dele, às vezes volta.
      const home = compact && !spot;
      // Preso no chão sem nada por perto: um pulo maior até o apoio mais próximo.
      if (!home && (!spot || covering) && !options.length) options = closest(fits);
      // No rodapé ele prefere o chão de blocos e as escadas.
      const stage = fits.filter((s) => s.el.matches("[data-ledge], .ground"));
      if (stage.length && Math.random() < 0.5) options = stage;

      const roomy = !!zone && zone[1] - zone[0] > 50;
      const roll = Math.random();
      if (compact && spot && !covering && roll < 0.18) return goHome();
      // No chão da janela, ou em cima de um texto, ele não fica: volta logo para um apoio livre.
      const leave = home ? roll < 0.35 : !spot || covering || roll < (roomy ? 0.4 : 0.65);
      if (options.length && leave) {
        const to = pick(options);
        const l = rectOf(to);
        const free = nearest(to.zones, x - l.left).zone;
        facing = l.left + free[0] > x ? 1 : l.left + free[1] < x ? -1 : facing;
        ready(to, clamp(x - l.left + between(-140, 140), free[0], free[1]));
      } else if (spot?.el.matches(SEATS) && roll > 0.74) {
        mode = "sit";
        timer = between(3, 6);
        squash = 0.16;
      } else if (zone && roomy) {
        // Um passeio curto, para não atravessar a tela inteira de uma vez.
        goal = clamp(clamp(between(zone[0], zone[1]), rel - 300, rel + 300), zone[0], zone[1]);
        mode = "walk";
      } else if (roll > 0.85) hop(26);
      else rest(between(0.8, 2));
    };

    const greet = () => {
      if (mode === "air" || mode === "crouch" || !mouse) return;
      facing = mouse.x < x ? -1 : 1;
      mode = "wave";
      timer = 1.8;
      speak(pick(HELLO));
    };

    const step = (dt: number) => {
      clock += dt;
      quiet -= dt;
      squash -= dt;
      if (sayFor > 0 && (sayFor -= dt) <= 0) say.style.visibility = "hidden";

      if (mode === "air") {
        if (clock - scanned > 0.4) {
          const aim = target;
          spots = findSpots(px);
          if (aim) target = spots.find((s) => same(s, aim)) ?? null;
          scanned = clock;
        }
        const prevY = y;
        x += vx * dt;
        vy += GRAVITY * dt;
        y += vy * dt;
        const width = document.documentElement.clientWidth;
        x = clamp(x, pad(), width - pad());
        // Pulo com destino atravessa o resto; se passar do ponto, aceita qualquer apoio.
        if (target && y > rectOf(target).top + 60 && vy > 0) target = null;
        const bottom = bottomLimit();
        for (const s of homing ? [] : target ? [target] : spots) {
          const l = rectOf(s);
          const on = x - l.left;
          const top = l.top - bumpAt(s, on);
          const free = target ? x >= l.left && x <= l.right : s.zones.some(([from, to]) => on >= from && on <= to);
          const hit = vy > 0 && free && l.top > ceiling() - 40 && l.top < bottom && crossed(prevY, y, s.top - bumpAt(s, on), top);
          s.top = l.top;
          if (hit) return land(s, l);
        }
        const base = floor();
        if (y >= base.top && vy > 0) {
          // Caiu no chão fora do palco: um pulo curto até o centro dele, nunca um teleporte.
          if (isCompact() && (x < base.left || x > base.right)) {
            y = base.top;
            goHome();
          } else land(null, base);
        }
        return;
      }

      // O elemento pode sumir ou trocar de texto debaixo dele.
      let gone = !!spot && !spot.el.isConnected;
      if (spot && !gone && clock - scanned > 0.25) {
        scanned = clock;
        const on = spot;
        if (!visible(on.el)) gone = true;
        else if (on.width !== null) {
          const line = textSpots(on.el).find((s) => same(s, on) || (Math.abs(s.dy - on.dy) < 4 && x >= rectOf(s).left && x <= rectOf(s).right));
          if (line) {
            rel += on.dx - line.dx;
            goal += on.dx - line.dx;
            spot = { ...line, zones: on.zones };
          } else gone = true;
        }
      }
      const g = ground();
      if (spot && g.right - g.left < 1) gone = true;
      // Rolou para cima: ele se solta e cai no que aparecer. Rolou para baixo: fica na borda da janela.
      const compact = isCompact();
      // No celular o apoio saiu da área útil: ele volta direto para o palco, sem procurar outro no meio da leitura.
      if (compact && spot && (gone || g.top < ceiling() - 30 || g.top > bottomLimit() + 4)) {
        y = clamp(y, ceiling() - 30, bottomLimit());
        return goHome();
      }
      if (gone || g.top < ceiling() - 30) {
        y = Math.max(y, ceiling() - 30);
        last = spot;
        spot = target = null;
        spots = findSpots(px);
        scanned = clock;
        armed = null;
        vx = 0;
        vy = 0;
        mode = "air";
        // Cai mirando o apoio mais próximo, para não ir parar no chão da janela.
        const [below] = closest(spots.filter((s) => s.top > y + 20 && s.top < window.innerHeight - 8));
        if (below) leap(below, reachable(below), 8);
        return;
      }
      if (spot && g.top > window.innerHeight + 4) {
        last = spot;
        spot = null;
        rel = x;
        y = window.innerHeight;
        raised = 0;
        armed = null;
        rest(0.3);
        return;
      }
      // Sobe e desce os acentos aos poucos, como um degrau.
      const up = spot ? bumpAt(spot, rel) : 0;
      raised += clamp(up - raised, -190 * dt, 190 * dt);
      y = g.top - raised;
      if (mode === "crouch") {
        if ((timer -= dt) <= 0) return launch();
      } else if (mode === "walk") {
        const gap = goal - rel;
        facing = gap < 0 ? -1 : 1;
        const move = 62 * (px / 3) * dt;
        if (Math.abs(gap) <= move) {
          rel = goal;
          rest(between(0.6, 2));
        } else rel += facing * move;
      } else if ((timer -= dt) <= 0) {
        if (mode === "wave" && hovering) rest(0.6);
        else if (hovering) timer = 0.3;
        else decide();
      }
      rel = clamp(rel, 0, g.right - g.left);
      x = g.left + rel;
    };

    const frame = (): Frame => {
      if (mode === "air") return vy < 80 ? "jump" : "fall";
      if (mode === "walk") return Math.floor(clock * 7) % 2 ? "walk1" : "walk2";
      if (mode === "wave") return Math.floor(clock * 6) % 2 ? "wave1" : "wave2";
      // Sentado, balança as pernas: meio, um lado, meio, outro lado.
      if (mode === "sit") return (["sit", "swing1", "sit", "swing2"] as const)[Math.floor(clock * 3.2) % 4];
      if (clock % 3.4 < 0.14) return "blink";
      return mode === "idle" && clock % 5 > 3.2 ? "look" : "stand";
    };

    const paint = () => {
      const f = frame();
      if (f !== drawn) drawFrame(ctx, f);
      drawn = f;
      // Sentado, as pernas ficam penduradas na frente do elemento.
      const top = y - FRAME_H * px + (mode === "sit" ? SIT_DROP * px : 0) - (f === "walk2" ? px : 0);
      root.style.transform = `translate3d(${Math.round(x - (FRAME_W / 2) * px)}px, ${Math.round(top)}px, 0)`;
      // Achata ao agachar e ao pousar; estica na subida.
      const [sx, sy] = mode === "crouch" || (squash > 0 && mode !== "air") ? [1.14, 0.84] : mode === "air" && vy < -260 ? [0.92, 1.08] : [1, 1];
      sprite.style.transform = `scale(${facing * sx}, ${sy})`;
      if (sayFor > 0) {
        const left = clamp(x - bubbleWidth / 2, 8, document.documentElement.clientWidth - bubbleWidth - 8);
        // Sem espaço em cima (a barra empurra ele para o alto da tela), o balão desce para baixo dele.
        const below = isCompact() && top - say.offsetHeight - 8 < 8;
        say.style.transform = `translate(${Math.round(left - x + (FRAME_W / 2) * px)}px, ${below ? `${FRAME_H * px + 8}px` : "calc(-100% - 8px)"})`;
      }
    };

    const touches = (p: { x: number; y: number }, slack: number) =>
      Math.abs(p.x - x) < (FRAME_W / 2) * px + slack && p.y > y - FRAME_H * px - slack && p.y < y + slack;

    let raf = 0;
    let before = 0;
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const dt = clamp((now - before) / 1000, 0, 1 / 30);
      before = now;
      step(dt);
      const over = !!mouse && touches(mouse, 6);
      if (over && !hovering) greet();
      hovering = over;
      paint();
    };

    const onMove = (e: PointerEvent) => {
      mouse = e.pointerType === "mouse" ? { x: e.clientX, y: e.clientY } : null;
    };
    const onLeave = () => {
      mouse = null;
    };
    // Ele não bloqueia cliques: só reage quando não há nada clicável embaixo.
    const onClick = (e: MouseEvent) => {
      if (mode === "air" || mode === "crouch" || e.detail === 0 || !touches({ x: e.clientX, y: e.clientY }, 10)) return;
      if (e.target instanceof Element && e.target.closest(INTERACTIVE)) return;
      speak(pick(CLICK), 1.4);
      hop(110);
    };
    const told = new Set<string>();
    const onPhase = (e: Event) => {
      const id = (e as CustomEvent<string>).detail;
      if (!BY_PHASE[id] || told.has(id) || quiet > 6) return;
      told.add(id);
      speak(BY_PHASE[id], 2.6);
    };
    const onWin = () => {
      // No celular o aviso ocupa o lugar do balão: ele só comemora pulando.
      if (isCompact()) {
        sayFor = 0;
        say.style.visibility = "hidden";
        quiet = 9;
        if (mode !== "air" && mode !== "crouch") hop(60);
        return;
      }
      speak(getGame().done.length === ACHIEVEMENT_IDS.length ? "Zerou, mano! Que bacana!" : pick(WIN), 3.4);
    };
    // No rodapé, apontar para "Jogar de novo" faz ele comemorar.
    const onOver = (e: PointerEvent) => {
      if (mode !== "air" && mode !== "crouch" && e.target instanceof Element && e.target.closest("[data-replay]")) hop(48);
    };

    const start = () => {
      root.style.visibility = "visible";
      // No celular a casa dele é o palco da barra: ele começa ali.
      if (isCompact()) {
        const f = floor();
        x = (f.left + f.right) / 2;
        y = f.top;
        rel = x - f.left;
        mode = "idle";
        timer = between(0.6, 1.4);
      }
      before = performance.now();
      raf = requestAnimationFrame(loop);
    };
    const offIntro = onIntro(start);
    window.addEventListener("resize", size);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerover", onOver, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    window.addEventListener("click", onClick);
    window.addEventListener(PHASE_EVENT, onPhase);
    window.addEventListener(ACHIEVEMENT_EVENT, onWin);
    return () => {
      offIntro();
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", size);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerover", onOver);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("click", onClick);
      window.removeEventListener(PHASE_EVENT, onPhase);
      window.removeEventListener(ACHIEVEMENT_EVENT, onWin);
    };
  }, []);

  return (
    <div ref={body} aria-hidden className="buddy pointer-events-none fixed left-0 top-0 z-[45]" style={{ visibility: "hidden" }}>
      <p
        ref={bubble}
        className="pixel-box absolute left-0 top-0 w-max max-w-[230px] px-3 py-1.5 text-center text-[19px] leading-[1.15] text-text"
        style={{ visibility: "hidden" }}
      />
      <canvas ref={canvas} width={FRAME_W} height={FRAME_H} className="block origin-bottom [image-rendering:pixelated]" />
    </div>
  );
}
