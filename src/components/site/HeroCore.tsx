"use client";

import { Line, Sparkles, Text } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { BLUEPRINT_EVENT, markSceneReady, onIntro } from "@/lib/motion";
import { useTheme } from "@/lib/theme";
import { BUST, COLORS } from "./PixelPortrait";

/**
 * "Ilha": um diorama de uma ilha flutuante, com o personagem do Bruno diante de um monitor
 * onde uma interface está sendo desenhada. Por cima, guias de seleção como num editor de design.
 * Clique na ilha (ou Q) alterna o modo planta: o sólido vira wireframe e as medidas acendem.
 */

const WORLD = ["#b8743f", "#4d8a68", "#3f6ea6", "#a7973f"];
const RED = "#d3311c";
const PIXEL_FONT = "/fonts/PixelifySans.ttf";

const PALETTE = {
  dark: {
    bg: "#0b0b0c",
    cap: "#4a434a",
    stone: "#352e34",
    rock: "#262026",
    frame: "#141214",
    screen: "#1b171c",
    ink: "#5a5158",
    key: "#ffe6d2",
    keyI: 2.3,
    ambient: 0.4,
    hemiSky: "#ffe6d2",
    hemiGround: "#1b1420",
    hemiI: 0.6,
    sparkle: "#f3cfa8",
    guide: "#ff4b30",
  },
  light: {
    bg: "#e4e4e0",
    cap: "#d6c8b9",
    stone: "#cbbdae",
    rock: "#b9aca1",
    frame: "#2a2429",
    screen: "#f6f2ec",
    ink: "#cfc4ba",
    key: "#ffffff",
    keyI: 2.1,
    ambient: 0.75,
    hemiSky: "#ffffff",
    hemiGround: "#d9cbbb",
    hemiI: 0.6,
    sparkle: "#c8322b",
    guide: "#c42a15",
  },
} as const;

type Palette = (typeof PALETTE)[keyof typeof PALETTE];

/** Espaço livre reservado pelo hero para a ilha, em px relativos ao topo do palco. */
export type Slot = { top: number; height: number } | null;

/* Medidas da composição, em unidades locais (o grupo todo é escalado para caber no slot). */
const TOP_Y = 0.14; // face de cima da ilha
const BOX = { x: 1.32, top: 1.62, bottom: -1.62 }; // caixa de seleção
const HALF_W = 2.05; // meia largura total, com as ilhotas
const HALF_H = 1.88; // meia altura total, com os rótulos e a folga da perspectiva (as guias ficam à frente)
const SHIFT = 0.09; // os rótulos só existem em cima: desce o conjunto para ficar centrado no slot

const easeOutExpo = (x: number) => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * x));
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const damp = (dt: number, speed: number) => 1 - Math.exp(-dt * speed);

/* Materiais ------------------------------------------------------------------ */

/** Cor do desenho em pixel, pela letra usada nele. */
type Ink = `px-${string}`;
type Mats = Record<"cap" | "stone" | "rock" | "frame" | "screen" | "ink" | "red" | "w0" | "w1" | "w2" | "w3" | Ink, THREE.Material>;

function useMats(palette: Palette) {
  const solid = useMemo((): Mats => {
    const mk = (color: string, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) =>
      new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.8, transparent: true, ...extra });
    const basic = (color: string) => new THREE.MeshBasicMaterial({ color, transparent: true, toneMapped: false });
    return {
      cap: mk(palette.cap),
      stone: mk(palette.stone),
      rock: mk(palette.rock, { roughness: 1 }),
      frame: mk(palette.frame, { roughness: 0.4 }),
      screen: basic(palette.screen),
      ink: basic(palette.ink),
      ...(Object.fromEntries(Object.entries(COLORS).map(([k, c]) => [`px-${k}`, mk(c)])) as Record<Ink, THREE.MeshStandardMaterial>),
      red: basic(RED),
      w0: basic(WORLD[0]),
      w1: basic(WORLD[1]),
      w2: basic(WORLD[2]),
      w3: basic(WORLD[3]),
    };
  }, [palette]);

  // A planta: o mesmo modelo, todo em arame vermelho.
  const wire = useMemo(
    () => new THREE.MeshBasicMaterial({ color: palette.guide, wireframe: true, transparent: true, opacity: 0, toneMapped: false }),
    [palette.guide],
  );

  useEffect(
    () => () => {
      Object.values(solid).forEach((m) => m.dispose());
      wire.dispose();
    },
    [solid, wire],
  );

  return { solid, wire };
}

type Pick = (name: keyof Mats) => THREE.Material;

/* Personagem ----------------------------------------------------------------- */

/** Lado de um voxel, nas unidades da ilha. */
const VOXEL = 0.027;
/** Linha do desenho onde a cabeça termina e o pescoço começa. */
const NECK = 16;

/** O avatar do header, pixel por pixel, continuado até os pés na mesma escala. */
const FIGURE = [
  ...BUST,
  "ORRRRRRRRRRRRRRRRRRO",
  "ORRRrRRRRRRRRRRrRRRO",
  "ORRRrRRRRRRRRRRrRRRO",
  "OSSSrRRRRRRRRRRrSSSO",
  "OSSSrRRRRRRRRRRrSSSO",
  "OSSSORRRRRRRRRROSSSO",
  "OSSSORRRRRRRRRROSSSO",
  ".OOOOrrrrrrrrrrOOOO.",
  "....OPPPPPPPPPPO....",
  "....OPPPPPPPPPPO....",
  "....OPPPPOOPPPPO....",
  "....OPPPPOOPPPPO....",
  "....OPPPPOOPPPPO....",
  "....OPPPPOOPPPPO....",
  "...OZZZZZOOZZZZZO...",
  "...OGGGGGOOGGGGGO...",
];

/** Uma fatia do boneco em profundidade: cor, frente e fundo, em voxels. */
type Layer = [ink: string, front: number, back: number];

/** O que existe em cada ponto do desenho, da frente para trás. Rosto só na frente; atrás, cabelo, gola e o arco do fone. */
function layers(ink: string, y: number, x: number): Layer[] {
  // Em 3D o contorno não existe: no cabelo ele vira volume, arredondando a borda; no resto, some.
  if (ink === "O") return y <= 8 && x >= 2 && x <= 17 ? [["H", 4.5, -4.5]] : [];
  if (y < NECK) {
    if (ink === "H" || ink === "h")
      return [
        [ink, 6.5, 5.5],
        ["H", 5.5, -6.5],
      ];
    // Orelhas.
    if (x <= 2 || x >= 17) return [[ink, 2, -2]];
    const nape = y >= 13;
    return [[ink, 5.5, 4.5], ["S", 4.5, nape ? -4.5 : -1], ...(nape ? [] : [["H", -1, -6.5] as Layer])];
  }
  if (y >= 34) return [[ink, 5.5, -3.5]];
  if (y >= 28) return [[ink, 3, -3]];
  // Braços.
  if (y > 19 && (x <= 3 || x >= 16)) return [[ink, 2.5, -2.5]];
  if (ink === "K" || ink === "G")
    return [
      [ink, 4.5, 3.5],
      ["K", 3.5, -4.5],
    ];
  // Pescoço e decote: na frente aparece a pele; atrás, a nuca, o arco do fone e a camisa.
  if (ink === "S" || ink === "D") {
    if (y === 16) return [[ink, 3.5, -3.5]];
    return [
      [ink, 3.5, 0],
      [y === 17 ? "K" : "R", 0, y === 17 ? -4.5 : -3.5],
    ];
  }
  return [
    [ink, 3.5, 2.5],
    [y === 27 ? "r" : "R", 2.5, -3.5],
  ];
}

type Part = { ink: string; geometry: THREE.BufferGeometry };

/** Dá volume ao desenho, juntando vizinhos iguais num bloco só. */
function voxels(from: number, to: number): Part[] {
  const parts = new Map<string, THREE.BufferGeometry[]>();
  for (let y = from; y < to; y++) {
    const row = FIGURE[y];
    for (let x = 0; x < row.length; x++) {
      const ink = row[x];
      if (ink === ".") continue;
      const stack = layers(ink, y, x);
      const key = String(stack);
      let end = x + 1;
      while (row[end] === ink && String(layers(ink, y, end)) === key) end++;
      for (const [color, front, back] of stack) {
        const g = new THREE.BoxGeometry((end - x) * VOXEL, VOXEL, (front - back) * VOXEL);
        g.translate(((x + end) / 2 - row.length / 2) * VOXEL, (to - y - 0.5) * VOXEL, ((front + back) / 2) * VOXEL);
        parts.set(color, [...(parts.get(color) ?? []), g]);
      }
      x = end - 1;
    }
  }
  return [...parts].map(([ink, list]) => {
    const geometry = mergeGeometries(list);
    list.forEach((g) => g.dispose());
    return { ink, geometry };
  });
}

function Character({ pick, head }: { pick: Pick; head: RefObject<THREE.Group | null> }) {
  const feet = FIGURE.length;
  const model = useMemo(() => ({ head: voxels(0, NECK), body: voxels(NECK, feet) }), [feet]);
  useEffect(() => () => [...model.head, ...model.body].forEach((p) => p.geometry.dispose()), [model]);
  const draw = (list: Part[]) => list.map((p) => <mesh key={p.ink} geometry={p.geometry} material={pick(`px-${p.ink}`)} />);
  return (
    <group position={[0, TOP_Y, 0.34]}>
      {draw(model.body)}
      <group ref={head} position={[0, (feet - NECK) * VOXEL, 0]}>
        {draw(model.head)}
      </group>
    </group>
  );
}

/* Modelo --------------------------------------------------------------------- */

/** O material vem de `pick`, para o mesmo modelo ser desenhado em sólido e em arame. */
function Island({ pick, head, screenUi }: { pick: Pick; head: RefObject<THREE.Group | null>; screenUi: RefObject<(THREE.Object3D | null)[]> }) {
  const box = (key: string, m: keyof Mats, p: [number, number, number], s: [number, number, number]) => (
    <mesh key={key} position={p} material={pick(m)}>
      <boxGeometry args={s} />
    </mesh>
  );
  const ui = (i: number, m: keyof Mats, p: [number, number], s: [number, number]) => (
    <mesh
      key={`ui${i}`}
      ref={(el) => {
        if (screenUi.current) screenUi.current[i] = el;
      }}
      position={[p[0], p[1], 0.032]}
      material={pick(m)}
    >
      <planeGeometry args={s} />
    </mesh>
  );

  return (
    <group>
      {/* Plataforma hexagonal e rocha invertida. */}
      <mesh position={[0, 0, 0]} material={pick("cap")}>
        <cylinderGeometry args={[1.05, 0.95, 0.28, 6]} />
      </mesh>
      <mesh position={[0, -0.95, 0]} rotation={[Math.PI, 0, 0]} material={pick("stone")}>
        <coneGeometry args={[0.95, 1.62, 6]} />
      </mesh>
      {[-0.55, 0.55].map((x) => (
        <mesh key={x} position={[x, -0.55, 0.32]} rotation={[Math.PI, 0, 0]} material={pick("rock")}>
          <coneGeometry args={[0.26, 0.7, 5]} />
        </mesh>
      ))}
      {/* Contorno vermelho do topo. */}
      <mesh position={[0, TOP_Y + 0.006, 0]} rotation={[-Math.PI / 2, 0, Math.PI / 6]} material={pick("red")}>
        <ringGeometry args={[0.98, 1.05, 6]} />
      </mesh>

      {/* Monitor, de frente para a câmera. A interface está sendo desenhada nele. */}
      <group position={[0, TOP_Y, -0.38]}>
        {box("foot", "frame", [0, 0.025, 0], [0.42, 0.05, 0.24])}
        {box("neck", "frame", [0, 0.3, 0], [0.08, 0.5, 0.06])}
        <group position={[0, 0.98, 0.04]}>
          {box("bezel", "frame", [0, 0, 0], [1.36, 0.84, 0.06])}
          <mesh position={[0, 0, 0.031]} material={pick("screen")}>
            <planeGeometry args={[1.24, 0.72]} />
          </mesh>
          {/* Layout simétrico: barra, título, subtítulo e três cards nas cores dos mundos. */}
          {ui(0, "ink", [0, 0.29], [1.1, 0.04])}
          {ui(1, "red", [0, 0.15], [0.62, 0.09])}
          {ui(2, "ink", [0, 0.05], [0.42, 0.035])}
          {ui(3, "w1", [-0.36, -0.17], [0.3, 0.24])}
          {ui(4, "w2", [0, -0.17], [0.3, 0.24])}
          {ui(5, "w0", [0.36, -0.17], [0.3, 0.24])}
        </group>
      </group>

      <Character pick={pick} head={head} />
    </group>
  );
}

/** Ilhotas em espelho, cada uma com um bloco colorido. */
function Islets({ pick }: { pick: Pick }) {
  return (
    <>
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 1.72, -0.62, -0.2]} scale={0.3}>
          <mesh material={pick("cap")}>
            <cylinderGeometry args={[1, 0.9, 0.36, 6]} />
          </mesh>
          <mesh position={[0, -0.95, 0]} rotation={[Math.PI, 0, 0]} material={pick("stone")}>
            <coneGeometry args={[0.9, 1.55, 6]} />
          </mesh>
          <mesh position={[0, 0.42, 0]} material={pick(side < 0 ? "w3" : "w2")}>
            <boxGeometry args={[0.5, 0.5, 0.5]} />
          </mesh>
        </group>
      ))}
    </>
  );
}

/* Guias de design ----------------------------------------------------------- */

function Guides({ color, group }: { color: string; group: RefObject<THREE.Group | null> }) {
  const { x, top, bottom } = BOX;
  const rect: [number, number, number][] = [
    [-x, top, 0],
    [x, top, 0],
    [x, bottom, 0],
    [-x, bottom, 0],
    [-x, top, 0],
  ];
  const h = 0.075;
  const dimX = x + 0.22;
  return (
    <group ref={group} position={[0, 0, 1.2]}>
      <Line points={rect} color={color} lineWidth={1} transparent />
      {[
        [-x, top],
        [x, top],
        [x, bottom],
        [-x, bottom],
        [0, top],
        [0, bottom],
      ].map(([hx, hy], i) => (
        <mesh key={i} position={[hx, hy, 0.001]}>
          <planeGeometry args={[h, h]} />
          <meshBasicMaterial color={color} transparent toneMapped={false} />
        </mesh>
      ))}
      {/* Rótulo da camada, acima à esquerda, como num editor. */}
      <Text font={PIXEL_FONT} fontSize={0.13} color={color} anchorX="left" anchorY="bottom" position={[-x, top + 0.07, 0]}>
        {"ILHA_01"}
      </Text>
      <Text font={PIXEL_FONT} fontSize={0.13} color={color} anchorX="right" anchorY="bottom" position={[x, top + 0.07, 0]}>
        {"1280 × 720"}
      </Text>
      {/* Cotas laterais, em espelho. */}
      {[-1, 1].map((side) => (
        <group key={side}>
          <Line
            points={[
              [side * dimX, top, 0],
              [side * dimX, bottom, 0],
            ]}
            color={color}
            lineWidth={1}
            transparent
            dashed
            dashSize={0.05}
            gapSize={0.04}
          />
          <Line
            points={[
              [side * (dimX - 0.05), top, 0],
              [side * (dimX + 0.05), top, 0],
            ]}
            color={color}
            lineWidth={1}
            transparent
          />
          <Line
            points={[
              [side * (dimX - 0.05), bottom, 0],
              [side * (dimX + 0.05), bottom, 0],
            ]}
            color={color}
            lineWidth={1}
            transparent
          />
        </group>
      ))}
    </group>
  );
}

/** Opacidade de tudo dentro de um grupo (materiais transparentes). */
function setOpacity(obj: THREE.Object3D | null, v: number) {
  obj?.traverse((o) => {
    const m = (o as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
    if (!m) return;
    (Array.isArray(m) ? m : [m]).forEach((mm) => {
      mm.opacity = v;
      mm.visible = v > 0.01;
    });
  });
}

/* Diorama -------------------------------------------------------------------- */

function Diorama({ palette, reduced, slot, plan }: { palette: Palette; reduced: boolean; slot: Slot; plan: boolean }) {
  const { solid, wire } = useMats(palette);
  const pickSolid = useMemo<Pick>(() => (name) => solid[name], [solid]);
  const pickWire = useMemo<Pick>(() => () => wire, [wire]);

  const rig = useRef<THREE.Group>(null);
  const guides = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const headWire = useRef<THREE.Group>(null);
  const ui = useRef<(THREE.Object3D | null)[]>([]);
  const uiWire = useRef<(THREE.Object3D | null)[]>([]);
  const hit = useRef({ cx: 0, cy: 0, w: 0, h: 0 });
  const st = useRef({ start: -1, active: false, tiltX: 0, tiltY: 0, blue: 0, blueTarget: 0, hover: 0 });
  const { viewport, size, gl } = useThree();
  // Relógio próprio: o do R3F zera quando a cena pausa fora da tela.
  const time = useRef(0);

  // Começa junto com a entrada do texto (depois do preloader).
  useEffect(() => {
    if (reduced) {
      st.current.start = -100;
      return;
    }
    return onIntro(() => {
      st.current.start = time.current + 0.1;
    });
  }, [reduced]);

  // Ponteiro; o clique na ilha pede ao hero para alternar o modo planta.
  useEffect(() => {
    const el = gl.domElement;
    const inside = (e: MouseEvent) => {
      const r = el.getBoundingClientRect();
      const { cx, cy, w, h } = hit.current;
      return Math.abs(e.clientX - r.left - cx) < w && Math.abs(e.clientY - r.top - cy) < h;
    };
    const move = (e: PointerEvent) => {
      st.current.active = true;
      st.current.hover = inside(e) ? 1 : 0;
      el.style.cursor = st.current.hover ? "pointer" : "";
    };
    const leave = () => {
      st.current.active = false;
      st.current.hover = 0;
      el.style.cursor = "";
    };
    // "click" só dispara sem arrasto: tocar na ilha para rolar a página não conta, nem clicar no fundo.
    const click = (e: MouseEvent) => {
      if (!inside(e)) return;
      window.dispatchEvent(new Event(BLUEPRINT_EVENT));
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    el.addEventListener("click", click);
    return () => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
      el.removeEventListener("click", click);
    };
  }, [gl, reduced]);

  // O modo vem do hero (fonte única); aqui só se anima a transição.
  useEffect(() => {
    st.current.blueTarget = plan ? 1 : 0;
    if (reduced) st.current.blue = st.current.blueTarget;
  }, [plan, reduced]);

  // Escala e posição a partir do espaço livre que o hero reserva (px → unidades do mundo).
  const f = viewport.height / size.height;
  const slotTop = slot?.top ?? size.height * 0.15;
  const slotH = slot?.height ?? size.height * 0.4;
  const unitPx = Math.min(slotH / 2 / HALF_H, size.width / 2 / HALF_W) * 0.96;
  const scale = unitPx * f;
  const y = (size.height / 2 - (slotTop + slotH / 2) - SHIFT * unitPx) * f;
  const hitCx = size.width / 2;
  const hitCy = slotTop + slotH / 2 + SHIFT * unitPx;
  const hitW = BOX.x * unitPx;
  const hitH = BOX.top * unitPx;
  useEffect(() => {
    hit.current = { cx: hitCx, cy: hitCy, w: hitW, h: hitH };
  }, [hitCx, hitCy, hitW, hitH]);

  const solidRef = useRef<THREE.Group>(null);
  const wireRef = useRef<THREE.Group>(null);
  const guideHover = useRef(0);

  useFrame((three, delta) => {
    const dt = Math.min(delta, 0.1);
    time.current += dt;
    markSceneReady();
    const g = rig.current;
    const s = st.current;
    if (!g || s.start === -1) return;
    const now = time.current;
    const t = now - s.start;

    // Abertura: a planta aparece, a ilha sobe para o lugar, o sólido entra e a interface é desenhada.
    const rise = reduced ? 1 : easeOutExpo(clamp01(t / 1.4));
    const solidIn = reduced ? 1 : clamp01((t - 0.7) / 0.6);
    const guidesIn = reduced ? 1 : clamp01((t - 1.3) / 0.5);

    // Pêndulo lento (mantém a frente simétrica) e inclinação em direção ao ponteiro.
    const live = s.active && !reduced;
    const px = live ? three.pointer.x : 0;
    const py = live ? three.pointer.y : 0;
    s.tiltX += (-py * 0.12 - s.tiltX) * damp(dt, 3);
    s.tiltY += (px * 0.3 - s.tiltY) * damp(dt, 3);
    const sway = reduced ? 0 : Math.sin(now * 0.42) * 0.32;
    g.rotation.set(0.22 + s.tiltX, sway + s.tiltY, 0);
    g.position.y = (1 - rise) * -0.9 + (reduced ? 0 : Math.sin(now * 0.9) * 0.035);
    g.scale.setScalar(0.92 + 0.08 * rise);

    // Cabeça acompanha o cursor, de leve.
    const look = live ? px * 0.5 : 0;
    [head.current, headWire.current].forEach((h) => {
      if (h) h.rotation.y += (look - h.rotation.y) * damp(dt, 5);
    });

    // Modo planta: transição curta entre sólido e arame.
    if (!reduced) s.blue += (s.blueTarget - s.blue) * damp(dt, 9);
    const solidA = solidIn * (1 - s.blue);
    setOpacity(solidRef.current, solidA);
    setOpacity(wireRef.current, Math.max(1 - solidIn, s.blue) * rise * 0.9);

    // A interface no monitor é "desenhada" bloco a bloco.
    [ui.current, uiWire.current].forEach((list) =>
      list.forEach((o, i) => {
        if (!o) return;
        const k = reduced ? 1 : easeOutExpo(clamp01((t - 1.0 - i * 0.12) / 0.5));
        o.scale.set(k, k, 1);
      }),
    );

    // Guias: discretas em repouso, firmes com o mouse em cima ou no modo planta.
    const want = Math.max(s.hover, s.blueTarget);
    guideHover.current += (want - guideHover.current) * damp(dt, 8);
    setOpacity(guides.current, guidesIn * (0.5 + 0.5 * guideHover.current));
  });

  return (
    <group position={[0, y, 0]} scale={scale}>
      <group ref={rig}>
        <group ref={solidRef}>
          <Island pick={pickSolid} head={head} screenUi={ui} />
          <Islets pick={pickSolid} />
        </group>
        <group ref={wireRef}>
          <Island pick={pickWire} head={headWire} screenUi={uiWire} />
          <Islets pick={pickWire} />
        </group>
      </group>
      <Guides color={palette.guide} group={guides} />
    </group>
  );
}

function Scene({ reduced, slot, plan }: { reduced: boolean; slot: Slot; plan: boolean }) {
  const theme = useTheme();
  const palette = PALETTE[theme];
  return (
    <>
      <color attach="background" args={[palette.bg]} />
      <fog attach="fog" args={[palette.bg, 10, 22]} />
      <ambientLight intensity={palette.ambient} />
      <hemisphereLight args={[palette.hemiSky, palette.hemiGround, palette.hemiI]} />
      <directionalLight position={[3.5, 5, 6]} intensity={palette.keyI} color={palette.key} />
      <directionalLight position={[-3.5, 5, 6]} intensity={palette.keyI * 0.45} color={palette.key} />
      <pointLight position={[0, -2.5, -2]} intensity={26} distance={12} color={RED} />
      <Diorama palette={palette} reduced={reduced} slot={slot} plan={plan} />
      <Sparkles count={60} scale={[9, 5, 4]} size={2} speed={reduced ? 0 : 0.25} opacity={0.55} color={palette.sparkle} />
    </>
  );
}

export default function HeroCore({ slot, plan }: { slot: Slot; plan: boolean }) {
  const reduced = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  // Com o hero fora da tela, a cena para de renderizar.
  const box = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    if (!box.current) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting));
    io.observe(box.current);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={box} className="absolute inset-0">
      <Canvas
        frameloop={visible ? "always" : "never"}
        aria-hidden
        dpr={[1, 1.75]}
        camera={{ fov: 35, position: [0, 0, 9], near: 0.1, far: 50 }}
        gl={{ antialias: true, powerPreference: "high-performance" }}
        className="!absolute inset-0"
      >
        <Scene reduced={reduced} slot={slot} plan={plan} />
      </Canvas>
    </div>
  );
}
