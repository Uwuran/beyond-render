import React, {useMemo} from 'react';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame, interpolate, spring} from 'remotion';
import TOKENS from './tokens-ep23.json';

// EP23 — KELIMUTU (three-lake ladder). Grammar (DEMO-GAYA3D-PLAN.md):
// three-lake summit plate, crater cross-section as the hero mechanism
// shot, mineral-crystal macro, scale reveal (a hiker standing at the
// crater rim in plate-bupu — the crater's size read against a human),
// grade shift warm dawn amber -> cold mineral blue-green -> warm dusk,
// loop-back final frame = frame 1 framing (B8 ends on plate-summit at
// B1's exact frame-0 scale/origin, reached by a one-frame snap + settle
// tail, AC5). LOOK: gaya-3D grammar standard look (teal-navy + amber) —
// Ep20's BATHYMETRIC card satisfied the card rule for this window.
// Beat boundaries derive from the shipped whisper tokens
// (TOKENS.sentenceBounds), never hand-shifted.
// Camera modes per beat: B1 push-in fast | B2 lateral pan, two pushes |
// B3 dive/selam | B4 orbit-arc | B5 push-in slow | B6 macro locked
// (RS1 punch-in 1.0->1.6->2.6x inside) | B7 pull-back slow |
// B8 macro locked settle (snap + tail). 7 distinct modes, no two
// consecutive beats share mode + speed class. Camera follows the VO.
// Lighting passport: warm amber dawn from the LEFT in B1-B2; cold
// mineral light in B3-B6; warm dusk in B7-B8. Vector elements take a
// warm amber rim from the left + teal-navy shadow (#0A1E2A).
// HUNT #14 (see script file "Motion — hunt #14"): AC1 entry 12f/opacity
// 6f; AC3 ONE visible spring in the film (payoff CenterChip only — all
// other chips use ramp pops); AC4 sibling stagger 1-3f irregular;
// AC5 snap + 0.3-0.6s tail on the B8 loop-back; AC6 B2 pan in two
// pushes; AC7 one blur grammar (crisp steps, no blur); AC8 every hold
// keeps one living thing (mist drift); AC9 the "6" counter arrives at
// 1.4x shrinking to rest; AC10 vent pipes reveal via SVG dashoffset;
// AC13 transform + opacity ONLY (particles use transform translate,
// never top/left); RS1 punch-in three levels once in B6; RS4 hold >=1s
// on the "6" counter and on "IRON + MANGANESE"; RS5 tempo slowed one
// notch, hero mechanism beat >=3s; RS6 bullet-time freeze-orbit on the
// S13 payoff (content frozen, camera arcs); RS7 caption 38px in the
// 720-stage = 57px at 1080p (>=56px floor); NS2 keywords act their
// meaning ("BURNS RED" red-glow pulse, caption word "chemistry" amber);
// NS3 counter "6" in decaying steps; NS5 phrase exit one word per
// frame overlapping the next entry ~2f; NS6 counter ticks alternate two
// samples + descending ladder; 2D1 bubbles travel curved MotionPaths
// with tangent orientation; 2D2 one camera transform per Stage.
const SB = TOKENS.sentenceBounds; // [[start,end] x13] seconds
const F = (sec) => Math.round(sec * 30);
export const EP23_FRAMES = F(SB[SB.length - 1][1] + 0.9);
const FONT = "'Montserrat', Arial, Helvetica, sans-serif";
const FONT_URL = staticFile('fonts/Montserrat-ExtraBold.ttf');
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'};
const ramp = (frame, at, len = 12) => {
  const t = Math.min(1, Math.max(0, (frame - at) / len));
  return t * t * (3 - 2 * t);
};
// AC12 — named frame utils (mapRange / snap / distribute)
const mapRange = (frame, a, b, x, y) => interpolate(frame, [a, b], [x, y], clamp);
const snap = (frame, at, from, to) => (frame < at ? from : to);
const normW = (s) => s.toLowerCase().replace(/[^a-z0-9'-]/g, '');
// word lookups use alignedWords (script words with whisper timings):
// raw whisper words normalise numbers to digits ("three" -> "3").
const WORDS = TOKENS.alignedWords || TOKENS.words;
const wordAtS = (sent, w) => {
  const [s0, s1] = SB[sent - 1];
  const hit = WORDS.find((x) => normW(x.word) === normW(w) && x.start >= s0 - 0.05 && x.start <= s1 + 0.05);
  return hit ? hit.start : null;
};
const Bg = ({src}) => (
  <img src={staticFile(src)} alt="" style={{position: 'absolute', left: 0, top: 0, width: 720, height: 1280, objectFit: 'cover'}} />
);
const camT = (frame, dur, from, to, panX = 0, panY = 0, panYFrom = 0) => {
  const s = interpolate(frame, [0, dur], [from, to], clamp);
  const tx = interpolate(frame, [0, dur], [0, panX], clamp);
  const ty = interpolate(frame, [0, dur], [panYFrom, panY], clamp);
  return `scale(${s}) translate(${tx}px, ${ty}px)`;
};
const Stage = ({frame, dur, from, to, origin, panX = 0, panY = 0, panYFrom = 0, scaleFn = null, panFn = null, scene, children, fg}) => {
  const base = camT(frame, dur, from, to, panX, panY, panYFrom);
  const extra = scaleFn ? ` scale(${scaleFn(frame)})` : '';
  const pan = panFn ? ` translate(${panFn(frame)}px, 0px)` : '';
  return (
    <AbsoluteFill style={{overflow: 'hidden', backgroundColor: '#0A1E2A'}}>
      <div style={{position: 'absolute', inset: 0, transform: base + extra + pan, transformOrigin: origin}}>{scene}</div>
      <div style={{position: 'absolute', inset: 0}}>{children}</div>
      {fg}
    </AbsoluteFill>
  );
};
// drifting amber-lit motes (transform-only, AC13) — the motion carrier
const Mist = ({frame, count = 20, speed = 0.5, frozenFrame = null}) => {
  const fr = frozenFrame !== null ? frozenFrame : frame;
  return (
    <div style={{position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', zIndex: 3}}>
      {Array.from({length: count}).map((_, i) => {
        const x = ((i * 173 + fr * 0.35 * speed) % 760) - 20;
        const y = ((i * 211 + fr * (0.25 + (i % 3) * 0.12) * speed) % 1320) - 20;
        const r = 1.6 + (i % 3) * 1.0;
        const o = 0.15 + 0.35 * Math.abs(Math.sin(fr / 14 + i * 1.7));
        return <div key={i} style={{position: 'absolute', left: 0, top: 0, width: r, height: r, borderRadius: '50%', background: 'rgba(245,200,130,0.9)', boxShadow: '0 0 6px rgba(245,166,35,0.7)', opacity: o, transform: `translate(${x}px, ${y}px)`}} />;
      })}
    </div>
  );
};
// gas bubbles rising along curved MotionPaths, tangent-oriented (2D1)
const Bubbles = ({frame, count = 12}) => (
  <div style={{position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', zIndex: 3}}>
    {Array.from({length: count}).map((_, i) => {
      const t = ((frame * (0.004 + (i % 3) * 0.0012) + i * 0.13) % 1);
      // quadratic bezier from lake floor (y~1150) up to the waterline (y~700)
      const x0 = 140 + (i % 4) * 130, y0 = 1150;
      const xc = x0 + (i % 2 === 0 ? 60 : -60), yc = 920;
      const x1 = x0 + (i % 3 === 0 ? 90 : -70), y1 = 690;
      const x = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * xc + t * t * x1;
      const y = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * yc + t * t * y1;
      const dx = 2 * (1 - t) * (xc - x0) + 2 * t * (x1 - xc);
      const dy = 2 * (1 - t) * (yc - y0) + 2 * t * (y1 - yc);
      const ang = Math.atan2(dy, dx) * 180 / Math.PI + 90;
      const r = 3 + (i % 3) * 2.2;
      const o = 0.25 + 0.55 * (1 - t);
      return <div key={i} style={{position: 'absolute', left: 0, top: 0, width: r * 2, height: r * 2.6, borderRadius: '50%', background: 'rgba(180,235,255,0.85)', boxShadow: '0 0 8px rgba(120,220,255,0.8)', opacity: o, transform: `translate(${x}px, ${y}px) rotate(${ang}deg)`}} />;
    })}
  </div>
);
// vent pipes revealing via SVG dashoffset (AC10 — correspondence: each
// path maps one painted vent to one gas stream)
const Vents = ({frame, startF}) => {
  const p1 = ramp(frame, startF, 30);
  const p2 = ramp(frame, startF + 8, 30);
  const p3 = ramp(frame, startF + 16, 30);
  const path = (d, p) => (
    <path d={d} fill="none" stroke="rgba(245,200,130,0.85)" strokeWidth="4" strokeLinecap="round"
      pathLength={100} strokeDasharray="100" strokeDashoffset={100 * (1 - p)} />
  );
  return (
    <svg style={{position: 'absolute', inset: 0, zIndex: 3, pointerEvents: 'none'}} width={720} height={1280} viewBox="0 0 720 1280">
      {path('M180 1180 C 220 1020, 170 900, 230 760', p1)}
      {path('M360 1200 C 350 1040, 410 920, 380 780', p2)}
      {path('M540 1180 C 510 1030, 570 910, 520 770', p3)}
    </svg>
  );
};
const Grain = ({frame}) => (
  <div style={{position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', zIndex: 8, opacity: 0.5}}>
    {Array.from({length: 420}).map((_, i) => {
      const x = ((i * 373 + frame * 197) % 733) - 6;
      const y = ((i * 619 + frame * 311) % 1293) - 6;
      const dark = (i + frame) % 2 === 0;
      return <div key={i} style={{position: 'absolute', left: 0, top: 0, width: 2.4, height: 2.4, background: dark ? 'rgba(0,0,0,0.16)' : 'rgba(255,255,255,0.12)', transform: `translate(${x}px, ${y}px)`}} />;
    })}
  </div>
);
const Grade = ({color, opacity}) => (
  <div style={{position: 'absolute', inset: 0, background: color, opacity, zIndex: 2, pointerEvents: 'none'}} />
);
// Chip — ramp pop (AC1: scale 12f, opacity 6f; AC3: NO spring here).
// Stagger offsets are passed in as f (AC4: 1-3f irregular between siblings).
const Chip = ({frame, f, children, left, top, color = '#F5A623', glow = null, out = null}) => {
  const sc = 0.6 + 0.4 * ramp(frame, f, 12);
  const op = ramp(frame, f, 6);
  if (op <= 0) return null;
  const o = out === null ? 1 : 1 - ramp(frame, out, 12);
  if (o <= 0) return null;
  return (
    <div style={{position: 'absolute', left, top, zIndex: 6, background: 'rgba(6,18,31,0.93)', color, fontFamily: FONT, fontWeight: 800, fontSize: 25, padding: '9px 17px', borderRadius: 10, border: '2px solid rgba(87,199,212,0.75)', opacity: op * o, transform: `scale(${sc})`, whiteSpace: 'nowrap', boxShadow: glow || 'none'}}>{children}</div>
  );
};
// CenterChip — THE one visible spring in the film (AC3, payoff only)
const CenterChip = ({frame, f, children, top = 150}) => {
  const p = spring({frame: frame - f, fps: 30, config: {damping: 11, stiffness: 170, mass: 0.7}});
  if (p <= 0) return null;
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top, display: 'flex', justifyContent: 'center', zIndex: 6, pointerEvents: 'none'}}>
      <div style={{background: 'rgba(6,18,31,0.93)', color: '#F5A623', fontFamily: FONT, fontWeight: 800, fontSize: 23, padding: '10px 18px', borderRadius: 10, border: '2px solid rgba(87,199,212,0.75)', opacity: Math.min(1, p), transform: `scale(${0.6 + 0.4 * p})`, textAlign: 'center', maxWidth: 600, lineHeight: 1.35}}>{children}</div>
    </div>
  );
};
// NS3 counter — hero number arrives in decaying steps, ends exactly on 6;
// AC9: arrives at 1.4x shrinking to rest, once per film.
const Counter = ({frame, sixF}) => {
  const t = Math.max(0, frame - sixF);
  const val = t === 0 ? 0 : Math.round(6 * (1 - Math.exp(-t / 8)));
  const sc = 1 + 0.4 * (1 - ramp(frame, sixF, 12));
  const op = ramp(frame, sixF, 6);
  if (op <= 0) return null;
  return (
    <div style={{position: 'absolute', left: 36, top: 140, zIndex: 6, background: 'rgba(6,18,31,0.93)', color: '#F5A623', fontFamily: FONT, fontWeight: 800, fontSize: 25, padding: '9px 17px', borderRadius: 10, border: '2px solid rgba(87,199,212,0.75)', opacity: op, transform: `scale(${sc})`, whiteSpace: 'nowrap'}}>
      {val} CHANGES IN ONE YEAR
    </div>
  );
};
// Guide silhouette (vector, back view, foreground plane): teal coat,
// amber lantern, pointing arm. Breathing bob + lantern sway. Placed
// bottom-left in B7 as a foreground viewer — never overlapping a painted
// figure. If the still QC reads it pasted-on, DELETE it (Ep21 sapling
// precedent) and rely on the painted hiker in plate-twins.
const Guide = ({frame}) => {
  const bob = Math.sin(frame / 18) * 2;
  const sway = Math.sin(frame / 22) * 4;
  const point = ramp(frame, 10, 14); // arm rises to point across the wall
  return (
    <div style={{position: 'absolute', left: 52, top: 880 + bob, zIndex: 5, transform: `translateY(${bob}px)`}}>
      <svg width={110} height={200} viewBox="0 0 110 200">
        {/* coat */}
        <path d="M55 30 L78 60 L86 150 L70 185 L40 185 L24 150 L32 60 Z" fill="#0E4A56" stroke="#F5A623" strokeWidth="2.5" />
        {/* head */}
        <circle cx="55" cy="18" r="14" fill="#0A1E2A" stroke="#F5A623" strokeWidth="2" />
        {/* pointing arm (right) */}
        <g transform={`rotate(${-8 + 38 * point} 72 70)`}>
          <rect x="70" y="62" width="42" height="9" rx="4" fill="#0E4A56" stroke="#F5A623" strokeWidth="1.5" />
        </g>
        {/* lantern arm (left) + lantern */}
        <g transform={`rotate(${sway} 36 70)`}>
          <rect x="28" y="62" width="9" height="42" rx="4" fill="#0E4A56" stroke="#F5A623" strokeWidth="1.5" />
          <circle cx="32" cy="118" r="11" fill="#F5A623" opacity="0.95" />
          <circle cx="32" cy="118" r="18" fill="rgba(245,166,35,0.25)" />
        </g>
        {/* legs */}
        <rect x="42" y="185" width="10" height="14" fill="#0A1E2A" />
        <rect x="58" y="185" width="10" height="14" fill="#0A1E2A" />
      </svg>
    </div>
  );
};

// ---------- beat boundaries from sentence starts ----------
const BS = SB.map((s) => F(s[0])); // start frame of each sentence
const TOTAL = EP23_FRAMES;
const WZERO = wordAtS(1, 'Zero');
const WFLORES = wordAtS(2, 'Flores');
const WBLUE = wordAtS(3, 'blue');
const WGREEN4 = wordAtS(4, 'green');
const WRED = wordAtS(5, 'red');
const WSIX = wordAtS(6, 'six');
const WVENTS = wordAtS(7, 'vents');
const WIRON = wordAtS(8, 'iron');
const WGREEN10 = wordAtS(10, 'green');
const WCHEM = wordAtS(13, 'chemistry');
const fOf = (w, fb) => (w != null ? F(w) : fb);

// ---------- B1 HOOK (S1-S2): plate-summit. Frame 1 = all THREE coloured
// lakes in one dawn frame. Camera: PUSH-IN FAST.
const BeatB1 = ({frame}) => {
  const dur = BS[2];
  const zeroF = fOf(WZERO, 30);
  const floF = fOf(WFLORES, dur - 60);
  const threeF = dur - 20;
  return (
    <Stage frame={frame} dur={dur} from={1.30} to={1.55} origin="50% 45%"
      scene={<Bg src="bgimg-ep23/plate-summit.jpg" />}>
      <Mist frame={frame} count={20} speed={0.5} />
      {/* hook chip f=-6: the spring is already partway at frame 0, so the
          hook text is visible in the FIRST frame */}
      <Chip frame={frame} f={-6} left={36} top={140}>THREE LAKES. ONE VOLCANO.</Chip>
      <Chip frame={frame} f={floF} left={36} top={200} color="#9FE8C9">KELIMUTU, FLORES</Chip>
      <Chip frame={frame} f={threeF} left={36} top={260} color="#9FE8C9">3 CRATER LAKES · 1,639 M</Chip>
      <Grade color="rgba(245,166,35,0.10)" opacity={1 - ramp(frame, dur * 0.6, dur * 0.4)} />
    </Stage>
  );
};

// ---------- B2 LAKE 1 (S3): plate-bupu. Deep-blue lake; the painted
// hiker at the rim is the scale reveal. Camera: LATERAL PAN in TWO
// pushes (AC6 — two accelerating segments, not one ease).
const BeatB2 = ({frame}) => {
  const start = BS[2];
  const f = frame - start;
  const dur = BS[3] - start;
  const blueF = fOf(WBLUE, 10) - start;
  // two-push pan: first push 0-55% of the beat, second push 55-100%.
  // EDGE FIX: pan runs NEGATIVE (right-to-left) and stays within the
  // scale overflow margin — a +95px pan at scale 1.22 left a 34px dark
  // gap on the left edge (seen on the run-4 master f460 still). At
  // scale 1.25 the overflow is 90px/side; max on-screen shift 60*1.25
  // = 75px < 90px, so the frame stays full-bleed.
  const panX = f < dur * 0.55
    ? interpolate(f, [0, dur * 0.55], [0, -35], clamp)
    : interpolate(f, [dur * 0.55, dur], [-35, -60], clamp);
  return (
    <Stage frame={f} dur={dur} from={1.25} to={1.25} origin="50% 50%" panX={0}
      panFn={() => panX}
      scene={<Bg src="bgimg-ep23/plate-bupu.jpg" />}>
      <Mist frame={f} count={22} speed={0.55} />
      <Chip frame={f} f={blueF} left={36} top={140}>TIWU ATA BUPU</Chip>
      <Chip frame={f} f={blueF + 2} left={36} top={200} color="#9FE8C9">LAKE OF OLD PEOPLE</Chip>
      <Chip frame={f} f={blueF + 3} left={36} top={260} color="#9FE8C9">USUALLY BLUE</Chip>
      <Grade color="rgba(245,166,35,0.08)" opacity={1} />
    </Stage>
  );
};

// ---------- B3 LAKE 2 (S4): plate-green. The green lake of the young.
// Camera: DIVE into the green water.
const BeatB3 = ({frame}) => {
  const start = BS[3];
  const f = frame - start;
  const dur = BS[4] - start;
  const grF = fOf(WGREEN4, 10) - start;
  return (
    <Stage frame={f} dur={dur} from={1.15} to={1.42} origin="50% 55%" panYFrom={40} panY={-40}
      scene={<Bg src="bgimg-ep23/plate-green.jpg" />}>
      <Mist frame={f} count={18} speed={0.45} />
      <Chip frame={f} f={grF} left={36} top={140}>TIWU KO'O FAI NUWA MURI</Chip>
      <Chip frame={f} f={grF + 2} left={36} top={200} color="#9FE8C9">LAKE OF YOUNG MEN AND MAIDENS</Chip>
      <Chip frame={f} f={grF + 3} left={36} top={260} color="#9FE8C9">TURNS GREEN</Chip>
      <Grade color="rgba(120,220,200,0.08)" opacity={1} />
    </Stage>
  );
};

// ---------- B4 LAKE 3 (S5): plate-red. The Bewitched Lake, rust-red.
// Camera: ORBIT-ARC around the red crater.
const BeatB4 = ({frame}) => {
  const start = BS[4];
  const f = frame - start;
  const dur = BS[5] - start;
  const redF = fOf(WRED, 10) - start;
  const pulse = 0.5 + 0.5 * Math.sin(f / 9); // NS2: "BURNS RED" glows
  return (
    <Stage frame={f} dur={dur} from={1.25} to={1.25} origin="50% 50%" panX={-60} panY={25}
      scene={<Bg src="bgimg-ep23/plate-red.jpg" />}>
      <Mist frame={f} count={16} speed={0.4} />
      <Chip frame={f} f={redF} left={36} top={140}>TIWU ATA POLO</Chip>
      <Chip frame={f} f={redF + 2} left={36} top={200} color="#9FE8C9">THE BEWITCHED LAKE</Chip>
      <Chip frame={f} f={redF + 3} left={36} top={260} color="#FF6B5E" glow={`0 0 ${12 + 14 * pulse}px rgba(255,90,60,0.55)`}>BURNS RED</Chip>
      <Grade color="rgba(200,60,30,0.10)" opacity={1} />
    </Stage>
  );
};

// ---------- B5 CHANGE COUNT (S6): plate-change. One lake mid-change,
// half blue / half red. The "6" counter arrives in decaying steps
// (NS3) and holds >=1s (RS4). Camera: PUSH-IN SLOW.
const BeatB5 = ({frame}) => {
  const start = BS[5];
  const f = frame - start;
  const dur = BS[6] - start;
  const sixF = fOf(WSIX, 10) - start;
  return (
    <Stage frame={f} dur={dur} from={1.08} to={1.30} origin="50% 60%"
      scene={<Bg src="bgimg-ep23/plate-change.jpg" />}>
      <Mist frame={f} count={18} speed={0.5} />
      <Counter frame={f} sixF={sixF} />
      <Grade color="rgba(160,200,230,0.10)" opacity={1} />
    </Stage>
  );
};

// ---------- B6 MECHANISM (S7-S8): plate-cross (hero cross-section).
// Vents pour gas and minerals; crystals fill the frame (HERO MAKRO).
// Camera: MACRO LOCKED + RS1 jump-cut punch-in 1.0->1.6->2.6x (hard
// steps at +40f and +85f, ticks in the mix at the same times).
const BeatB6 = ({frame}) => {
  const start = BS[6];
  const f = frame - start;
  const dur = BS[8] - start;
  const ventF = fOf(WVENTS, 10) - start;
  const ironF = fOf(WIRON, 10) - start;
  const punch = f < 40 ? 1.0 : f < 85 ? 1.6 : 2.6;
  return (
    <Stage frame={f} dur={dur} from={1.18} to={1.18} origin="50% 60%"
      scaleFn={() => punch}
      scene={<Bg src="bgimg-ep23/plate-cross.jpg" />}>
      <Bubbles frame={f} count={12} />
      <Vents frame={f} startF={ventF} />
      <Chip frame={f} f={ventF} left={36} top={140}>VOLCANIC VENTS</Chip>
      <Chip frame={f} f={ventF + 2} left={36} top={200} color="#9FE8C9">GAS AND MINERALS</Chip>
      <Chip frame={f} f={ironF} left={36} top={260} color="#9FE8C9">IRON + MANGANESE</Chip>
      <Chip frame={f} f={ironF + 3} left={36} top={320} color="#9FE8C9">RUST SHIFTS THE COLOUR</Chip>
      <Grade color="rgba(120,220,200,0.06)" opacity={1} />
    </Stage>
  );
};

// ---------- B7 TWINS (S9-S10): plate-twins. Two lakes side by side
// behind their shared wall — one green, one red. Camera: PULL-BACK SLOW.
const BeatB7 = ({frame}) => {
  const start = BS[8];
  const f = frame - start;
  const dur = BS[10] - start;
  const ownF = fOf(wordAtS(9, 'vents'), 10) - start;
  const grF = fOf(WGREEN10, 10) - start;
  return (
    <Stage frame={f} dur={dur} from={1.35} to={1.10} origin="50% 50%"
      scene={<Bg src="bgimg-ep23/plate-twins.jpg" />}>
      <Mist frame={f} count={22} speed={0.5} />
      <Guide frame={f} />
      <Chip frame={f} f={ownF} left={36} top={140}>OWN VENTS, OWN TIMING</Chip>
      <Chip frame={f} f={grF} left={36} top={200} color="#9FE8C9">GREEN BESIDE RED</Chip>
      <Grade color="rgba(245,166,35,0.10)" opacity={1} />
    </Stage>
  );
};

// ---------- B8 UNREADABLE + PAYOFF (S11-S13): plate-summit again,
// settling to frame-1's EXACT framing (scale 1.30, origin 50% 45% —
// B1 frame-0 scale/origin). AC5: one-frame snap (1.10 -> 1.34) +
// 0.4s settle tail to 1.30. RS6: during S13 the mist freezes while
// the camera arcs (bullet-time freeze-orbit).
const BeatB8 = ({frame}) => {
  const start = BS[10];
  const f = frame - start;
  const dur = TOTAL - start;
  const s13F = BS[12] - start;
  const chemF = fOf(WCHEM, 8) - start;
  const noCalF = fOf(wordAtS(11, 'nobody'), 8) - start;
  const noWarnF = fOf(wordAtS(12, 'warning'), 8) - start;
  // snap scale: beat frame 0 holds B7's end framing (1.10), frame 1
  // snaps to 1.34, then settles to 1.30 over 12f (0.4s tail)
  const scaleFn = (fr) => {
    if (fr < 1) return 1.10;
    return 1.34 - 0.04 * ramp(fr, 1, 12);
  };
  // freeze-orbit: mist frozen from S13, camera arcs -40..40px
  const frozen = f >= s13F;
  const panFn = (fr) => (fr < s13F ? 0 : mapRange(fr, s13F, dur, -40, 40));
  return (
    <Stage frame={f} dur={dur} from={1.0} to={1.0} origin="50% 45%"
      scaleFn={scaleFn} panFn={panFn}
      scene={<Bg src="bgimg-ep23/plate-summit.jpg" />}>
      <Mist frame={f} count={20} speed={0.5} frozenFrame={frozen ? s13F : null} />
      {/* TEXT-COLLISION FIX: both chips fade out before the CenterChip
          lands at chemF — the CenterChip spans the full width at top 150
          and would otherwise cover "NO CALENDAR" (top 140). */}
      <Chip frame={f} f={noCalF} out={chemF - 2} left={36} top={140}>NO CALENDAR</Chip>
      <Chip frame={f} f={noWarnF} out={chemF - 2} left={36} top={200} color="#9FE8C9">NO WARNING</Chip>
      <CenterChip frame={f} f={chemF} top={150}>THIS WASN'T MAGIC. THIS WAS CHEMISTRY.</CenterChip>
      <Grade color="rgba(245,166,35,0.10)" opacity={1} />
    </Stage>
  );
};

// ---------- captions: ONE system (Ricky 2026-12-05 final spec) —
// Montserrat ExtraBold, dark smoked pill rgba(28,28,32,0.58), luminance
// frost on the spoken word, upcoming words 82% white, pop spring, no
// outline. RS7: fontSize 38 in the 720-stage = 57px at 1080p (>=56px).
// NS2: hero words act their meaning — "red" glows red, "chemistry"
// turns amber. NS5: the outgoing phrase fades over 4f overlapping the
// next entry.
const normWord = (s) => s.toLowerCase().replace(/[^a-z0-9']/g, '');
const HERO_STYLE = {
  red: {color: '#FF8A7A', textShadow: '0 0 12px rgba(255,90,60,0.8)'},
  chemistry: {color: '#F5A623'},
};
const DISPLAY_WORDS = (() => {
  const disp = [];
  TOKENS.chunks.forEach((c, ci) => {
    c.text.split(' ').forEach((w) => disp.push({text: w, chunk: ci, start: 0, end: 0}));
  });
  const ww = TOKENS.alignedWords || TOKENS.words;
  let i = 0, j = 0;
  while (i < disp.length && j < ww.length) {
    const d = normWord(disp[i].text), w = normWord(ww[j].word);
    if (d === w) {
      disp[i].start = ww[j].start; disp[i].end = ww[j].end; i++; j++;
    } else if (/^\d+$/.test(ww[j].word.trim())) {
      let k = i;
      while (k < disp.length && (j + 1 >= ww.length || normWord(disp[k].text) !== normWord(ww[j + 1].word))) k++;
      const group = disp.slice(i, k);
      const totalChars = group.reduce((s, g) => s + g.text.length, 0) || 1;
      let cursor = ww[j].start;
      group.forEach((g) => {
        const dur = (ww[j].end - ww[j].start) * (g.text.length / totalChars);
        g.start = cursor; g.end = cursor + dur; cursor += dur;
      });
      i = k; j++;
    } else if (j + 1 < ww.length && d === normWord(ww[j + 1].word)) {
      j++;
    } else if (i + 1 < disp.length && normWord(disp[i + 1].text) === w) {
      disp[i].start = ww[j].start; disp[i].end = ww[j].start; i++;
    } else {
      disp[i].start = ww[j].start; disp[i].end = ww[j].end; i++; j++;
    }
  }
  const lastEnd = ww.length ? ww[ww.length - 1].end : 0;
  for (; i < disp.length; i++) { disp[i].start = lastEnd; disp[i].end = lastEnd; }
  return disp;
})();

const Captions = () => {
  const frame = useCurrentFrame();
  const tSec = frame / 30;
  const chunks = TOKENS.chunks.map((c) => ({
    a: (c.startMs / 1000) * 30, b: (c.endMs / 1000) * 30,
  }));
  const idx = chunks.findIndex(({a, b}) => frame >= a && frame < b);
  if (idx < 0) return null;
  const renderChunk = (ci, opacity) => {
    const words = DISPLAY_WORDS.filter((w) => w.chunk === ci);
    const p = spring({frame: frame - chunks[ci].a, fps: 30, config: {damping: 12, stiffness: 200, mass: 0.6}});
    return (
      <div style={{fontFamily: FONT, fontWeight: 800, fontSize: 38, color: '#ffffff', textAlign: 'center', padding: '7px 16px', backgroundColor: 'rgba(28,28,32,0.58)', borderRadius: 12, boxShadow: '0 2px 12px rgba(0,0,0,0.45)', maxWidth: 560, transform: `scale(${0.85 + 0.21 * Math.min(1, p)})`, opacity}}>
        {words.map((w, i) => {
          const isCurrent = tSec >= w.start && tSec < w.end;
          const isUpcoming = tSec < w.start;
          const hero = HERO_STYLE[normWord(w.text)];
          return (
            <span key={i}>
              {i > 0 ? ' ' : ''}
              <span style={{padding: '0 5px', borderRadius: 6, backgroundColor: isCurrent ? 'rgba(255,255,255,0.20)' : 'transparent', color: hero ? hero.color : (isUpcoming ? 'rgba(255,255,255,0.82)' : '#ffffff'), textShadow: hero ? hero.textShadow : 'none'}}>{w.text}</span>
            </span>
          );
        })}
      </div>
    );
  };
  // NS5: outgoing phrase fades over 4f while the new one enters
  const exitOp = idx > 0 && frame - chunks[idx].a < 4 ? 1 - (frame - chunks[idx].a) / 4 : 0;
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: '81.5%', display: 'flex', justifyContent: 'center', pointerEvents: 'none', zIndex: 9}}>
      {exitOp > 0 && (
        <div style={{position: 'absolute', top: 0, display: 'flex', justifyContent: 'center', width: '100%'}}>
          {renderChunk(idx - 1, exitOp)}
        </div>
      )}
      {renderChunk(idx, 1)}
    </div>
  );
};

export const Kelimutu = () => {
  const frame = useCurrentFrame();
  let beat = null;
  if (frame < BS[2]) beat = <BeatB1 frame={frame} />;
  else if (frame < BS[3]) beat = <BeatB2 frame={frame} />;
  else if (frame < BS[4]) beat = <BeatB3 frame={frame} />;
  else if (frame < BS[5]) beat = <BeatB4 frame={frame} />;
  else if (frame < BS[6]) beat = <BeatB5 frame={frame} />;
  else if (frame < BS[8]) beat = <BeatB6 frame={frame} />;
  else if (frame < BS[10]) beat = <BeatB7 frame={frame} />;
  else beat = <BeatB8 frame={frame} />;
  return (
    <AbsoluteFill style={{backgroundColor: '#000'}}>
      <style>{`@font-face { font-family: 'Montserrat'; src: url(${FONT_URL}) format('truetype'); font-weight: 800; font-style: normal; font-display: swap; }`}</style>
      <div style={{position: 'absolute', width: 720, height: 1280, transform: 'scale(1.5)', transformOrigin: 'top left'}}>
        {beat}
        <Grain frame={frame} />
        <Captions />
      </div>
      <Audio src={staticFile('voice-ep23/mix-final.wav')} volume={1} />
    </AbsoluteFill>
  );
};
