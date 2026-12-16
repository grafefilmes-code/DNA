import React, {useEffect, useState} from 'react';
import {
  AbsoluteFill,
  Easing,
  Img,
  continueRender,
  delayRender,
  interpolate,
  staticFile,
  useCurrentFrame,
} from 'remotion';
import layout from '../public/logo/layout.json';

export const C = {
  navy: '#133465',
  navyDeep: '#0A1D3C',
  navyLight: '#2A5596',
  cream: '#FFF1C9',
  orange: '#E68D43',
};

export const SERIF = "'EB Garamond', Georgia, serif";

export const ease = {
  out: Easing.bezier(0.16, 1, 0.3, 1), // easeOutExpo-ish
  inOut: Easing.bezier(0.65, 0, 0.35, 1),
  in: Easing.bezier(0.7, 0, 0.84, 0),
};

export const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

export const ramp = (f: number, a: number, b: number, from = 0, to = 1, e = ease.out) =>
  interpolate(f, [a, b], [from, to], {...clamp, easing: e});

/* ---------- fonte ---------- */
export const useFonts = () => {
  const [handle] = useState(() => delayRender('fonts'));
  useEffect(() => {
    const faces = [400, 500, 600].map(
      (w) =>
        new FontFace('EB Garamond', `url(${staticFile(`fonts/eb-garamond-latin-${w}-normal.woff2`)})`, {
          weight: String(w),
        }),
    );
    Promise.all(faces.map((f) => f.load())).then((loaded) => {
      loaded.forEach((f) => document.fonts.add(f));
      continueRender(handle);
    });
  }, [handle]);
};

/* ---------- background em 4 camadas: base, gradiente, noise, elemento vivo ---------- */
export const Background: React.FC<{glowX?: number; glowY?: number; glow?: number; children?: React.ReactNode}> = ({
  glowX = 50,
  glowY = 45,
  glow = 1,
  children,
}) => {
  const f = useCurrentFrame();
  const flicker = 0.92 + 0.08 * Math.sin(f * 1.7) * Math.sin(f * 0.37);
  return (
    <AbsoluteFill style={{backgroundColor: C.navyDeep}}>
      {/* L1 base */}
      <AbsoluteFill style={{backgroundColor: C.navy, opacity: 0.55}} />
      {/* L2 gradiente radial (luz de projetor) */}
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse 60% 55% at ${glowX}% ${glowY}%, rgba(42,85,150,${0.85 * glow * flicker}) 0%, rgba(19,52,101,0.4) 45%, rgba(5,14,30,0.95) 100%)`,
        }}
      />
      {/* L4 elemento vivo: poeira no feixe */}
      <Dust />
      {children}
      {/* L3 grão + vinheta por cima */}
      <Grain />
    </AbsoluteFill>
  );
};

export const Grain: React.FC<{opacity?: number}> = ({opacity = 0.55}) => {
  const f = useCurrentFrame();
  const i = Math.floor(f / 1) % 8;
  const ox = (f * 137) % 200;
  const oy = (f * 71) % 120;
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      <Img
        src={staticFile(`grain/g${i}.png`)}
        style={{
          position: 'absolute',
          left: -ox,
          top: -oy,
          width: 2200,
          height: 1240,
          opacity,
          mixBlendMode: 'overlay',
        }}
      />
      <AbsoluteFill
        style={{background: 'radial-gradient(ellipse 75% 70% at 50% 50%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.55) 100%)'}}
      />
    </AbsoluteFill>
  );
};

const DUST = Array.from({length: 46}, (_, i) => {
  const r = (n: number) => {
    const x = Math.sin(i * 928.37 + n * 113.1) * 43758.5453;
    return x - Math.floor(x);
  };
  return {x: r(1) * 1920, y: r(2) * 1080, s: 1 + r(3) * 3, sp: 0.2 + r(4) * 0.8, ph: r(5) * 6.28, z: r(6)};
});

export const Dust: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      {DUST.map((d, i) => {
        const x = (d.x + f * d.sp * 1.4 + Math.sin(f * 0.03 + d.ph) * 30) % 1920;
        const y = (d.y - f * d.sp * 0.5 + 1080) % 1080;
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: x,
              top: y,
              width: d.s,
              height: d.s,
              borderRadius: '50%',
              background: C.cream,
              opacity: 0.15 + 0.35 * d.z * (0.6 + 0.4 * Math.sin(f * 0.1 + d.ph)),
              filter: `blur(${(1 - d.z) * 1.5}px)`,
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};

/* ---------- câmera 3D ---------- */
export type Cam = {x: number; y: number; z: number; rx: number; ry: number; rz: number; fov: number};

export const lerpCam = (a: Cam, b: Cam, p: number): Cam => ({
  x: a.x + (b.x - a.x) * p,
  y: a.y + (b.y - a.y) * p,
  z: a.z + (b.z - a.z) * p,
  rx: a.rx + (b.rx - a.rx) * p,
  ry: a.ry + (b.ry - a.ry) * p,
  rz: a.rz + (b.rz - a.rz) * p,
  fov: a.fov + (b.fov - a.fov) * p,
});

export const perspectiveFromFov = (fov: number) => 540 / Math.tan((fov * Math.PI) / 360);

/** Mundo 3D visto por uma câmera: aplica a transformação inversa da câmera. */
export const World: React.FC<{cam: Cam; children: React.ReactNode}> = ({cam, children}) => {
  const p = perspectiveFromFov(cam.fov);
  return (
    <AbsoluteFill style={{perspective: p, perspectiveOrigin: '50% 50%', overflow: 'hidden'}}>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          transformStyle: 'preserve-3d',
          transform: `translateZ(${p}px) rotateZ(${-cam.rz}deg) rotateX(${-cam.rx}deg) rotateY(${-cam.ry}deg) translate3d(${-cam.x}px, ${-cam.y}px, ${-cam.z - p}px)`,
        }}
      >
        {children}
      </div>
    </AbsoluteFill>
  );
};

/** Elemento posicionado no espaço (centro em x,y,z do mundo; origem = centro da tela). */
export const Node3D: React.FC<{
  x?: number;
  y?: number;
  z?: number;
  rx?: number;
  ry?: number;
  rz?: number;
  s?: number;
  style?: React.CSSProperties;
  children: React.ReactNode;
}> = ({x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1, style, children}) => (
  <div
    style={{
      position: 'absolute',
      left: 960,
      top: 540,
      transformStyle: 'preserve-3d',
      transformOrigin: '0 0',
      transform: `translate3d(${x}px, ${y}px, ${z}px) rotateX(${rx}deg) rotateY(${ry}deg) rotateZ(${rz}deg) scale(${s})`,
      ...style,
    }}
  >
    <div style={{transform: 'translate(-50%, -50%)', transformStyle: 'preserve-3d'}}>{children}</div>
  </div>
);

/* ---------- tipografia palavra-por-palavra ---------- */
export type Word = {text: string; at: number; color?: string};

export const WordLine: React.FC<{
  words: Word[];
  size: number;
  exitAt: number;
  exitDir: [number, number];
  weight?: number;
  tracking?: number;
  gap?: number;
}> = ({words, size, exitAt, exitDir, weight = 500, tracking = 0.04, gap = 0.28}) => {
  const f = useCurrentFrame();
  const ex = ramp(f, exitAt, exitAt + 10, 0, 1, ease.in);
  return (
    <div
      style={{
        display: 'flex',
        gap: size * gap,
        fontFamily: SERIF,
        fontWeight: weight,
        fontSize: size,
        letterSpacing: `${tracking}em`,
        textTransform: 'uppercase',
        whiteSpace: 'nowrap',
        // Quadruple Exit: posição + blur + opacity + scale
        transform: `translate(${exitDir[0] * ex * 260}px, ${exitDir[1] * ex * 160}px) scale(${1 - 0.12 * ex})`,
        filter: `blur(${ex * 14}px)`,
        opacity: 1 - ex,
      }}
    >
      {words.map((w, i) => {
        const p = ramp(f, w.at, w.at + 12);
        return (
          <span
            key={i}
            style={{
              display: 'inline-block',
              color: w.color ?? C.cream,
              opacity: p,
              transform: `translateY(${(1 - p) * size * 0.45}px) scale(${0.92 + 0.08 * p})`,
              filter: `blur(${(1 - p) * 10}px)`,
            }}
          >
            {w.text}
          </span>
        );
      })}
    </div>
  );
};

/* ---------- logo montada a partir das camadas recortadas ---------- */
type Piece = [number, number, number, number];
const P = layout.pieces as unknown as Record<string, Piece>;
const SCALE = 1920 / layout.W; // 0.96

export const LETTERS = ['w0', 'w1', 'w2', 'w3', 'w4'];
export const FILMES = ['f0', 'f1', 'f2', 'f3', 'f4', 'f5'];

export const pieceStyle = (k: string): React.CSSProperties => {
  const [x, y, w, h] = P[k];
  return {position: 'absolute', left: x * SCALE, top: y * SCALE, width: w * SCALE, height: h * SCALE};
};

export const pieceCenter = (k: string) => {
  const [x, y, w, h] = P[k];
  return {cx: (x + w / 2) * SCALE, cy: (y + h / 2) * SCALE};
};

export const LogoPiece: React.FC<{k: string; style?: React.CSSProperties}> = ({k, style}) => (
  <Img src={staticFile(`logo/${k}.png`)} style={{...pieceStyle(k), ...style}} />
);

/**
 * Montagem da logo: letras vêm do fundo (Z), livro desce sobre o "e",
 * a linha é desenhada do centro e FILMES entra letra a letra.
 */
export const LogoAssemble: React.FC<{start: number; sweepAt?: number}> = ({start, sweepAt}) => {
  const f = useCurrentFrame() - start;
  const breathe = 1 + 0.008 * Math.sin(Math.max(0, f - 70) * 0.06);
  const sweep = sweepAt === undefined ? -1 : ramp(f + start, sweepAt, sweepAt + 26, 0, 1, ease.inOut);
  return (
    <AbsoluteFill style={{transform: `scale(${breathe})`, transformOrigin: '50% 50%'}}>
      <AbsoluteFill style={{perspective: 1100}}>
        {LETTERS.map((k, i) => {
          const p = ramp(f, i * 4, i * 4 + 22);
          return (
            <LogoPiece
              key={k}
              k={k}
              style={{
                opacity: ramp(f, i * 4, i * 4 + 8),
                transform: `translateZ(${(1 - p) * -900}px) translateY(${(1 - p) * 40}px) rotateX(${(1 - p) * 35}deg)`,
                filter: `blur(${(1 - p) * 18}px)`,
              }}
            />
          );
        })}
        {(() => {
          const p = ramp(f, 24, 40);
          return (
            <LogoPiece
              k="book"
              style={{
                opacity: ramp(f, 24, 30),
                transform: `translateY(${(1 - p) * -220}px) rotateZ(${(1 - p) * -8}deg)`,
                filter: `blur(${(1 - p) * 10}px)`,
              }}
            />
          );
        })()}
        <div style={{...pieceStyle('rule'), overflow: 'hidden', clipPath: `inset(0 ${50 - 50 * ramp(f, 40, 60, 0, 1, ease.inOut)}% 0 ${50 - 50 * ramp(f, 40, 60, 0, 1, ease.inOut)}%)`}}>
          <Img src={staticFile('logo/rule.png')} style={{width: '100%', height: '100%'}} />
        </div>
        {FILMES.map((k, i) => {
          const p = ramp(f, 48 + i * 3, 48 + i * 3 + 16);
          const {cx} = pieceCenter(k);
          return (
            <LogoPiece
              key={k}
              k={k}
              style={{
                opacity: p,
                transform: `translateX(${(1 - p) * (cx - 960) * 0.25}px) translateY(${(1 - p) * 18}px)`,
                filter: `blur(${(1 - p) * 8}px)`,
              }}
            />
          );
        })}
      </AbsoluteFill>
      {sweep > 0 && sweep < 1 && (
        <AbsoluteFill
          style={{
            background: `linear-gradient(105deg, rgba(255,241,201,0) ${sweep * 140 - 30}%, rgba(255,241,201,0.22) ${sweep * 140 - 20}%, rgba(255,241,201,0) ${sweep * 140 - 10}%)`,
            mixBlendMode: 'screen',
            WebkitMaskImage: `url(${staticFile('logo/lockup-full.png')})`,
            WebkitMaskSize: '1920px 1080px',
          }}
        />
      )}
    </AbsoluteFill>
  );
};
