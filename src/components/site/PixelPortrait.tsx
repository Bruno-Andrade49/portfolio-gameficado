/** O personagem do Bruno em pixel: franja escura, olhos grandes, fone no pescoço, camisa vermelha. 20x20. */
export const BUST = [
  "......OOOOOOOO......",
  "....OOHHHHHHHHOO....",
  "...OHHHhhhhhHHHHO...",
  "..OHHHhhhhhHHHHHHO..",
  "..OHHHHHHHHHHHHHHO..",
  "..OHHHSHHHHSSHHHHO..",
  "..OHHSSSHHSSSSSHHO..",
  "..OHSSSSSSSSSSSSHO..",
  ".OOSHHHSSSSSSHHHSOO.",
  ".OSSSwEESSSSwEESSSO.",
  ".OSDSEEESSSSEEESDSO.",
  "..OOSEEESSSSEEESOO..",
  "...OCCSSSSSSSSCCO...",
  "...OSSSMSSSSMSSSO...",
  "....ODSSMMMMSSDO....",
  ".....OODDDDDDOO.....",
  "...OOOODSSSSDOOOO...",
  "..OKGGKRSSSSRKGGKO..",
  ".OORKGKRRSSRRKGKROO.",
  "ORRRRRRRRRRRRRRRRRRO",
];

export const COLORS: Record<string, string> = {
  O: "#231820",
  H: "#3d2b2c",
  h: "#6b4a42",
  S: "#efbb92",
  D: "#cf906b",
  C: "#e7967c",
  E: "#231820",
  w: "#fff8ee",
  M: "#9c4a40",
  K: "#302c3a",
  G: "#9088a6",
  R: "#dc3a30",
  r: "#a3251f",
  P: "#4a66a8",
  Z: "#f2ece2",
};

const HAIR = ["....OOOOOOOO....", "...OHHHHHHHHO...", "..OHHhhhhHHHHO..", "..OHHHHHHHHHHO..", "..OHHSHHHSSHHO..", "..OHSSSSSSSSHO.."];
const FACE = {
  front: [".OSSwESSSSwESSO.", ".OSSEESSSSEESSO.", "..OCSSSSSSSSCO..", "...OSSSMMSSSO...", "....OODDDDOO...."],
  side: [".OSSSwESSSSwESO.", ".OSSSEESSSSEESO.", "..OCSSSSSSSSCO..", "...OSSSSMMSSO...", "....OODDDDOO...."],
  blink: [".OSSSSSSSSSSSSO.", ".OSSOOSSSSOOSSO.", "..OCSSSSSSSSCO..", "...OSSSMMSSSO...", "....OODDDDOO...."],
  happy: [".OSSwESSSSwESSO.", ".OSSEESSSSEESSO.", "..OCSSMMMMSSCO..", "...OSSSMMSSSO...", "....OODDDDOO...."],
};
const CHEST = ["...OKGRSSRGKO...", "..ORRRRRRRRRRO..", ".ORRrRRRRRRrRRO.", ".OSSrRRRRRRrSSO.", ".OSSORRRRRROSSO."];
const LEGS = {
  stand: ["..OOOPPPPPPOOO..", "....OPPPPPPO....", "....OPPOOPPO....", "....OPPOOPPO....", "...OZZZOOZZZO...", "...OOOOOOOOOO..."],
  stride: ["..OOOPPPPPPOOO..", "....OPPPPPPO....", "...OPPPOOPPPO...", "..OPPPO..OPPPO..", "..OZZZO..OZZZO..", "..OOOOO..OOOOO.."],
  pass: ["..OOOPPPPPPOOO..", "....OPPPPPPO....", ".....OPPPPO.....", ".....OPPPPO.....", ".....OZZZZO.....", ".....OOOOOO....."],
  tuck: ["....OPPPPPPO....", "...OPPPPPPPPO...", "..OPPPOOOOPPPO..", "..OZZZO..OZZZO..", "..OOOOO..OOOOO..", "................"],
  sit: ["..OOOPPPPPPOOO..", "...OPPPOOPPPO...", "...OPPO..OPPO...", "...OPPO..OPPO...", "...OZZZOOZZZO...", "...OOOO..OOOO..."],
  swing: ["..OOOPPPPPPOOO..", "...OPPPOOPPPO...", "..OPPO.OPPO.....", "..OPPO.OPPO.....", ".OZZZOOZZZO.....", ".OOOO.OOOO......"],
};

/** Levanta os braços: a mão vai para o lado da cabeça. `hand` é a primeira linha da mão. */
function raise(rows: string[], sides: ("left" | "right")[], hand: number) {
  return rows.map((row, y) => {
    const px = Array.from(row);
    for (const side of sides) {
      const set = (x: number, c: string) => {
        px[side === "left" ? x : 15 - x] = c;
      };
      if (y >= hand && y < 13) {
        const c = y < hand + 2 ? "S" : "R";
        set(0, c);
        set(1, c);
      }
      if (y === 12) set(2, "R");
      // Onde o braço abaixado ficava, só sobra o contorno do tronco.
      if (y > 12 && y < 17) for (let x = 0; x < 5; x++) set(x, x === 4 && y < 16 ? "O" : ".");
    }
    return px.join("");
  });
}

const mirror = (rows: string[]) => rows.map((row) => Array.from(row).reverse().join(""));
const pose = (face: keyof typeof FACE, legs: keyof typeof LEGS) => [...HAIR, ...FACE[face], ...CHEST, ...LEGS[legs]];

/** Tamanho das poses, em pixels do desenho. */
export const FRAME_W = 16;
export const FRAME_H = 22;
/** Sentado, o quanto as pernas passam da borda do elemento. */
export const SIT_DROP = 5;

/** Poses de corpo inteiro. O lado é sempre o direito; para a esquerda, espelhe. */
export const FRAMES = {
  stand: pose("front", "stand"),
  blink: pose("blink", "stand"),
  walk1: pose("side", "stride"),
  walk2: pose("side", "pass"),
  jump: raise(pose("happy", "tuck"), ["left", "right"], 7),
  fall: raise(pose("happy", "stand"), ["left", "right"], 5),
  wave1: raise(pose("happy", "stand"), ["right"], 5),
  wave2: raise(pose("happy", "stand"), ["right"], 8),
  look: pose("side", "stand"),
  sit: pose("happy", "sit"),
  swing1: pose("happy", "swing"),
  swing2: mirror(pose("happy", "swing")),
} satisfies Record<string, string[]>;
export type Frame = keyof typeof FRAMES;

/** Desenha uma pose num canvas de FRAME_W x FRAME_H. */
export function drawFrame(ctx: CanvasRenderingContext2D, frame: Frame) {
  ctx.clearRect(0, 0, FRAME_W, FRAME_H);
  FRAMES[frame].forEach((row, y) =>
    Array.from(row).forEach((c, x) => {
      if (c === ".") return;
      ctx.fillStyle = COLORS[c];
      ctx.fillRect(x, y, 1, 1);
    }),
  );
}

function Sprite({ rows, className, label }: { rows: string[]; className: string; label?: string }) {
  return (
    <svg
      viewBox={`0 0 ${rows[0].length} ${rows.length}`}
      shapeRendering="crispEdges"
      className={className}
      {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
    >
      {rows.flatMap((row, y) =>
        Array.from(row).map((c, x) =>
          c === "." ? null : (
            <g key={`${x}-${y}`}>
              {"Ew".includes(c) && <rect x={x} y={y} width={1} height={1} fill={COLORS.S} />}
              <rect x={x} y={y} width={1} height={1} fill={COLORS[c]} className={"Ew".includes(c) ? "pixel-eye" : undefined} />
            </g>
          ),
        ),
      )}
    </svg>
  );
}

export const PixelPortrait = ({ className = "" }: { className?: string }) => <Sprite rows={BUST} className={className} label="Personagem do Bruno em pixel" />;

export const PixelHero = ({ className = "" }: { className?: string }) => <Sprite rows={FRAMES.stand} className={className} />;
