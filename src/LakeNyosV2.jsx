import React from 'react';
import {AbsoluteFill, Audio, Sequence, Video, staticFile, useCurrentFrame, interpolate} from 'remotion';
import TOKENS from './tokens-ep31v2.json';

// EP31 v2 — LAKE NYOS, 1986 — Visual Investigation ASLI (lemo-opuscar).
// Clean-room grammar adoption (no prompt text/layout copied; CC BY-NC boundary):
// greyscale sources only, ground #0B0C0E, one red accent #FF4A2E (here/now/match),
// one clock in the picture, hard cuts + white flash, camera NEVER moves
// (slow push <=1.06x inside a photo panel only), one finding per layout,
// uncertainty drawn (approx/schematic/inferred), restraint (no slow-mo of the
// catastrophe, no emotional score, casualties = dots + numbers).
// v1 REJECTED by Ricky 2026-12-12 (full-colour paintings + date chips, not VI).
// v2 sources: real archival photos (USGS/NASA, public domain) + code-drawn
// evidence (schematic / chart / dot matrix / plan). See TREATMENT-ep31-v2.md,
// FACTS-ep31-v2.md, SOURCES-ep31-v2.md. VO: Kokoro am_adam (Gemini Charon
// still 429 on probe 2026-12-12; am_michael.pt download failed an
// execution-risk check, so am_adam is the documented fallback).
// Sound: procedural VI bed (low-D drone + pizzicato + pendulum ticks + foley).
// NO licensed music. Script: 13 sentences, 143 words, VO 60.31 s.
const SB = TOKENS.sentenceBounds; // [[start,end] x13] seconds
const F = (sec) => Math.round(sec * 30);
export const EP31V2_FRAMES = 1850; // round((59.86 + 1.8) * 30)
const TOTAL = EP31V2_FRAMES;
const FONT = "'Montserrat', Arial, Helvetica, sans-serif";
const MONO = "'IBM Plex Mono', 'Courier New', monospace";
const SERIF = "'Source Serif 4', Georgia, serif";
const FONT_MONTS = staticFile('fonts/Montserrat-ExtraBold.ttf');
const FONT_MONO = staticFile('fonts/IBMPlexMono-Regular.ttf');
const FONT_MONO_SB = staticFile('fonts/IBMPlexMono-SemiBold.ttf');
const FONT_SERIF = staticFile('fonts/SourceSerif4-Italic.ttf');
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'};

// --- VI palette (STYLE.md §3) ---
const GROUND = '#0B0C0E';
const PANEL = '#141619';
const HAIR = '#2E3238';
const TEXT = '#ECEAE4';
const SEC = '#8B9097';
const TICKC = '#4A4F57';
const RED = '#FF4A2E';
const PAPER = '#E4E0D4';
const INK = '#1D1D1B';

// --- assets (graded greyscale, public domain) ---
const P1 = staticFile('ev31v2/graded/lake-nyos-1986-001.jpg');   // aftermath 1986, USGS
const P2 = staticFile('ev31v2/graded/nyos-lake.jpg');            // aerial, USGS
const P3 = staticFile('ev31v2/graded/lake-nyos-1992-001.jpg');   // 1992 canoe, USGS
const P5 = staticFile('ev31v2/graded/lake-nyos-co2-vent.jpg');   // degassing vent, USGS
const P6 = staticFile('ev31v2/graded/lake-nyos-landsat-2014.jpg'); // Landsat, NASA
const P7 = staticFile('ev31v2/graded/lake-monoun.jpg');          // Monoun satellite
const P8 = staticFile('ev31v2/graded/cow-killed-by-lake-nyos-gasses.jpg'); // cow, USGS
const V1 = staticFile('ev31v2/graded/svs-2348-zoom-in.mp4'); // NASA SVS zoom-in, pre-trimmed 8-10.4s + greyscale grade baked in (ffmpeg hue=s=0, eq contrast 1.22)
const MIX = staticFile('sfx-ep31v2/mix-final.wav');

// --- layout constants (1080x1920; margins 48; content y 48-1700; subs 1720-1860) ---
const MX = 48;            // side margin
const CW = 984;           // content width
const CONTENT_TOP = 48;
const SUB_Y = 1720;

// --- helpers ---
const easeOut = (t) => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);
const ramp = (frame, at, len = 12) => easeOut((frame - at) / len);
const inRange = (frame, a, b) => frame >= a && frame < b;

// White flash at each cut (3-4 frames, STYLE.md §5).
const CUTS = [
  F(0), F(10.70), F(14.40), F(25.16), F(35.18), F(41.14),
  F(46.42), F(50.10), F(55.28), F(59.86),
  F(17.32), F(20.58), // §C row cut-ins
];
const Flash = ({frame}) => {
  let op = 0;
  for (const c of CUTS) {
    if (frame >= c && frame < c + 4) op = Math.max(op, 1 - (frame - c) / 4);
  }
  if (op <= 0) return null;
  return <div style={{position: 'absolute', inset: 0, background: '#fff', opacity: op, zIndex: 60, pointerEvents: 'none'}} />;
};

// Grain overlay (STYLE.md §2: one grain on sources only, never on type/lines).
const GRAIN_URI = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='256' height='256'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2'/%3E%3C/filter%3E%3Crect width='256' height='256' filter='url(%23n)' opacity='0.55'/%3E%3C/svg%3E\")";
const Grain = ({x, y, w, h, o = 0.22}) => (
  <div style={{position: 'absolute', left: x, top: y, width: w, height: h, backgroundImage: GRAIN_URI, opacity: o, zIndex: 5, pointerEvents: 'none'}} />
);

// Source tag: 6x12 chip + `type · source` mono, <=12 chars (STYLE.md §4).
const Tag = ({x, y, text, color = SEC}) => (
  <div style={{position: 'absolute', left: x, top: y, display: 'flex', alignItems: 'center', gap: 8, zIndex: 7}}>
    <div style={{width: 6, height: 12, background: TEXT}} />
    <span style={{fontFamily: MONO, fontSize: 22, color, letterSpacing: 1}}>{text}</span>
  </div>
);

// Timestamp chip (mono, hairline frame).
const Stamp = ({x, y, text, red = false}) => (
  <div style={{position: 'absolute', left: x, top: y, zIndex: 7, border: `1px solid ${red ? RED : HAIR}`, padding: '8px 14px', background: GROUND}}>
    <span style={{fontFamily: MONO, fontWeight: 600, fontSize: 26, color: red ? RED : TEXT, letterSpacing: 1}}>{text}</span>
  </div>
);

const Panel = ({x, y, w, h, children, bg = PANEL, border = true}) => (
  <div style={{position: 'absolute', left: x, top: y, width: w, height: h, background: bg, border: border ? `1px solid ${HAIR}` : 'none', overflow: 'hidden'}}>
    {children}
  </div>
);

// Red circle drawn clockwise 0.5 s (STYLE.md §8: freeze, circle, magnify).
const RedCircle = ({frame, atF, cx, cy, r, sw = 4}) => {
  if (frame < atF) return null;
  const p = easeOut((frame - atF) / 15); // 0.5 s
  const circ = 2 * Math.PI * r;
  return (
    <svg style={{position: 'absolute', left: 0, top: 0, zIndex: 8, pointerEvents: 'none'}} width={1080} height={1920}>
      <circle cx={cx} cy={cy} r={r} fill="none" stroke={RED} strokeWidth={sw}
        strokeDasharray={circ} strokeDashoffset={circ * (1 - p)} transform={`rotate(-90 ${cx} ${cy})`} />
    </svg>
  );
};

// Leader line + bold label (appears once the circle is drawn).
const Leader = ({frame, atF, x1, y1, x2, y2, label}) => {
  if (frame < atF) return null;
  const p = easeOut((frame - atF) / 12);
  return (
    <svg style={{position: 'absolute', left: 0, top: 0, zIndex: 8, pointerEvents: 'none'}} width={1080} height={1920}>
      <line x1={x1} y1={y1} x2={x1 + (x2 - x1) * p} y2={y1 + (y2 - y1) * p} stroke={RED} strokeWidth={2} />
      {p >= 1 && (
        <text x={x2 + 10} y={y2 + 8} fill={RED} fontFamily={MONO} fontWeight={600} fontSize={26} letterSpacing={1}>{label}</text>
      )}
    </svg>
  );
};

// Static VI subtitle: one chunk-line per cue, cut in, no motion (STYLE.md §4).
// Chunks come from tokens (2-4 words each) — each is one static cue.
const CHUNKS = TOKENS.chunks;
const Subtitle = ({frame}) => {
  const t = frame / 30;
  const c = CHUNKS.find((x) => t >= x.startMs / 1000 && t < x.endMs / 1000);
  if (!c) return null;
  return (
    <div style={{position: 'absolute', left: 0, top: SUB_Y, width: 1080, textAlign: 'center', zIndex: 20, pointerEvents: 'none'}}>
      <span style={{fontFamily: FONT, fontWeight: 800, fontSize: 57, color: TEXT, textShadow: '0 2px 0 #000, 0 0 10px #000, 0 0 22px rgba(0,0,0,0.9)'}}>{c.text}</span>
    </div>
  );
};

// --- code-drawn evidence: schematic lake cross-section ----------------------
// Stratified lake: crater walls, surface layer, deep CO2 layer, bubbles.
// overturn=true: bubble column bursts through the surface + foam.
const CrossSection = ({x, y, w, h, overturn = false, frame, frozenAt = null}) => {
  const fr = frozenAt !== null ? frozenAt : frame;
  const bubbles = Array.from({length: 26}, (_, i) => {
    const bx = 0.42 + ((i * 0.037) % 0.16) + Math.sin(fr / 9 + i * 2.3) * 0.012;
    const rise = overturn
      ? ((i * 0.11 + fr * 0.05) % 1.0)
      : ((i * 0.13 + fr * 0.008) % 1.0);
    const by = overturn ? 0.92 - rise * 0.85 : 0.88 - rise * 0.55;
    const r = 3 + (i % 3) * 2.2;
    return {x: bx * w, y: by * h, r};
  });
  return (
    <svg style={{position: 'absolute', left: x, top: y}} width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
      {/* crater walls */}
      <path d={`M0,${h * 0.10} L${w * 0.18},${h * 0.42} L${w * 0.30},${h * 0.98} L${w * 0.70},${h * 0.98} L${w * 0.82},${h * 0.42} L${w},${h * 0.10}`} fill="none" stroke={SEC} strokeWidth={2} />
      {/* water surface */}
      <line x1={w * 0.10} y1={h * 0.30} x2={w * 0.90} y2={h * 0.30} stroke={TEXT} strokeWidth={2.5} />
      {/* deep layer */}
      <path d={`M${w * 0.16},${h * 0.62} L${w * 0.84},${h * 0.62} L${w * 0.72},${h * 0.96} L${w * 0.28},${h * 0.96} Z`} fill="#1B1E22" stroke={HAIR} strokeWidth={1.5} />
      {/* bubbles */}
      {bubbles.map((b, i) => (
        <circle key={i} cx={b.x} cy={b.y} r={b.r} fill="none" stroke={TEXT} strokeWidth={1.5} opacity={0.75} />
      ))}
      {/* overturn: foam burst above the surface */}
      {overturn && (
        <g>
          <path d={`M${w * 0.42},${h * 0.30} Q${w * 0.50},${h * 0.02} ${w * 0.58},${h * 0.30}`} fill="none" stroke={TEXT} strokeWidth={2.5} />
          <path d={`M${w * 0.36},${h * 0.30} Q${w * 0.50},${h * 0.10} ${w * 0.64},${h * 0.30}`} fill="none" stroke={SEC} strokeWidth={2} />
        </g>
      )}
      {/* labels */}
      <text x={w * 0.06} y={h * 0.26} fill={SEC} fontFamily={MONO} fontSize={22}>SURFACE</text>
      <text x={w * 0.06} y={h * 0.70} fill={SEC} fontFamily={MONO} fontSize={22}>DEEP WATER</text>
      <text x={w * 0.62} y={h * 0.70} fill={TICKC} fontFamily={MONO} fontSize={22}>CO2 ≈100,000 t</text>
      <text x={w * 0.06} y={h * 0.08} fill={TICKC} fontFamily={MONO} fontSize={20}>SCHEMATIC</text>
    </svg>
  );
};

// Calm lake before the overturn (drawn, labelled schematic).
const LakeBefore = ({x, y, w, h}) => (
  <svg style={{position: 'absolute', left: x, top: y}} width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
    <path d={`M0,${h * 0.55} Q${w * 0.25},${h * 0.30} ${w * 0.5},${h * 0.52} T${w},${h * 0.48}`} fill="none" stroke={SEC} strokeWidth={2} />
    <line x1={0} y1={h * 0.62} x2={w} y2={h * 0.62} stroke={TEXT} strokeWidth={2.5} />
    <path d={`M0,${h * 0.62} L0,${h} L${w},${h} L${w},${h * 0.62} Z`} fill="#16191D" />
    <text x={w * 0.05} y={h * 0.22} fill={SEC} fontFamily={MONO} fontSize={22}>THE LAKE BEFORE</text>
    <text x={w * 0.05} y={h * 0.90} fill={TICKC} fontFamily={MONO} fontSize={20}>SCHEMATIC</text>
  </svg>
);

// Event timeline chart with red playhead (STYLE.md §8: data chart + playhead).
const TimelineChart = ({x, y, w, h, frame, t0F, t1F}) => {
  const p = interpolate(frame, [t0F, t1F], [0, 1], clamp);
  const px = 60 + p * (w - 120);
  const marks = [
    {x: 0.08, label: '21:00'},
    {x: 0.30, label: 'RUMBLE'},
    {x: 0.55, label: 'OVERTURN'},
    {x: 0.78, label: 'SILENCE'},
    {x: 0.95, label: 'DAWN'},
  ];
  return (
    <svg style={{position: 'absolute', left: x, top: y}} width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
      <line x1={60} y1={h * 0.55} x2={w - 60} y2={h * 0.55} stroke={SEC} strokeWidth={2} />
      {marks.map((m, i) => (
        <g key={i}>
          <line x1={60 + m.x * (w - 120)} y1={h * 0.55 - 8} x2={60 + m.x * (w - 120)} y2={h * 0.55 + 8} stroke={SEC} strokeWidth={2} />
          <text x={60 + m.x * (w - 120)} y={h * 0.55 + 34} fill={SEC} fontFamily={MONO} fontSize={20} textAnchor="middle">{m.label}</text>
        </g>
      ))}
      <line x1={px} y1={10} x2={px} y2={h - 44} stroke={RED} strokeWidth={3} />
      <text x={px} y={h - 8} fill={RED} fontFamily={MONO} fontWeight={600} fontSize={20} textAnchor="middle">T+</text>
    </svg>
  );
};

// Schematic plan: Cameroon + Nyos + Monoun + 25 km ring + villages.
const PlanMap = ({x, y, w, h}) => (
  <svg style={{position: 'absolute', left: x, top: y}} width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
    {/* simplified Africa outline */}
    <path d="M180,20 L420,10 L640,60 L760,180 L820,340 L780,520 L640,700 L520,760 L380,700 L240,560 L140,380 L120,180 Z"
      fill="none" stroke={SEC} strokeWidth={2} />
    {/* Cameroon (schematic block) */}
    <path d="M430,210 L560,200 L600,300 L560,380 L460,360 L420,290 Z" fill="#1B1E22" stroke={TEXT} strokeWidth={1.5} />
    {/* 25 km ring around Nyos */}
    <circle cx={510} cy={290} r={110} fill="none" stroke={RED} strokeWidth={2} strokeDasharray="8 6" />
    {/* Nyos + Monoun */}
    <circle cx={510} cy={290} r={7} fill={RED} />
    <circle cx={585} cy={395} r={5} fill="none" stroke={TEXT} strokeWidth={2} />
    <text x={530} y={282} fill={TEXT} fontFamily={MONO} fontWeight={600} fontSize={22}>NYOS</text>
    <text x={600} y={400} fill={SEC} fontFamily={MONO} fontSize={20}>MONOUN ≈100 km</text>
    <text x={420} y={180} fill={TICKC} fontFamily={MONO} fontSize={20}>CAMEROON — SCHEMATIC, NOT TO SCALE</text>
    {/* villages */}
    <text x={400} y={430} fill={SEC} fontFamily={MONO} fontSize={20}>KAM · CHA · SUBUM</text>
    <text x={640} y={290} fill={RED} fontFamily={MONO} fontSize={20}>25 km</text>
  </svg>
);

// Dots for people: 1,746 red open rings (STYLE.md §8).
const DotMatrix = ({x, y, w, h, count = 1746}) => {
  const cols = 42;
  const rows = 42;
  const cw = w / cols;
  const ch = h / rows;
  const dots = [];
  for (let i = 0; i < count; i++) {
    const cx = (i % cols) * cw + cw / 2;
    const cy = Math.floor(i / cols) * ch + ch / 2;
    dots.push(<circle key={i} cx={cx} cy={cy} r={Math.min(cw, ch) * 0.32} fill="none" stroke={RED} strokeWidth={1.5} />);
  }
  return (
    <svg style={{position: 'absolute', left: x, top: y}} width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
      {dots}
    </svg>
  );
};

// --- main component ----------------------------------------------------------
const WORDS = TOKENS.alignedWords;
const wordAtS = (sent, w) => {
  const [s0, s1] = SB[sent - 1];
  const norm = (s) => s.toLowerCase().replace(/[^a-z0-9'-]/g, '');
  const hit = WORDS.find((x) => norm(x.word) === norm(w) && x.start >= s0 - 0.05 && x.start <= s1 + 0.05);
  return hit ? hit.start : null;
};

export const LakeNyosV2 = () => {
  const frame = useCurrentFrame();
  const t = frame / 30;
  const T_TURNED = wordAtS(9, 'turned'); // S9 breaking second
  const fTurned = F(T_TURNED);

  // ---- §A: cold open — decisive frame (S1-S2, f0-321) ----
  const secA = inRange(frame, F(0), F(10.70));
  // ---- §B: rewind (S3, f321-413) ----
  const secB = inRange(frame, F(10.70), F(14.40));
  // ---- §C: the night — sync grid (S4-S6, f432-755) ----
  const secC = inRange(frame, F(14.40), F(25.16));
  // ---- §D: the test (S7-S8, f755-1055) ----
  const secD = inRange(frame, F(25.16), F(35.18));
  // ---- §E: the breaking second (S9-S10, f1055-1377) ----
  const secE = inRange(frame, F(35.18), F(41.14));
  const secE2 = inRange(frame, F(41.14), F(46.42));
  // ---- §F: verdict / known-unresolved / evidence map / loop-back ----
  const secF1 = inRange(frame, F(46.42), F(50.10));
  const secF2 = inRange(frame, F(50.10), F(55.28));
  const secF3 = inRange(frame, F(55.28), F(59.86));
  const secTail = frame >= F(59.86);

  // T+ stopwatch (S9): T+0 at "turned".
  const tPlus = t - T_TURNED;
  const tPlusStr = tPlus < 0 ? `T−${Math.abs(tPlus).toFixed(1)}s` : `T+${tPlus.toFixed(1)}s`;

  // Rewind clock steps (§B).
  const rewindLabel = frame < F(11.60) ? '22 AUG 1986 — DAWN'
    : frame < F(12.40) ? '22 AUG 1986 — 02:00'
    : frame < F(13.10) ? '21 AUG 1986 — 22:30'
    : '21 AUG 1986 — 21:00';

  // §A slow push inside the photo panel only (<=1.06x).
  const pushA = interpolate(frame, [F(0), F(10.70)], [1.0, 1.05], clamp);

  return (
    <AbsoluteFill style={{backgroundColor: GROUND, overflow: 'hidden'}}>
      <Audio src={MIX} />

      {/* ================= §A ================= */}
      {secA && (
        <AbsoluteFill>
          <div style={{position: 'absolute', left: MX, top: CONTENT_TOP, width: CW, height: 1150, overflow: 'hidden', border: `1px solid ${HAIR}`}}>
            <img src={P1} alt="" style={{width: '100%', height: '100%', objectFit: 'cover', objectPosition: '30% 80%', transform: `scale(${pushA})`, transformOrigin: '30% 80%'}} />
            <Grain x={0} y={0} w={984} h={1150} />
          </div>
          <Stamp x={64} y={64} text="22 AUG 1986 — DAWN" />
          <Tag x={64} y={118} text="PHOTO · USGS" />
          <RedCircle frame={frame} atF={F(1.5)} cx={320} cy={900} r={220} />
          <Leader frame={frame} atF={F(2.2)} x1={470} y1={745} x2={560} y2={690} label="RED WATER — IRON" />
          {/* finding readout */}
          <div style={{position: 'absolute', left: MX, top: 1240, width: CW}}>
            <span style={{fontFamily: FONT, fontWeight: 800, fontSize: 118, color: TEXT, letterSpacing: -2}}>1,746 DEAD</span>
          </div>
          {frame >= F(5.88) && (
            <div style={{position: 'absolute', left: MX, top: 1400}}>
              <span style={{fontFamily: MONO, fontSize: 30, color: SEC, letterSpacing: 2}}>NO WOUNDS — NO STRUGGLE</span>
            </div>
          )}
          {/* lower third: red bar + place (STYLE.md §4) */}
          <div style={{position: 'absolute', left: MX, top: 1520, display: 'flex', alignItems: 'center', gap: 16}}>
            <div style={{width: 8, height: 52, background: RED}} />
            <div>
              <div style={{fontFamily: FONT, fontWeight: 800, fontSize: 36, color: TEXT}}>LAKE NYOS</div>
              <div style={{fontFamily: MONO, fontSize: 22, color: SEC}}>CAMEROON — 6.44°N 10.30°E</div>
            </div>
          </div>
        </AbsoluteFill>
      )}

      {/* ================= §B: rewind ================= */}
      {secB && (
        <AbsoluteFill>
          <div style={{position: 'absolute', inset: 0, background: `repeating-linear-gradient(0deg, transparent 0px, transparent 3px, rgba(236,234,228,0.05) 3px, rgba(236,234,228,0.05) 4px)`}} />
          <div style={{position: 'absolute', left: 0, top: 780, width: 1080, textAlign: 'center'}}>
            <span style={{fontFamily: MONO, fontWeight: 600, fontSize: 44, color: TEXT, letterSpacing: 4}}>◀◀ REWIND</span>
          </div>
          <div style={{position: 'absolute', left: 0, top: 880, width: 1080, textAlign: 'center'}}>
            <span style={{fontFamily: MONO, fontWeight: 600, fontSize: 40, color: RED, letterSpacing: 2}}>{rewindLabel}</span>
          </div>
          <div style={{position: 'absolute', left: 0, top: 980, width: 1080, textAlign: 'center'}}>
            <span style={{fontFamily: MONO, fontSize: 24, color: SEC}}>12 HOURS EARLIER</span>
          </div>
        </AbsoluteFill>
      )}

      {/* ================= §C: sync grid ================= */}
      {secC && (
        <AbsoluteFill>
          {/* stopwatch band */}
          <Panel x={MX} y={CONTENT_TOP} w={CW} h={84}>
            <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
              <span style={{fontFamily: MONO, fontWeight: 600, fontSize: 34, color: TEXT, letterSpacing: 2}}>
                {frame < F(17.32) ? '21:00' : frame < F(20.58) ? '≈21:00 — RUMBLE' : '15 AUG 1984'}
              </span>
            </div>
          </Panel>
          {/* row 1: schematic calm lake (S4) */}
          {frame >= F(14.40) && (
            <Panel x={MX} y={156} w={CW} h={480}>
              <LakeBefore x={0} y={0} w={984} h={480} />
              <Tag x={24} y={24} text="SCHEMATIC · DRAWN" />
              <Stamp x={24} y={420} text="21 AUG — 21:00" />
            </Panel>
          )}
          {/* row 2: testimony card (S5) */}
          {frame >= F(17.32) && (
            <Panel x={MX} y={660} w={CW} h={480} bg={PAPER} border={false}>
              <div style={{position: 'absolute', left: 48, top: 90, width: 888}}>
                <span style={{fontFamily: SERIF, fontStyle: 'italic', fontWeight: 400, fontSize: 52, color: INK, lineHeight: 1.35}}>
                  <span style={{background: `rgba(255,74,46,${0.6 * ramp(frame, F(17.80), 12)})`}}>“I could not speak.</span> I became unconscious.”
                </span>
              </div>
              <Tag x={48} y={330} text="TESTIMONY · SUBUM" color={INK} />
              <div style={{position: 'absolute', left: 48, top: 380}}>
                <span style={{fontFamily: MONO, fontSize: 20, color: TICKC}}>transcription — Joseph Nkwain, Subum</span>
              </div>
            </Panel>
          )}
          {/* row 3: Monoun satellite (S6) */}
          {frame >= F(20.58) && (
            <Panel x={MX} y={1164} w={CW} h={480}>
              <img src={P7} alt="" style={{width: '100%', height: '100%', objectFit: 'contain'}} />
              <Grain x={0} y={0} w={984} h={480} />
              <Tag x={24} y={24} text="SAT · 1984" />
              <Stamp x={24} y={420} text="15 AUG 1984" />
            </Panel>
          )}
          {/* sync line: rumble = sync point (appears S5) */}
          {frame >= F(17.32) && (
            <svg style={{position: 'absolute', left: 0, top: 0, zIndex: 8, pointerEvents: 'none'}} width={1080} height={1920}>
              <line x1={48} y1={900} x2={1032} y2={900} stroke={RED} strokeWidth={3} strokeDasharray="12 8" />
              <text x={880} y={880} fill={RED} fontFamily={MONO} fontWeight={600} fontSize={22}>SYNC — RUMBLE</text>
            </svg>
          )}
        </AbsoluteFill>
      )}

      {/* ================= §D: the test ================= */}
      {secD && (
        <AbsoluteFill>
          {frame < F(29.94) ? (
            /* D1: document strip — water test report (S7) */
            <AbsoluteFill>
              <Panel x={MX} y={CONTENT_TOP} w={CW} h={700} bg={PAPER} border={false}>
                <div style={{position: 'absolute', left: 48, top: 60}}>
                  <span style={{fontFamily: MONO, fontWeight: 600, fontSize: 26, color: INK, letterSpacing: 2}}>WATER TEST — REPORT</span>
                </div>
                <div style={{position: 'absolute', left: 48, top: 170, width: 888}}>
                  <span style={{fontFamily: FONT, fontWeight: 800, fontSize: 72, color: INK, lineHeight: 1.2}}>
                    <span style={{background: `rgba(255,74,46,${0.6 * ramp(frame, F(26.50), 12)})`}}>CO₂</span> — ONLY GAS DETECTED
                  </span>
                </div>
                <div style={{position: 'absolute', left: 48, top: 480}}>
                  <span style={{fontFamily: MONO, fontSize: 24, color: '#555550'}}>SAMPLES: LAKE WATER — 1986</span>
                </div>
                <Tag x={48} y={560} text="REPORT · USGS" color={INK} />
              </Panel>
              <div style={{position: 'absolute', left: MX, top: 820}}>
                <span style={{fontFamily: MONO, fontSize: 26, color: SEC}}>THE KILLER WAS IN THE WATER — NOT IN THE AIR</span>
              </div>
            </AbsoluteFill>
          ) : (
            /* D2: schematic cross-section, calm (S8) */
            <AbsoluteFill>
              <Panel x={MX} y={CONTENT_TOP} w={CW} h={1150}>
                <CrossSection x={0} y={0} w={984} h={1150} overturn={false} frame={frame} />
              </Panel>
              <svg style={{position: 'absolute', left: 0, top: 0, zIndex: 8, pointerEvents: 'none'}} width={1080} height={1920}>
                <line x1={540} y1={48} x2={540} y2={700} stroke={RED} strokeWidth={2} strokeDasharray="8 6" />
              </svg>
              <div style={{position: 'absolute', left: MX, top: 1260, width: CW}}>
                <span style={{fontFamily: MONO, fontSize: 28, color: SEC}}>CO₂ DISSOLVED IN DEEP WATER — HELD BY PRESSURE</span>
              </div>
            </AbsoluteFill>
          )}
        </AbsoluteFill>
      )}

      {/* ================= §E: the breaking second ================= */}
      {secE && (
        <AbsoluteFill>
          <Panel x={MX} y={CONTENT_TOP} w={CW} h={900}>
            <CrossSection x={0} y={0} w={984} h={900} overturn={frame >= fTurned} frame={frame}
              frozenAt={frame >= fTurned && frame < fTurned + 30 ? fTurned : null} />
          </Panel>
          {/* T+ stopwatch */}
          <Stamp x={800} y={64} text={tPlusStr} red />
          {/* freeze + circle + loupe at T+0 */}
          {frame >= fTurned && (
            <AbsoluteFill>
              <RedCircle frame={frame} atF={fTurned} cx={540} cy={543} r={130} />
              <Leader frame={frame} atF={fTurned + 15} x1={630} y1={450} x2={700} y2={400} label="OVERTURN" />
              {/* loupe x2: same schematic pixels, magnified */}
              <Panel x={700} y={180} w={300} h={420}>
                <div style={{position: 'absolute', left: 0, top: 0, width: 1080, height: 1920, transform: 'scale(2)', transformOrigin: '540px 543px'}}>
                  <CrossSection x={48} y={48} w={984} h={900} overturn frame={fTurned} frozenAt={fTurned} />
                </div>
                <div style={{position: 'absolute', left: 12, top: 12, zIndex: 9}}>
                  <span style={{fontFamily: MONO, fontWeight: 600, fontSize: 22, color: RED}}>×2</span>
                </div>
              </Panel>
              <div style={{position: 'absolute', left: MX, top: 990}}>
                <span style={{fontFamily: MONO, fontSize: 22, color: TICKC}}>schematic — reconstruction</span>
              </div>
            </AbsoluteFill>
          )}
          {/* data chart + playhead */}
          <Panel x={MX} y={1060} w={CW} h={320}>
            <TimelineChart x={0} y={0} w={984} h={320} frame={frame} t0F={F(35.18)} t1F={F(40.52)} />
          </Panel>
          <div style={{position: 'absolute', left: MX, top: 1420}}>
            <span style={{fontFamily: MONO, fontSize: 24, color: SEC}}>EVENT TIMELINE — 21 AUG 21:00 → 22 AUG DAWN</span>
          </div>
        </AbsoluteFill>
      )}
      {secE2 && (
        <AbsoluteFill>
          {frame < F(43.50) ? (
            /* map: NASA SVS zoom-in (muted, greyscale grade) — the Video
               MUST sit inside a Sequence starting at the segment's first
               frame: <Video> seeks by the frame relative to its nearest
               Sequence, and without one it seeks by the absolute
               composition frame (42 s at frame 1260 — past the 2.4 s file,
               so it rendered black; measured 2026-12-12). */
            <AbsoluteFill>
              <Panel x={MX} y={CONTENT_TOP} w={CW} h={738}>
                <Sequence from={F(41.14)} durationInFrames={72}>
                  <Video src={V1} startFrom={0} endAt={72} muted
                    style={{width: '100%', height: '100%', objectFit: 'contain'}} />
                </Sequence>
                <Grain x={0} y={0} w={984} h={738} />
              </Panel>
              <Tag x={64} y={64} text="SAT VIDEO · NASA" />
              <Stamp x={64} y={800} text="ZOOM-IN — 2002" />
            </AbsoluteFill>
          ) : (
            /* plan: schematic map */
            <AbsoluteFill>
              <Panel x={MX} y={CONTENT_TOP} w={CW} h={1150}>
                <PlanMap x={0} y={0} w={984} h={1150} />
              </Panel>
              <div style={{position: 'absolute', left: MX, top: 1260, width: CW}}>
                <span style={{fontFamily: MONO, fontSize: 28, color: SEC}}>25 KM RADIUS — NYOS · KAM · CHA · SUBUM</span>
              </div>
            </AbsoluteFill>
          )}
        </AbsoluteFill>
      )}

      {/* ================= §F1: verdict ================= */}
      {secF1 && (
        <AbsoluteFill>
          <Panel x={MX} y={CONTENT_TOP} w={CW} h={500}>
            <div style={{position: 'absolute', left: 48, top: 90}}>
              <span style={{fontFamily: FONT, fontWeight: 800, fontSize: 88, color: TEXT}}>LIMNIC ERUPTION</span>
            </div>
            <div style={{position: 'absolute', left: 48, top: 230}}>
              <span style={{fontFamily: MONO, fontSize: 28, color: SEC}}>LAKE OVERTURN — GAS RELEASED</span>
            </div>
            <div style={{position: 'absolute', left: 48, top: 330, width: 56, height: 56, border: `3px solid ${RED}`, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
              <span style={{fontFamily: MONO, fontWeight: 600, fontSize: 40, color: RED}}>✓</span>
            </div>
            <div style={{position: 'absolute', left: 128, top: 348}}>
              <span style={{fontFamily: MONO, fontSize: 24, color: SEC}}>MECHANISM CONFIRMED</span>
            </div>
          </Panel>
          <Panel x={MX} y={580} w={CW} h={700}>
            <CrossSection x={0} y={0} w={984} h={700} overturn frame={fTurned} frozenAt={fTurned} />
          </Panel>
          <div style={{position: 'absolute', left: MX, top: 1340}}>
            <span style={{fontFamily: MONO, fontSize: 26, color: SEC}}>MECHANISM — CONFIRMED BY WATER TESTS</span>
          </div>
        </AbsoluteFill>
      )}

      {/* ================= §F2: known / unresolved ================= */}
      {secF2 && (
        <AbsoluteFill>
          <Panel x={MX} y={CONTENT_TOP} w={CW} h={720}>
            <div style={{position: 'absolute', left: 48, top: 48}}>
              <span style={{fontFamily: FONT, fontWeight: 800, fontSize: 64, color: TEXT}}>KNOWN <span style={{color: RED}}>✓</span></span>
            </div>
            {['LIMNIC ERUPTION', 'CO₂ — ONLY GAS IN WATER', '1,746 DEAD — 25 KM RADIUS', 'MONOUN 1984 — SAME WAY'].map((s, i) => (
              <div key={i} style={{position: 'absolute', left: 48, top: 170 + i * 120, display: 'flex', gap: 20, alignItems: 'center'}}>
                <div style={{width: 40, height: 40, border: `2px solid ${RED}`, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
                  <span style={{fontFamily: MONO, fontWeight: 600, fontSize: 26, color: RED}}>✓</span>
                </div>
                <span style={{fontFamily: MONO, fontSize: 30, color: TEXT}}>{s}</span>
              </div>
            ))}
          </Panel>
          <div style={{position: 'absolute', left: MX, top: 800, width: CW, height: 720, background: GROUND, border: `2px dashed ${RED}`}}>
            <div style={{position: 'absolute', left: 48, top: 48}}>
              <span style={{fontFamily: FONT, fontWeight: 800, fontSize: 64, color: RED}}>UNKNOWN ?</span>
            </div>
            {['LANDSLIDE?', 'TREMOR?', 'NOTHING AT ALL?'].map((s, i) => (
              <div key={i} style={{position: 'absolute', left: 48, top: 170 + i * 120, display: 'flex', gap: 20, alignItems: 'center'}}>
                <div style={{width: 40, height: 40, border: `2px dashed ${RED}`, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
                  <span style={{fontFamily: MONO, fontWeight: 600, fontSize: 26, color: RED}}>?</span>
                </div>
                <span style={{fontFamily: MONO, fontSize: 30, color: TEXT}}>{s}</span>
              </div>
            ))}
            <div style={{position: 'absolute', left: 48, top: 560}}>
              <span style={{fontFamily: MONO, fontSize: 24, color: TICKC}}>TRIGGER — STILL UNKNOWN</span>
            </div>
          </div>
        </AbsoluteFill>
      )}

      {/* ================= §F3: evidence map ================= */}
      {secF3 && (
        <AbsoluteFill>
          {/* Landsat map panel */}
          <Panel x={MX} y={CONTENT_TOP} w={CW} h={560}>
            <img src={P6} alt="" style={{width: '100%', height: '100%', objectFit: 'contain', transform: `scale(${interpolate(frame, [F(55.28), F(59.86)], [1.0, 1.03], clamp)})`}} />
            <Grain x={0} y={0} w={984} h={560} />
            <Tag x={24} y={24} text="SAT · NASA" />
            <Stamp x={24} y={500} text="LANDSAT — 2014" />
          </Panel>
          {/* plan + dots row */}
          <Panel x={MX} y={644} w={470} h={548}>
            <PlanMap x={-180} y={-60} w={800} h={660} />
          </Panel>
          <Panel x={542} y={644} w={490} h={548}>
            <div style={{position: 'absolute', left: 0, top: 24, width: 490, textAlign: 'center'}}>
              <span style={{fontFamily: FONT, fontWeight: 800, fontSize: 72, color: TEXT}}>1,746</span>
            </div>
            <DotMatrix x={45} y={130} w={400} h={380} count={1746} />
            <div style={{position: 'absolute', left: 0, top: 512, width: 490, textAlign: 'center'}}>
              <span style={{fontFamily: MONO, fontSize: 20, color: SEC}}>ONE DOT PER PERSON</span>
            </div>
          </Panel>
          {/* thumbnail row: five sources */}
          {[
            {src: P1, tag: 'P1 · 1986'},
            {src: P2, tag: 'P2 · AERIAL'},
            {src: P7, tag: 'P7 · 1984'},
            {src: P5, tag: 'P5 · VENT'},
            {src: P8, tag: 'P8 · PROOF'},
          ].map((th, i) => (
            <Panel key={i} x={MX + i * 200} y={1216} w={184} h={280}>
              <img src={th.src} alt="" style={{width: '100%', height: '100%', objectFit: 'cover'}} />
              <Grain x={0} y={0} w={184} h={280} o={0.18} />
              <div style={{position: 'absolute', left: 8, top: 240, zIndex: 7}}>
                <span style={{fontFamily: MONO, fontSize: 18, color: TEXT, textShadow: '0 1px 4px #000'}}>{th.tag}</span>
              </div>
            </Panel>
          ))}
          {/* red links: thumbnails -> lake zone on the Landsat panel */}
          <svg style={{position: 'absolute', left: 0, top: 0, zIndex: 8, pointerEvents: 'none'}} width={1080} height={1920}>
            {[140, 340, 540, 740, 940].map((x, i) => (
              <line key={i} x1={x} y1={1216} x2={540} y2={330} stroke={RED} strokeWidth={2} strokeDasharray="8 6" opacity={0.85} />
            ))}
          </svg>
          <div style={{position: 'absolute', left: MX, top: 1530, width: CW}}>
            <span style={{fontFamily: MONO, fontSize: 26, color: SEC}}>EVIDENCE MAP — EVERY SOURCE POINTS AT THE LAKE</span>
          </div>
        </AbsoluteFill>
      )}

      {/* ================= tail: loop-back (opening frame, annotated) ================= */}
      {secTail && (
        <AbsoluteFill>
          <div style={{position: 'absolute', left: MX, top: CONTENT_TOP, width: CW, height: 1150, overflow: 'hidden', border: `1px solid ${HAIR}`}}>
            <img src={P1} alt="" style={{width: '100%', height: '100%', objectFit: 'cover', objectPosition: '30% 80%'}} />
            <Grain x={0} y={0} w={984} h={1150} />
          </div>
          <Stamp x={64} y={64} text="22 AUG 1986 — DAWN" />
          <RedCircle frame={frame} atF={F(59.86)} cx={320} cy={900} r={220} />
          <div style={{position: 'absolute', left: MX, top: 1240}}>
            <span style={{fontFamily: FONT, fontWeight: 800, fontSize: 64, color: TEXT}}>KNOWN <span style={{color: RED}}>✓</span> LIMNIC ERUPTION</span>
          </div>
          <div style={{position: 'absolute', left: MX, top: 1360}}>
            <span style={{fontFamily: FONT, fontWeight: 800, fontSize: 64, color: RED}}>UNKNOWN ? TRIGGER</span>
          </div>
        </AbsoluteFill>
      )}

      <Subtitle frame={frame} />
      <Flash frame={frame} />
      <style>{`
        @font-face { font-family: 'Montserrat'; src: url(${FONT_MONTS}) format('truetype'); font-weight: 800; font-style: normal; font-display: swap; }
        @font-face { font-family: 'IBM Plex Mono'; src: url(${FONT_MONO}) format('truetype'); font-weight: 400; font-style: normal; font-display: swap; }
        @font-face { font-family: 'IBM Plex Mono'; src: url(${FONT_MONO_SB}) format('truetype'); font-weight: 600; font-style: normal; font-display: swap; }
        @font-face { font-family: 'Source Serif 4'; src: url(${FONT_SERIF}) format('truetype'); font-weight: 400; font-style: italic; font-display: swap; }
      `}</style>
    </AbsoluteFill>
  );
};
