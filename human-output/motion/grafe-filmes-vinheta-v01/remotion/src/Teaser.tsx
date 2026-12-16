import React from 'react';
import {AbsoluteFill, Audio, Img, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {
  Background,
  C,
  Cam,
  LogoAssemble,
  Node3D,
  SERIF,
  World,
  WordLine,
  clamp,
  ease,
  lerpCam,
  ramp,
  useFonts,
} from './common';
import {interpolate} from 'remotion';

/* Opção 1 — teaser dinâmico de 15 s (450 frames @30fps).
   Mapa: S1 0–82 | S2 75–170 | S3 163–258 | S4 250–334 | S5 326–450 (overlap 7–8f) */

const quadExit = (f: number, at: number, dir: [number, number], dur = 10): React.CSSProperties => {
  const e = ramp(f, at, at + dur, 0, 1, ease.in);
  return {
    transform: `translate(${dir[0] * e * 420}px, ${dir[1] * e * 300}px) scale(${1 + 0.15 * e})`,
    filter: `blur(${e * 22}px)`,
    opacity: 1 - e,
  };
};

const quadEnter = (f: number, at: number, dur = 8): React.CSSProperties => {
  const e = ramp(f, at, at + dur);
  return {opacity: e, filter: `blur(${(1 - e) * 16}px)`};
};

/* ---------- peça de película ---------- */
const FilmFrame: React.FC<{w: number; h: number; tint: number; label?: string}> = ({w, h, tint, label}) => {
  const holes = Math.floor(w / 46);
  return (
    <div
      style={{
        width: w,
        height: h + 80,
        background: '#0B1A33',
        borderRadius: 6,
        position: 'relative',
        boxShadow: '0 30px 60px rgba(0,0,0,0.5)',
      }}
    >
      {[8, h + 52].map((top) => (
        <div key={top} style={{position: 'absolute', left: 0, right: 0, top, display: 'flex', justifyContent: 'space-around'}}>
          {Array.from({length: holes}).map((_, i) => (
            <div key={i} style={{width: 18, height: 20, borderRadius: 3, background: 'rgba(255,241,201,0.75)'}} />
          ))}
        </div>
      ))}
      <div
        style={{
          position: 'absolute',
          left: 14,
          right: 14,
          top: 40,
          height: h,
          borderRadius: 4,
          overflow: 'hidden',
          background: `linear-gradient(${120 + tint * 60}deg, ${C.navyLight} 0%, ${C.navy} 55%, ${tint > 0.6 ? C.orange : '#0E2A55'} 140%)`,
          border: '1px solid rgba(255,241,201,0.25)',
        }}
      >
        {label && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontFamily: SERIF,
              fontSize: h * 0.42,
              color: 'rgba(255,241,201,0.18)',
            }}
          >
            {label}
          </div>
        )}
      </div>
    </div>
  );
};

/* ---------- S1: correntes de película ---------- */
const S1: React.FC = () => {
  const f = useCurrentFrame();
  const cam = lerpCam(
    {x: 0, y: 0, z: -500, rx: 0, ry: 8, rz: 0, fov: 50},
    {x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, fov: 42},
    ramp(f, 0, 75, 0, 1, ease.inOut),
  );
  const on = ramp(f, 0, 12, 0, 1);
  const strips = [
    {y: -330, z: -600, speed: 38, rz: -16, off: 0},
    {y: 40, z: -1200, speed: -30, rz: -16, off: 300},
    {y: 380, z: -300, speed: 46, rz: -16, off: 120},
  ];
  return (
    <AbsoluteFill style={{...quadExit(f, 72, [-1, 0]), ...{opacity: on * (1 - ramp(f, 72, 82, 0, 1, ease.in))}}}>
      <Background glow={on} />
      <World cam={cam}>
        {strips.map((s, i) => (
          <Node3D key={i} x={((f * s.speed + s.off) % 1400) - 700} y={s.y} z={s.z} rz={s.rz}>
            <div style={{display: 'flex', gap: 10}}>
              {Array.from({length: 9}).map((_, k) => (
                <FilmFrame key={k} w={420} h={236} tint={((k + i) * 0.37) % 1} />
              ))}
            </div>
          </Node3D>
        ))}
        <Node3D z={0} y={-40}>
          <WordLine
            size={86}
            exitAt={70}
            exitDir={[-1, 0]}
            words={[
              {text: 'Toda', at: 14},
              {text: 'grande', at: 24},
              {text: 'história', at: 32},
            ]}
          />
        </Node3D>
        <Node3D z={0} y={90}>
          <WordLine
            size={84}
            exitAt={70}
            exitDir={[-1, 0]}
            words={[
              {text: 'começa', at: 42},
              {text: 'com', at: 50},
              {text: 'luz', at: 58, color: C.orange},
            ]}
          />
        </Node3D>
      </World>
    </AbsoluteFill>
  );
};

/* ---------- S2: túnel de quadros (push-in) ---------- */
const S2: React.FC = () => {
  const f = useCurrentFrame(); // local 0..95
  const p = ramp(f, 0, 90, 0, 1, ease.inOut);
  const cam: Cam = {x: Math.sin(f * 0.05) * 60, y: Math.cos(f * 0.04) * 30, z: -p * 7600, rx: 0, ry: 0, rz: p * 12, fov: 60};
  return (
    <AbsoluteFill style={{...quadEnter(f, 0), ...(ramp(f, 85, 95) > 0 ? quadExit(f, 85, [0, -1]) : {})}}>
      <Background glow={0.8} />
      <World cam={cam}>
        {Array.from({length: 14}).map((_, i) => (
          <Node3D key={i} x={i % 2 ? 380 : -380} y={i % 3 === 0 ? -160 : 140} z={-i * 600 - 400} rz={i % 2 ? 6 : -6}>
            <FilmFrame w={720} h={405} tint={(i * 0.29) % 1} label={String(i + 1).padStart(2, '0')} />
          </Node3D>
        ))}
      </World>
      <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center'}}>
        <WordLine
          size={170}
          exitAt={84}
          exitDir={[0, -1]}
          words={[
            {text: 'Quadro', at: 25},
            {text: 'a', at: 35, color: C.orange},
            {text: 'quadro', at: 43},
          ]}
        />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* ---------- S3: o livro vira projetor ---------- */
const S3: React.FC = () => {
  const f = useCurrentFrame(); // local 0..95
  const cam = lerpCam(
    {x: 0, y: -60, z: -500, rx: 8, ry: -28, rz: 0, fov: 45},
    {x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, fov: 40},
    ramp(f, 0, 60, 0, 1, ease.inOut),
  );
  const chev = ramp(f, 7, 27, 0, 1, ease.inOut);
  const pages = ramp(f, 22, 52, 0, 1, ease.out);
  const rays = ramp(f, 37, 77, 0, 1, ease.out);
  return (
    <AbsoluteFill style={{...quadEnter(f, 0), ...(f >= 82 ? quadExit(f, 82, [0, 1]) : {})}}>
      <Background glowY={30} glow={0.6 + rays * 0.6} />
      <World cam={cam}>
        {/* feixes de luz saindo das páginas */}
        <Node3D y={260} z={-80}>
          <svg width={1800} height={760} style={{opacity: rays}}>
            <defs>
              <linearGradient id="ray" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor={C.cream} stopOpacity="0.55" />
                <stop offset="1" stopColor={C.cream} stopOpacity="0" />
              </linearGradient>
            </defs>
            {[-3, -2, -1, 1, 2, 3].map((k) => {
              const spread = 140 * rays;
              const x0 = 900 + k * 22;
              return (
                <polygon
                  key={k}
                  points={`${x0},0 ${x0 + k * spread * 2.2 - 50},760 ${x0 + k * spread * 2.2 + 50},760`}
                  fill="url(#ray)"
                  style={{filter: 'blur(6px)'}}
                />
              );
            })}
          </svg>
        </Node3D>
        <Node3D y={-60} z={60} s={2.6}>
          <div style={{position: 'relative', width: 292, height: 134}}>
            {/* páginas: revela de cima para baixo */}
            <Img
              src={staticFile('logo/book.png')}
              style={{position: 'absolute', inset: 0, clipPath: `inset(0 0 ${100 - pages * 100}% 0)`, filter: `drop-shadow(0 0 ${12 * rays}px rgba(255,241,201,0.6))`}}
            />
            {/* capa laranja: desenha do centro para fora */}
            <Img
              src={staticFile('logo/book.png')}
              style={{position: 'absolute', inset: 0, clipPath: `inset(0 ${50 - 50 * chev}% 62% ${50 - 50 * chev}%)`}}
            />
          </div>
        </Node3D>
        <Node3D y={250} z={140}>
          <WordLine size={96} exitAt={80} exitDir={[0, 1]} words={[{text: 'Da', at: 42}, {text: 'página', at: 49}]} />
        </Node3D>
        <Node3D y={360} z={140}>
          <WordLine size={96} exitAt={80} exitDir={[0, 1]} words={[{text: 'à', at: 62, color: C.orange}, {text: 'tela', at: 69}]} />
        </Node3D>
      </World>
    </AbsoluteFill>
  );
};

/* ---------- S4: contagem regressiva (leader) ---------- */
const S4: React.FC = () => {
  const f = useCurrentFrame(); // local 0..84
  const idx = Math.min(2, Math.floor(Math.max(0, f - 5) / 25));
  const num = 3 - idx;
  const local = Math.max(0, f - 5) - idx * 25;
  const sweep = Math.min(1, local / 25);
  const zoom = interpolate(f, [0, 84], [1.08, 1], clamp);
  const roll = interpolate(f, [0, 60], [4, 0], {...clamp, easing: ease.inOut});
  const exit = ramp(f, 72, 84, 0, 1, ease.in);
  return (
    <AbsoluteFill style={{...quadEnter(f, 0)}}>
      <Background glow={0.9} />
      <AbsoluteFill
        style={{
          alignItems: 'center',
          justifyContent: 'center',
          transform: `scale(${zoom * (1 + exit * 1.6)}) rotate(${roll}deg)`,
          filter: `blur(${exit * 20}px)`,
          opacity: 1 - exit,
        }}
      >
        <div style={{position: 'relative', width: 720, height: 720}}>
          <div
            style={{
              position: 'absolute',
              inset: 0,
              borderRadius: '50%',
              background: `conic-gradient(rgba(230,141,67,0.55) ${sweep * 360}deg, rgba(255,241,201,0.05) ${sweep * 360}deg)`,
            }}
          />
          {[0, 50].map((ins) => (
            <div key={ins} style={{position: 'absolute', inset: ins, borderRadius: '50%', border: `4px solid ${C.cream}`, opacity: 0.85}} />
          ))}
          <div style={{position: 'absolute', left: -400, right: -400, top: 359, height: 2, background: C.cream, opacity: 0.5}} />
          <div style={{position: 'absolute', top: -200, bottom: -200, left: 359, width: 2, background: C.cream, opacity: 0.5}} />
          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontFamily: SERIF,
              fontWeight: 500,
              fontSize: 420,
              color: C.cream,
              lineHeight: 1,
              transform: `scale(${1 + 0.06 * (1 - ramp(local, 0, 8))})`,
            }}
          >
            {num}
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* ---------- S5: revelação da logo ---------- */
const S5: React.FC = () => {
  const f = useCurrentFrame(); // local 0..124 (global 326..450)
  const flash = interpolate(f, [0, 3, 8], [0, 0.5, 0], clamp);
  const push = interpolate(f, [6, 124], [1.06, 1], {...clamp, easing: ease.out});
  return (
    <AbsoluteFill>
      <Background glow={1.1} />
      <AbsoluteFill style={{transform: `scale(${push})`}}>
        <LogoAssemble start={6} sweepAt={74} />
      </AbsoluteFill>
      <AbsoluteFill style={{background: C.cream, opacity: flash * 0.85, mixBlendMode: 'screen'}} />
    </AbsoluteFill>
  );
};

export const Teaser: React.FC = () => {
  useFonts();
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <Audio src={staticFile('audio/teaser.wav')} />
      <Sequence from={0} durationInFrames={82}>
        <S1 />
      </Sequence>
      <Sequence from={75} durationInFrames={95}>
        <S2 />
      </Sequence>
      <Sequence from={163} durationInFrames={95}>
        <S3 />
      </Sequence>
      <Sequence from={250} durationInFrames={84}>
        <S4 />
      </Sequence>
      <Sequence from={326} durationInFrames={124}>
        <S5 />
      </Sequence>
    </AbsoluteFill>
  );
};
