import { useId, type ReactNode } from "react";
import type { ArtMotif, ArtPalette } from "@/types/product";

/**
 * Original "studio shot" illustrations of crochet pieces, drawn as inline SVG.
 * This is a Server Component: it renders to plain markup and sends no JavaScript to the browser.
 * Every shape gets a repeating stitch texture so it reads as yarn rather than flat vector art.
 */

interface ProductArtProps {
  motif: ArtMotif;
  palette: ArtPalette;
  /** Accessible description, e.g. the product name. Omit for purely decorative use. */
  label?: string;
  className?: string;
}

/* ---------- Small colour + geometry helpers ---------- */

/** Mixes a hex colour towards white (amount > 0) or black (amount < 0). */
function shade(hex: string, amount: number): string {
  const value = parseInt(hex.slice(1), 16);
  const target = amount > 0 ? 255 : 0;
  const t = Math.abs(amount);
  const channel = (shift: number) => Math.round(((value >> shift) & 255) * (1 - t) + target * t);
  return `rgb(${channel(16)}, ${channel(8)}, ${channel(0)})`;
}

/** A circle written as a path, so circles can share the same "fill + texture" helper as other shapes. */
const circle = (cx: number, cy: number, r: number): string =>
  `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0Z`;

const ellipse = (cx: number, cy: number, rx: number, ry: number): string =>
  `M${cx - rx} ${cy}a${rx} ${ry} 0 1 0 ${rx * 2} 0a${rx} ${ry} 0 1 0 ${-rx * 2} 0Z`;

const INK = "#302923";
const LEAF = "#7F9178";
const KRAFT = "#D8C1A2";

/** The drawing context each motif receives. */
interface Kit {
  p: ArtPalette;
  /** Draws a shape filled with a colour and the knitted texture on top. */
  knit: (d: string, fill: string, key?: string) => ReactNode;
  /** Draws a thick yarn "cord" (handles, stems, tentacles). */
  cord: (d: string, stroke: string, width: number, key?: string) => ReactNode;
  flower: (cx: number, cy: number, r: number, petal: string, centre: string, key?: string) => ReactNode;
}

/* ---------- Motifs ---------- */

const motifs: Record<ArtMotif, (kit: Kit) => ReactNode> = {
  tote: ({ p, knit, cord, flower }) => (
    <>
      {cord("M152 214C150 104 250 104 248 214", shade(p.yarn, -0.18), 14)}
      {cord("M132 218C130 120 270 120 268 218", shade(p.yarn, -0.05), 15)}
      {knit("M106 204H294L314 408Q317 436 289 436H111Q83 436 86 408Z", p.yarn)}
      {knit("M104 200H296L299 232H101Z", p.accent)}
      {knit("M96 338H304L306 356H94Z", shade(p.accent, 0.15))}
      {flower(258, 392, 20, "#FBF3E8", p.accent)}
    </>
  ),

  "round-bag": ({ p, knit, cord }) => (
    <>
      {cord("M118 262C96 72 304 72 282 262", shade(p.accent, -0.08), 11)}
      {knit(circle(200, 316, 124), p.yarn)}
      {[98, 72, 46].map((r) => (
        <path key={r} d={circle(200, 316, r)} fill="none" stroke={shade(p.yarn, -0.16)} strokeWidth="3" opacity="0.7" />
      ))}
      {knit(circle(200, 316, 20), p.accent)}
      {knit(circle(78, 270, 14), p.accent, "tassel-knot")}
    </>
  ),

  clutch: ({ p, knit }) => (
    <>
      {knit("M84 238Q84 214 108 214H292Q316 214 316 238V392Q316 416 292 416H108Q84 416 84 392Z", p.yarn)}
      {knit("M84 238Q84 214 108 214H292Q316 214 316 238L212 338Q200 348 188 338Z", shade(p.yarn, -0.1))}
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <path key={i} d={circle(112 + i * 29.3, 216, 7)} fill={shade(p.yarn, -0.1)} />
      ))}
      <path d={circle(200, 330, 14)} fill={p.accent} />
      <path d={circle(200, 330, 8)} fill="none" stroke={shade(p.accent, 0.35)} strokeWidth="2" />
    </>
  ),

  tulips: ({ p, knit, cord }) => {
    const tulip = (cx: number, cy: number, key: string) =>
      knit(
        `M${cx - 30} ${cy - 12}Q${cx - 34} ${cy + 42} ${cx} ${cy + 44}Q${cx + 34} ${cy + 42} ${cx + 30} ${cy - 12}L${cx + 15} ${cy + 4}L${cx} ${cy - 26}L${cx - 15} ${cy + 4}Z`,
        key === "mid" ? shade(p.yarn, -0.08) : p.yarn,
        key,
      );
    return (
      <>
        {cord("M200 440C198 360 150 300 140 236", p.accent, 8, "s1")}
        {cord("M200 440C200 340 202 260 202 196", p.accent, 8, "s2")}
        {cord("M200 440C204 360 252 310 262 250", p.accent, 8, "s3")}
        {knit("M196 420C150 400 128 350 136 304C170 330 190 370 196 420Z", shade(p.accent, -0.1), "leaf1")}
        {knit("M206 420C250 396 274 350 268 312C234 334 214 372 206 420Z", p.accent, "leaf2")}
        {tulip(140, 210, "left")}
        {tulip(202, 170, "mid")}
        {tulip(262, 224, "right")}
        {knit("M176 372H224L228 394H172Z", shade(p.yarn, 0.35), "ribbon")}
      </>
    );
  },

  bouquet: ({ p, knit, flower }) => (
    <>
      {[
        [130, 196, -30],
        [270, 190, 30],
        [200, 140, 0],
        [112, 246, -55],
        [290, 244, 55],
      ].map(([x, y, rotate], i) => (
        <g key={i} transform={`rotate(${rotate} ${x} ${y})`}>
          {knit(ellipse(x, y, 16, 40), i % 2 ? p.accent : shade(p.accent, -0.12), `leaf-${i}`)}
        </g>
      ))}
      {[
        [158, 214, 36],
        [244, 214, 34],
        [200, 182, 38],
        [200, 252, 32],
        [132, 260, 26],
        [270, 260, 26],
      ].map(([x, y, r], i) => (
        <g key={i}>
          {knit(circle(x, y, r), i % 3 === 1 ? shade(p.yarn, -0.1) : p.yarn, `rose-${i}`)}
          <path
            d={`M${x} ${y}m-${r * 0.55} 0a${r * 0.55} ${r * 0.55} 0 1 1 ${r * 0.55} ${r * 0.55}a${r * 0.32} ${r * 0.32} 0 1 1 0-${r * 0.64}`}
            fill="none"
            stroke={shade(p.yarn, -0.25)}
            strokeWidth="3"
            strokeLinecap="round"
          />
        </g>
      ))}
      {knit("M112 268H288L218 440H182Z", KRAFT, "wrap")}
      {knit("M112 268H200L188 440H182Z", shade(KRAFT, -0.08), "wrap-fold")}
      {flower(200, 330, 18, "#FBF3E8", p.accent)}
    </>
  ),

  sunflower: ({ p, knit, cord }) => (
    <>
      {cord("M200 260C204 330 196 380 200 440", LEAF, 10)}
      {knit("M200 380C160 380 132 356 124 326C164 324 190 344 200 380Z", LEAF, "leaf1")}
      {knit("M202 340C240 342 268 318 276 290C238 288 212 308 202 340Z", shade(LEAF, -0.1), "leaf2")}
      {Array.from({ length: 16 }, (_, i) => (
        <g key={i} transform={`rotate(${i * 22.5} 200 196)`}>
          {knit(ellipse(200, 120, 17, 40), i % 2 ? p.yarn : shade(p.yarn, -0.08), `petal-${i}`)}
        </g>
      ))}
      {knit(circle(200, 196, 50), p.accent, "centre")}
      {Array.from({ length: 12 }, (_, i) => {
        const angle = (i / 12) * Math.PI * 2;
        return <path key={i} d={circle(200 + Math.cos(angle) * 30, 196 + Math.sin(angle) * 30, 4)} fill={shade(p.accent, 0.3)} />;
      })}
    </>
  ),

  bear: ({ p, knit }) => {
    const light = shade(p.yarn, 0.45);
    return (
      <>
        {knit(ellipse(200, 362, 96, 84), p.yarn, "body")}
        {knit(ellipse(200, 372, 52, 50), light, "tummy")}
        {knit(ellipse(116, 340, 30, 46), shade(p.yarn, -0.08), "arm-l")}
        {knit(ellipse(284, 340, 30, 46), shade(p.yarn, -0.08), "arm-r")}
        {knit(circle(146, 424, 30), shade(p.yarn, -0.05), "foot-l")}
        {knit(circle(254, 424, 30), shade(p.yarn, -0.05), "foot-r")}
        <path d={circle(146, 424, 15)} fill={light} />
        <path d={circle(254, 424, 15)} fill={light} />
        {knit(circle(134, 150, 32), p.yarn, "ear-l")}
        {knit(circle(266, 150, 32), p.yarn, "ear-r")}
        <path d={circle(134, 150, 17)} fill={light} />
        <path d={circle(266, 150, 17)} fill={light} />
        {knit(circle(200, 214, 84), p.yarn, "head")}
        {knit(ellipse(200, 246, 36, 28), light, "muzzle")}
        <path d={ellipse(200, 234, 11, 8)} fill={p.accent} />
        <path d="M200 242v10M190 256q10 8 20 0" fill="none" stroke={p.accent} strokeWidth="3" strokeLinecap="round" />
        <path d={circle(168, 204, 7)} fill={INK} />
        <path d={circle(232, 204, 7)} fill={INK} />
        <path d={circle(152, 238, 11)} fill="#D99AAB" opacity="0.45" />
        <path d={circle(248, 238, 11)} fill="#D99AAB" opacity="0.45" />
      </>
    );
  },

  bunny: ({ p, knit }) => (
    <>
      <g transform="rotate(-12 164 128)">
        {knit(ellipse(164, 128, 26, 76), p.yarn, "ear-l")}
        <path d={ellipse(164, 134, 12, 56)} fill={p.accent} opacity="0.7" />
      </g>
      <g transform="rotate(14 238 132)">
        {knit(ellipse(238, 132, 26, 76), p.yarn, "ear-r")}
        <path d={ellipse(238, 138, 12, 56)} fill={p.accent} opacity="0.7" />
      </g>
      {knit(ellipse(200, 366, 90, 80), p.yarn, "body")}
      {knit(ellipse(124, 350, 26, 42), shade(p.yarn, -0.06), "arm-l")}
      {knit(ellipse(276, 350, 26, 42), shade(p.yarn, -0.06), "arm-r")}
      {knit(ellipse(152, 428, 36, 22), shade(p.yarn, -0.04), "foot-l")}
      {knit(ellipse(248, 428, 36, 22), shade(p.yarn, -0.04), "foot-r")}
      {knit(circle(200, 238, 76), p.yarn, "head")}
      <path d="M164 232q10 9 20 0M216 232q10 9 20 0" fill="none" stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
      <path d="M194 254l6 6 6-6" fill="none" stroke={shade(p.accent, -0.2)} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <path d={circle(158, 258, 11)} fill={p.accent} opacity="0.55" />
      <path d={circle(242, 258, 11)} fill={p.accent} opacity="0.55" />
      {knit(circle(200, 316, 12), "#FBF3E8", "bow")}
    </>
  ),

  octopus: ({ p, knit, cord }) => (
    <>
      {[
        "M128 300C104 340 120 384 92 404c-14 10-28-6-16-16",
        "M150 310C140 360 158 400 140 428c-10 14-28 2-18-10",
        "M178 316C176 370 186 404 176 436c-6 14-24 8-18-6",
        "M200 318C202 372 206 408 202 438c-2 14 16 16 18 2",
        "M222 316C228 370 222 404 232 434c4 14 22 10 18-4",
        "M250 310C262 360 248 398 266 426c8 12 26 2 18-10",
        "M272 300C298 338 284 382 312 400c12 8 26-8 14-16",
      ].map((d, i) => cord(d, i % 2 ? shade(p.yarn, -0.1) : p.yarn, 20, `t-${i}`))}
      {knit("M106 300C102 200 150 150 200 150S298 200 294 300Q200 330 106 300Z", p.yarn, "dome")}
      <path d={circle(172, 252, 7)} fill={INK} />
      <path d={circle(228, 252, 7)} fill={INK} />
      <path d="M188 272q12 10 24 0" fill="none" stroke={p.accent} strokeWidth="3.5" strokeLinecap="round" />
      <path d={circle(150, 274, 11)} fill="#D99AAB" opacity="0.5" />
      <path d={circle(250, 274, 11)} fill="#D99AAB" opacity="0.5" />
      <path d={ellipse(168, 196, 18, 10)} fill="#ffffff" opacity="0.35" />
    </>
  ),

  "bucket-hat": ({ p, knit }) => (
    <>
      {knit(ellipse(200, 318, 162, 50), shade(p.yarn, -0.08), "brim")}
      {knit("M126 314L142 196Q200 168 258 196L274 314Q200 336 126 314Z", p.yarn, "crown")}
      {knit("M131 280Q200 300 269 280L273 308Q200 330 127 308Z", p.accent, "band")}
      {[0, 1, 2, 3].map((i) => (
        <path key={i} d={`M${150 - i * 6} ${214 + i * 22}Q200 ${200 + i * 22} ${250 + i * 6} ${214 + i * 22}`} fill="none" stroke={shade(p.yarn, -0.14)} strokeWidth="2.5" opacity="0.6" />
      ))}
      <path d="M44 330Q200 404 356 330" fill="none" stroke={shade(p.yarn, -0.2)} strokeWidth="3" opacity="0.5" />
    </>
  ),

  scrunchies: ({ p, cord }) => {
    const ring = (cx: number, cy: number, r: number, colour: string, key: string) => (
      <g key={key}>
        {cord(circle(cx, cy, r), colour, 34)}
        <path d={circle(cx, cy, r + 16)} fill="none" stroke={shade(colour, -0.12)} strokeWidth="7" strokeDasharray="1 11" strokeLinecap="round" />
        <path d={circle(cx, cy, r - 16)} fill="none" stroke={shade(colour, -0.12)} strokeWidth="5" strokeDasharray="1 9" strokeLinecap="round" />
      </g>
    );
    return (
      <>
        {ring(204, 206, 56, "#FBF3E8", "cream")}
        {ring(144, 330, 60, p.yarn, "main")}
        {ring(262, 344, 56, p.accent, "accent")}
      </>
    );
  },

  coasters: ({ p, knit }) => {
    const coaster = (cx: number, cy: number, r: number, base: string, ring: string, key: string) => (
      <g key={key}>
        {knit(circle(cx, cy + 8, r), shade(base, -0.18), `${key}-edge`)}
        {knit(circle(cx, cy, r), base, key)}
        {[0.78, 0.56, 0.34].map((t, i) => (
          <path key={t} d={circle(cx, cy, r * t)} fill="none" stroke={i % 2 ? shade(base, -0.15) : ring} strokeWidth="6" />
        ))}
      </g>
    );
    return (
      <>
        {coaster(150, 220, 96, p.yarn, p.accent, "back")}
        {coaster(256, 338, 92, p.accent, p.yarn, "front")}
      </>
    );
  },

  basket: ({ p, knit }) => (
    <>
      {[
        [170, 170, -34],
        [228, 160, 28],
        [198, 130, 0],
        [140, 214, -62],
        [262, 208, 60],
      ].map(([x, y, rotate], i) => (
        <g key={i} transform={`rotate(${rotate} ${x} ${y})`}>
          {knit(ellipse(x, y, 20, 54), i % 2 ? p.accent : shade(p.accent, -0.14), `leaf-${i}`)}
        </g>
      ))}
      {knit("M118 252H282L268 424Q266 440 250 440H150Q134 440 132 424Z", p.yarn, "body")}
      {[284, 316, 348, 380, 412].map((y, i) => (
        <path key={y} d={`M${122 + i * 2.6} ${y}H${278 - i * 2.6}`} stroke={shade(p.yarn, -0.14)} strokeWidth="3" opacity="0.55" />
      ))}
      {knit("M104 252Q104 232 124 232H276Q296 232 296 252V262Q296 282 276 282H124Q104 282 104 262Z", shade(p.yarn, -0.1), "rim")}
    </>
  ),

  cushion: ({ p, knit }) => (
    <>
      {knit("M96 184Q200 166 304 184Q322 294 304 404Q200 422 96 404Q78 294 96 184Z", p.yarn, "cushion")}
      {Array.from({ length: 5 }, (_, row) =>
        // Even rows have 5 bobbles, odd rows 4 (offset by half a step), like a real bobble stitch.
        Array.from({ length: row % 2 ? 4 : 5 }, (_, col) => {
          const x = 134 + col * 33 + (row % 2 ? 16.5 : 0);
          const y = 222 + row * 36;
          return (
            <g key={`${row}-${col}`}>
              <path d={circle(x, y + 2, 11)} fill={shade(p.yarn, -0.12)} />
              <path d={circle(x, y, 10)} fill={shade(p.yarn, 0.25)} />
            </g>
          );
        }),
      )}
      {[
        [96, 184],
        [304, 184],
        [96, 404],
        [304, 404],
      ].map(([x, y], i) => knit(circle(x, y, 20), p.accent, `pom-${i}`))}
    </>
  ),
};

export default function ProductArt({ motif, palette, label, className }: ProductArtProps) {
  // useId works in Server Components too; it keeps SVG ids unique when many illustrations share a page.
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const textureId = `stitch-${uid}`;
  const glowId = `glow-${uid}`;

  const kit: Kit = {
    p: palette,
    knit: (d, fill, key) => (
      <g key={key}>
        <path d={d} fill={fill} />
        <path d={d} fill={`url(#${textureId})`} />
      </g>
    ),
    cord: (d, stroke, width, key) => (
      <g key={key} fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d={d} stroke={stroke} strokeWidth={width} />
        <path d={d} stroke={`url(#${textureId})`} strokeWidth={width} />
      </g>
    ),
    flower: (cx, cy, r, petal, centre, key) => (
      <g key={key}>
        {Array.from({ length: 5 }, (_, i) => {
          const angle = (i / 5) * Math.PI * 2 - Math.PI / 2;
          return <path key={i} d={circle(cx + Math.cos(angle) * r * 0.62, cy + Math.sin(angle) * r * 0.62, r * 0.48)} fill={petal} />;
        })}
        <path d={circle(cx, cy, r * 0.34)} fill={centre} />
      </g>
    ),
  };

  return (
    <svg
      viewBox="0 0 400 500"
      className={className}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        {/* One row of "v" stitches, repeated across every yarn shape. */}
        <pattern id={textureId} width="10" height="8" patternUnits="userSpaceOnUse">
          <path d="M1 7Q3 1 5 5Q7 1 9 7" fill="none" stroke={INK} strokeOpacity="0.13" strokeWidth="1.2" />
        </pattern>
        <radialGradient id={glowId} cx="50%" cy="38%" r="65%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.75" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="400" height="500" fill={palette.backdrop} />
      <rect width="400" height="500" fill={`url(#${glowId})`} />
      <ellipse cx="200" cy="452" rx="150" ry="18" fill={INK} opacity="0.08" />
      {motifs[motif](kit)}
    </svg>
  );
}
