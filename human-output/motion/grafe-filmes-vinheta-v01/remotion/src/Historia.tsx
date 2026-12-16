import React from 'react';
import {AbsoluteFill, Audio, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {Background, C, Cam, LogoAssemble, Node3D, SERIF, World, WordLine, clamp, ease, ramp, useFonts} from './common';

/* Opção 2 — momentos-chave da história do cinema → Grafê Filmes.
   780 frames @30fps (26 s). Intro 0–90 | 7 momentos de 72f (90–594) | final 594–780. */

export const HIST_INTRO = 90;
export const HIST_STEP = 72;
export const HIST_FINAL = HIST_INTRO + HIST_STEP * 7; // 594
export const HIST_TOTAL = 780;
const SPACING = 1500;
const MOVE = 30; // duração do dolly entre momentos (>= 30f)

type Moment = {year: string; label: string; caption: string[]; Icon: React.FC<{lf: number}>};

/* ---------------- ícones animados (traço creme, acento laranja) ---------------- */
const stroke = {stroke: C.cream, strokeWidth: 6, fill: 'none', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const};

const Zootropio: React.FC<{lf: number}> = ({lf}) => {
  const off = (lf * 7) % 40;
  return (
    <svg width={420} height={420} viewBox="0 0 420 420">
      <ellipse cx={210} cy={120} rx={150} ry={40} {...stroke} />
      <path d="M60 120 V260 A150 40 0 0 0 360 260 V120" {...stroke} />
      <clipPath id="drum">
        <rect x={60} y={130} width={300} height={110} />
      </clipPath>
      <g clipPath="url(#drum)">
        {Array.from({length: 10}).map((_, i) => (
          <rect key={i} x={50 + i * 40 - off} y={140} width={12} height={70} rx={4} fill={C.orange} opacity={0.9} />
        ))}
      </g>
      <line x1={210} y1={300} x2={210} y2={380} {...stroke} />
      <line x1={140} y1={380} x2={280} y2={380} {...stroke} />
    </svg>
  );
};

const Projetor: React.FC<{lf: number}> = ({lf}) => {
  const beam = ramp(lf, 18, 40);
  const reel = (cx: number, cy: number) => (
    <g transform={`rotate(${lf * 6} ${cx} ${cy})`}>
      <circle cx={cx} cy={cy} r={48} {...stroke} />
      {[0, 60, 120].map((a) => (
        <line key={a} x1={cx} y1={cy} x2={cx + 44 * Math.cos((a * Math.PI) / 180)} y2={cy + 44 * Math.sin((a * Math.PI) / 180)} {...stroke} strokeWidth={4} />
      ))}
    </g>
  );
  return (
    <svg width={420} height={420} viewBox="0 0 420 420" style={{overflow: 'visible'}}>
      <polygon points={`300,250 ${300 + 260 * beam},${250 - 120 * beam} ${300 + 260 * beam},${250 + 120 * beam}`} fill={C.cream} opacity={0.18} />
      {reel(110, 110)}
      {reel(220, 110)}
      <rect x={60} y={190} width={220} height={120} rx={14} {...stroke} />
      <rect x={280} y={230} width={30} height={40} rx={6} fill={C.orange} />
      <line x1={110} y1={310} x2={90} y2={380} {...stroke} />
      <line x1={230} y1={310} x2={250} y2={380} {...stroke} />
    </svg>
  );
};

const Guanabara: React.FC<{lf: number}> = ({lf}) => {
  const frame = ramp(lf, 14, 40, 0, 1, ease.inOut);
  const wave = (y: number, ph: number) => {
    let d = `M20 ${y}`;
    for (let x = 20; x <= 400; x += 10) d += ` L${x} ${y + Math.sin(x * 0.04 + lf * 0.15 + ph) * 8}`;
    return d;
  };
  const corner = 60 * frame;
  return (
    <svg width={420} height={420} viewBox="0 0 420 420">
      <path d="M40 270 C80 270 90 170 130 140 C160 120 170 200 190 230 C210 200 230 90 270 80 C310 72 330 230 380 270" {...stroke} />
      <path d={wave(300, 0)} {...stroke} strokeWidth={5} />
      <path d={wave(330, 1.5)} {...stroke} strokeWidth={4} opacity={0.7} />
      <path d={wave(358, 3)} {...stroke} strokeWidth={3} opacity={0.45} />
      {[
        [10, 40, 1, 1],
        [410, 40, -1, 1],
        [10, 395, 1, -1],
        [410, 395, -1, -1],
      ].map(([x, y, sx, sy], i) => (
        <path key={i} d={`M${x} ${y + sy * corner} L${x} ${y} L${x + sx * corner} ${y}`} stroke={C.orange} strokeWidth={6} fill="none" strokeLinecap="round" />
      ))}
    </svg>
  );
};

const Falado: React.FC<{lf: number}> = ({lf}) => (
  <svg width={420} height={420} viewBox="0 0 420 420">
    <rect x={70} y={20} width={170} height={380} rx={10} {...stroke} />
    {Array.from({length: 6}).map((_, i) => (
      <rect key={i} x={95} y={40 + i * 60 - ((lf * 3) % 60)} width={100} height={46} rx={4} fill="rgba(255,241,201,0.12)" />
    ))}
    <path
      d={Array.from({length: 39})
        .map((_, i) => `${i ? 'L' : 'M'}${220 + Math.sin(i * 0.9 + lf * 0.5) * 10 * (0.5 + Math.abs(Math.sin(i * 0.3 + lf * 0.1)))} ${30 + i * 9.5}`)
        .join(' ')}
      stroke={C.orange}
      strokeWidth={5}
      fill="none"
    />
    {[0, 1, 2].map((k) => {
      const a = (lf * 0.05 + k / 3) % 1;
      return <path key={k} d={`M${290 + a * 60} ${160} Q${320 + a * 80} 210 ${290 + a * 60} 260`} {...stroke} opacity={1 - a} />;
    })}
  </svg>
);

const Technicolor: React.FC<{lf: number}> = ({lf}) => {
  const p = ramp(lf, 8, 40, 0, 1, ease.inOut);
  const r = 90;
  const d = 120 - 70 * p;
  const cols = [C.orange, C.cream, '#5B8BD0'];
  return (
    <svg width={420} height={420} viewBox="0 0 420 420">
      {cols.map((c, i) => {
        const a = (i * 2 * Math.PI) / 3 - Math.PI / 2 + lf * 0.01;
        return <circle key={i} cx={210 + d * Math.cos(a)} cy={215 + d * Math.sin(a)} r={r} fill={c} opacity={0.75} style={{mixBlendMode: 'screen'}} />;
      })}
    </svg>
  );
};

const Scope: React.FC<{lf: number}> = ({lf}) => {
  const p = ramp(lf, 10, 40, 0, 1, ease.inOut);
  const h = 170;
  const w = h * (1.33 + (2.39 - 1.33) * p);
  return (
    <svg width={420} height={420} viewBox="0 0 420 420" style={{overflow: 'visible'}}>
      <rect x={210 - w / 2} y={210 - h / 2} width={w} height={h} {...stroke} />
      <rect x={210 - w / 2 + 14} y={210 - h / 2 + 14} width={w - 28} height={h - 28} fill="rgba(255,241,201,0.08)" />
      <text x={210} y={330} textAnchor="middle" fontFamily={SERIF} fontSize={40} fill={C.orange}>
        {(1.33 + (2.39 - 1.33) * p).toFixed(2)} : 1
      </text>
    </svg>
  );
};

const Digital: React.FC<{lf: number}> = ({lf}) => {
  const n = 8;
  return (
    <svg width={420} height={420} viewBox="0 0 420 420">
      {Array.from({length: n * n}).map((_, i) => {
        const r = Math.sin(i * 91.7) * 43758.5;
        const order = r - Math.floor(r);
        const on = ramp(lf, 6 + order * 34, 12 + order * 34);
        const x = 50 + (i % n) * 40;
        const y = 50 + Math.floor(i / n) * 40;
        const edge = i % n === 0 || i % n === n - 1 || i < n || i >= n * (n - 1);
        return <rect key={i} x={x} y={y} width={34 * on} height={34 * on} fill={edge ? C.orange : C.cream} opacity={edge ? 0.9 : 0.25 + 0.5 * order} />;
      })}
    </svg>
  );
};

const MOMENTS: Moment[] = [
  {year: '1834', label: 'Zootrópio', caption: ['A', 'ilusão', 'do', 'movimento', 'começa', 'a', 'girar.'], Icon: Zootropio},
  {year: '1895', label: 'Cinematógrafo', caption: ['Os', 'Lumière', 'fazem', 'a', 'primeira', 'sessão', 'pública.'], Icon: Projetor},
  {year: '1898', label: 'Cinema no Brasil', caption: ['As', 'primeiras', 'imagens', 'filmadas', 'na', 'Guanabara.'], Icon: Guanabara},
  {year: '1927', label: 'Cinema falado', caption: ['O', 'Cantor', 'de', 'Jazz', 'dá', 'voz', 'à', 'tela.'], Icon: Falado},
  {year: '1932', label: 'Technicolor', caption: ['Três', 'faixas', 'de', 'cor', 'mudam', 'a', 'imagem.'], Icon: Technicolor},
  {year: '1953', label: 'CinemaScope', caption: ['A', 'tela', 'se', 'abre', 'em', 'widescreen.'], Icon: Scope},
  {year: '2002', label: 'Digital', caption: ['Longas', 'inteiros', 'filmados', 'sem', 'película.'], Icon: Digital},
];

/* posição da câmera (x) por frame: intro em -SPACING, momento i em i*SPACING, final em 7*SPACING */
const camAt = (f: number): Cam => {
  const stops = [-SPACING, ...MOMENTS.map((_, i) => i * SPACING), 7 * SPACING];
  const arrive = [0, ...MOMENTS.map((_, i) => HIST_INTRO + i * HIST_STEP), HIST_FINAL];
  let x = stops[0];
  let swing = 0;
  for (let i = 1; i < stops.length; i++) {
    const a = arrive[i] - MOVE;
    const p = interpolate(f, [a, arrive[i]], [0, 1], {...clamp, easing: ease.inOut});
    if (f >= a) {
      x = stops[i - 1] + (stops[i] - stops[i - 1]) * p;
      swing = Math.sin(p * Math.PI);
    }
  }
  const drift = Math.sin(f * 0.02) * 18;
  return {x: x + drift, y: Math.sin(f * 0.015) * 10, z: -260 * swing, rx: 0, ry: 9 * swing, rz: 0, fov: 42};
};

const MomentCard: React.FC<{m: Moment; i: number; f: number}> = ({m, i, f}) => {
  const start = HIST_INTRO + i * HIST_STEP;
  const lf = f - start + 12;
  const exitAt = start + HIST_STEP - MOVE + 4;
  const ex = ramp(f, exitAt, exitAt + 14, 0, 1, ease.in);
  const dirY = i % 2 ? 1 : -1; // momentos consecutivos saem em direções opostas
  const iconIn = ramp(lf, 0, 20);
  const yearIn = ramp(lf, 6, 22);
  if (lf < -40 || f > exitAt + 20) return null;
  return (
    <Node3D x={i * SPACING} y={-20}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 90,
          width: 1500,
          justifyContent: 'center',
          transform: `translateY(${dirY * ex * 180}px) scale(${1 - 0.1 * ex})`,
          filter: `blur(${ex * 16}px)`,
          opacity: 1 - ex,
        }}
      >
        <div style={{transform: `translateZ(80px) scale(${0.85 + 0.15 * iconIn})`, opacity: iconIn, filter: `blur(${(1 - iconIn) * 12}px)`}}>
          <m.Icon lf={lf} />
        </div>
        <div style={{maxWidth: 900}}>
          <div
            style={{
              fontFamily: SERIF,
              fontWeight: 500,
              fontSize: 210,
              lineHeight: 0.9,
              color: C.cream,
              letterSpacing: '0.02em',
              opacity: yearIn,
              transform: `translateY(${(1 - yearIn) * 50}px)`,
              filter: `blur(${(1 - yearIn) * 12}px)`,
            }}
          >
            {m.year}
          </div>
          <div
            style={{
              marginTop: 22,
              fontFamily: SERIF,
              fontSize: 40,
              letterSpacing: '0.32em',
              textTransform: 'uppercase',
              color: C.orange,
              opacity: ramp(lf, 14, 26),
              transform: `translateX(${(1 - ramp(lf, 14, 26)) * -30}px)`,
            }}
          >
            {m.label}
          </div>
          <div style={{marginTop: 18, display: 'flex', flexWrap: 'wrap', columnGap: 14, fontFamily: SERIF, fontSize: 50, color: C.cream}}>
            {m.caption.map((w, k) => {
              const p = ramp(lf, 20 + k * 3, 32 + k * 3);
              return (
                <span key={k} style={{opacity: p, transform: `translateY(${(1 - p) * 20}px)`, filter: `blur(${(1 - p) * 8}px)`, display: 'inline-block'}}>
                  {w}
                </span>
              );
            })}
          </div>
        </div>
      </div>
    </Node3D>
  );
};

const Timeline: React.FC<{f: number; camX: number}> = ({f, camX}) => {
  const vis = ramp(f, 70, 95) * (1 - ramp(f, HIST_FINAL + 30, HIST_FINAL + 46, 0, 1, ease.in));
  const x0 = 260;
  const x1 = 1660;
  const prog = Math.max(0, Math.min(1, camX / (6 * SPACING)));
  return (
    <AbsoluteFill style={{opacity: vis}}>
      <div style={{position: 'absolute', left: x0, width: x1 - x0, top: 960, height: 2, background: 'rgba(255,241,201,0.3)'}} />
      <div style={{position: 'absolute', left: x0, width: (x1 - x0) * prog, top: 959, height: 4, background: C.orange}} />
      {MOMENTS.map((m, i) => {
        const x = x0 + ((x1 - x0) * i) / 6;
        const active = Math.abs(camX - i * SPACING) < SPACING / 2;
        return (
          <React.Fragment key={i}>
            <div style={{position: 'absolute', left: x - 6, top: 954, width: 12, height: 12, borderRadius: 6, background: active ? C.orange : C.cream, opacity: active ? 1 : 0.5}} />
            <div style={{position: 'absolute', left: x - 60, width: 120, top: 978, textAlign: 'center', fontFamily: SERIF, fontSize: 26, letterSpacing: '0.12em', color: C.cream, opacity: active ? 1 : 0.45}}>
              {m.year}
            </div>
          </React.Fragment>
        );
      })}
    </AbsoluteFill>
  );
};

export const Historia: React.FC = () => {
  useFonts();
  const f = useCurrentFrame();
  const cam = camAt(f);
  const introOn = ramp(f, 0, 14);
  const logoStart = HIST_FINAL + 56; // 650
  const finalTextExit = HIST_FINAL + 44;
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <Audio src={staticFile('audio/historia.wav')} />
      <AbsoluteFill style={{opacity: introOn}}>
        <Background glowX={50} glowY={40} glow={0.9} />
        <World cam={cam}>
          {/* intro */}
          <Node3D x={-SPACING} y={-60}>
            <WordLine
              size={120}
              exitAt={HIST_INTRO - MOVE + 2}
              exitDir={[-1, 0]}
              words={[
                {text: 'Momentos', at: 10},
                {text: 'que', at: 20},
              ]}
            />
          </Node3D>
          <Node3D x={-SPACING} y={80}>
            <WordLine
              size={120}
              exitAt={HIST_INTRO - MOVE + 2}
              exitDir={[-1, 0]}
              words={[
                {text: 'mudaram', at: 34},
                {text: 'o', at: 42},
                {text: 'cinema', at: 46, color: C.orange},
              ]}
            />
          </Node3D>
          {MOMENTS.map((m, i) => (
            <MomentCard key={i} m={m} i={i} f={f} />
          ))}
          {/* final: 2026 */}
          <Node3D x={7 * SPACING} y={-40}>
            <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 24}}>
              <WordLine size={210} exitAt={finalTextExit} exitDir={[0, 1]} words={[{text: '2026', at: HIST_FINAL - 6}]} />
              <WordLine
                size={56}
                tracking={0.3}
                exitAt={finalTextExit}
                exitDir={[0, 1]}
                words={[
                  {text: 'O', at: HIST_FINAL + 8, color: C.orange},
                  {text: 'próximo', at: HIST_FINAL + 12, color: C.orange},
                  {text: 'capítulo', at: HIST_FINAL + 18, color: C.orange},
                ]}
              />
            </div>
          </Node3D>
        </World>
        <Timeline f={f} camX={cam.x} />
        {f >= logoStart - 2 && (
          <AbsoluteFill style={{transform: `scale(${interpolate(f, [logoStart, HIST_TOTAL], [1.05, 1], {...clamp, easing: ease.out})})`}}>
            <LogoAssemble start={logoStart} sweepAt={logoStart + 80} />
          </AbsoluteFill>
        )}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
