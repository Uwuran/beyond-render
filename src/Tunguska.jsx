import React, {useMemo} from 'react';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame, interpolate, spring} from 'remotion';
import TOKENS from './tokens-ep24.json';

// EP24 — TUNGUSKA (theory elimination). Grammar (DEMO-GAYA3D-PLAN.md):
// fireball-over-taiga hook plate, radial-fall blast plate, 1927
// expedition plate, icy-comet plate, gas-crack plate, airburst
// cross-section as the hero mechanism shot, standing centre-trees plate,
// scale reveal (a lone herder standing among the fallen trunks in B1/B6
// — the blast's size read against a human), grade shift cold dawn blue
// -> white-hot flash -> scorched amber dusk -> cold dawn again,
// loop-back final frame = frame 1 framing (B8 ends on plate-sky at
// B1's exact frame-0 scale/origin, reached by a one-frame snap + settle
// tail, AC5). LOOK: gaya-3D grammar standard look (teal-navy + amber) —
// Ep20's BATHYMETRIC card satisfied the card rule for this window.
// Beat boundaries derive from the shipped whisper tokens
// (TOKENS.sentenceBounds), never hand-shifted. J-CUT (§2d): every beat
// picture starts 0.5 s (15f) AFTER its first sentence starts (audio
// leads picture), EXCEPT B6 (deliberate hard sync for the RS1 punch-in)
// and B1 (starts at frame 0).
// Camera modes per beat: B1 push-in fast | B2 lateral pan, two pushes |
// B3 dive/selam | B4 orbit-arc | B5 push-in slow | B6 macro locked
// (RS1 punch-in 1.0->1.6->2.6x inside, jumps timed ON the word "burst") |
// B7 pull-back slow | B8 macro locked settle (snap + tail). 8 distinct
// modes, no two consecutive beats share mode + speed class. Camera
// follows the VO AND reacts on every landing word (§2e): one decisive
// punch/snap/focus action per keyword (punch() helper below).
// Lighting passport: cold blue dawn from the LEFT in B1-B3; icy pale
// light in B4; amber-grey in B5; white-hot from ABOVE in B6; scorched
// amber dusk in B7-B8. Vector elements take a warm amber rim from the
// left + teal-navy shadow (#0A1E2A).
// HUNT #14 (see script file "Motion — hunt #14"): AC1 entry 12f/opacity
// 6f; AC3 ONE visible spring in the film (payoff CenterChip only — all
// other chips use ramp pops); AC4 sibling stagger 1-3f irregular;
// AC5 snap + 0.3-0.6s tail on the B8 loop-back; AC6 B2 pan in two
// pushes; AC7 one blur grammar (crisp steps, no blur); AC8 every hold
// keeps one living thing (ash drift); AC9 the "15 MEGATONS" counter
// arrives at 1.4x shrinking to rest; AC10 radial-fall diagram reveals
// via SVG dashoffset; AC13 transform + opacity ONLY (particles use
// transform translate, never top/left); RS1 punch-in three levels once
// in B6 (jumps ON "burst"); RS4 hold >=1s on "15 MEGATONS"; RS5 tempo
// slowed one notch, hero mechanism beat >=3s; RS6 bullet-time
// freeze-orbit on the S13 payoff (content frozen, camera arcs); RS7
// caption 38px in the 720-stage = 57px at 1080p (>=56px floor); NS2
// keywords act their meaning ("BRIGHTER THAN THE SUN" white-hot pulse,
// caption word "unseen" amber); NS3 counter "15" in decaying steps;
// NS5 phrase exit one word per frame overlapping the next entry ~2f;
// NS6 counter ticks alternate two samples + descending ladder; 2D1
// shock rings expand along the burst cone; 2D2 one camera transform
// per Stage.
const SB = TOKENS.sentenceBounds; // [[start,end] x13] seconds
const F = (sec) => Math.round(sec * 30);
export const EP24_FRAMES = F(SB[SB.length - 1][1] + 0.9);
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
// §2e living camera: decisive punch on a landing word — quick rise
// (6f) then settle (18f). amp is the extra scale at the peak.
const punch = (frame, at, amp = 0.07, up = 6, down = 18) => {
  if (frame < at) return 1;
  const t = frame - at;
  if (t < up) return 1 + amp * (t / up);
  if (t < up + down) return 1 + amp * (1 - (t - up) / down);
  return 1;
};
// word lookups use alignedWords (script words with whisper timings):
// raw whisper words normalise numbers to digits ("two thousand" -> "2000").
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
// drifting ash + embers (transform-only, AC13) — the motion carrier
const Ash = ({frame, count = 22, speed = 0.5, frozenFrame = null}) => {
  const fr = frozenFrame !== null ? frozenFrame : frame;
  return (
    <div style={{position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', zIndex: 3}}>
      {Array.from({length: count}).map((_, i) => {
        const x = ((i * 173 + fr * 0.35 * speed) % 760) - 20;
        const y = ((i * 211 + fr * (0.25 + (i % 3) * 0.12) * speed) % 1320) - 20;
        const r = 1.6 + (i % 3) * 1.0;
        const o = 0.15 + 0.35 * Math.abs(Math.sin(fr / 14 + i * 1.7));
        const amber = i % 4 === 0;
        return <div key={i} style={{position: 'absolute', left: 0, top: 0, width: r, height: r, borderRadius: '50%', background: amber ? 'rgba(245,200,130,0.9)' : 'rgba(220,210,195,0.85)', boxShadow: amber ? '0 0 6px rgba(245,166,35,0.7)' : 'none', opacity: o, transform: `translate(${x}px, ${y}px)`}} />;
      })}
    </div>
  );
};
// shockwave rings expanding from the burst point (2D1 — rings travel
// along the burst cone; scale + fade only, transform-only AC13)
const ShockRings = ({frame, burstF}) => {
  const rings = [0, 8, 16];
  return (
    <div style={{position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', zIndex: 3}}>
      {rings.map((off, i) => {
        const t = Math.max(0, frame - burstF - off);
        if (t <= 0) return null;
        const sc = 0.2 + (t / 40) * 2.0;
        const op = Math.max(0, 0.85 * (1 - t / 45));
        if (op <= 0) return null;
        return <div key={i} style={{position: 'absolute', left: 260, top: 476, width: 200, height: 200, borderRadius: '50%', border: '3px solid rgba(255,205,130,0.9)', opacity: op, transform: `translate(-50%, -50%) scale(${sc})`}} />;
      })}
    </div>
  );
};
// radial-fall diagram: dashed circle + radiating lines revealing via
// SVG dashoffset (AC10 — correspondence: each line maps one fallen
// trunk direction in the plate)
const RadialFall = ({frame, startF}) => {
  const p = ramp(frame, startF, 36);
  const lines = Array.from({length: 12}).map((_, i) => {
    const a = (i / 12) * Math.PI * 2;
    const x2 = 360 + Math.cos(a) * 190, y2 = 640 + Math.sin(a) * 190;
    return <line key={i} x1="360" y1="640" x2={x2} y2={y2} stroke="rgba(245,200,130,0.8)" strokeWidth="3" strokeLinecap="round" pathLength={100} strokeDasharray="100" strokeDashoffset={100 * (1 - p)} />;
  });
  return (
    <svg style={{position: 'absolute', inset: 0, zIndex: 3, pointerEvents: 'none'}} width={720} height={1280} viewBox="0 0 720 1280">
      <circle cx="360" cy="640" r="190" fill="none" stroke="rgba(245,200,130,0.7)" strokeWidth="3" strokeDasharray="10 8" pathLength={100} strokeDashoffset={100 * (1 - p)} />
      {lines}
      <circle cx="360" cy="640" r="10" fill="#F5A623" opacity={p} />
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
// NS3 counter — "15 MEGATONS" arrives in decaying steps, ends exactly
// on 15; AC9: arrives at 1.4x shrinking to rest, once per film.
const Counter15 = ({frame, megF}) => {
  const t = Math.max(0, frame - megF);
  const val = t === 0 ? 0 : Math.round(15 * (1 - Math.exp(-t / 8)));
  const sc = 1 + 0.4 * (1 - ramp(frame, megF, 12));
  const op = ramp(frame, megF, 6);
  if (op <= 0) return null;
  return (
    <div style={{position: 'absolute', left: 36, top: 140, zIndex: 6, background: 'rgba(6,18,31,0.93)', color: '#F5A623', fontFamily: FONT, fontWeight: 800, fontSize: 25, padding: '9px 17px', borderRadius: 10, border: '2px solid rgba(87,199,212,0.75)', opacity: op, transform: `scale(${sc})`, whiteSpace: 'nowrap'}}>
      {val} MEGATONS
    </div>
  );
};
// Herder silhouette (vector, foreground plane): fur coat, arm shielding
// the eyes from the fireball. Breathing bob + coat sway. Bottom-right
// in B1 as a foreground viewer — never overlapping a painted figure.
const Herder = ({frame, small = false}) => {
  const bob = Math.sin(frame / 18) * 2;
  const sway = Math.sin(frame / 22) * 3;
  const s = small ? 0.45 : 1;
  return (
    <div style={{position: 'absolute', left: small ? 90 : 470, top: small ? 1080 : 880, zIndex: 5, transform: `translateY(${bob}px) scale(${s})`, transformOrigin: 'bottom center'}}>
      <svg width={110} height={200} viewBox="0 0 110 200">
        {/* fur coat */}
        <path d="M55 30 L78 60 L86 150 L70 185 L40 185 L24 150 L32 60 Z" fill="#5A3A22" stroke="#F5A623" strokeWidth="2.5" />
        {/* head + fur hat */}
        <circle cx="55" cy="18" r="14" fill="#0A1E2A" stroke="#F5A623" strokeWidth="2" />
        <path d="M40 14 Q55 -2 70 14 L70 8 Q55 -6 40 8 Z" fill="#7A5230" />
        {/* shielding arm (right, raised to brow) */}
        <g transform={`rotate(${-52 + sway} 72 70)`}>
          <rect x="70" y="62" width="42" height="9" rx="4" fill="#5A3A22" stroke="#F5A623" strokeWidth="1.5" />
        </g>
        {/* left arm + staff */}
        <rect x="28" y="62" width="9" height="42" rx="4" fill="#5A3A22" stroke="#F5A623" strokeWidth="1.5" />
        <rect x="24" y="100" width="4" height="88" fill="#3A2A18" />
        {/* legs */}
        <rect x="42" y="185" width="10" height="14" fill="#0A1E2A" />
        <rect x="58" y="185" width="10" height="14" fill="#0A1E2A" />
      </svg>
    </div>
  );
};

// ---------- beat boundaries from sentence starts (J-cut §2d: picture
// starts 15f AFTER the sentence, except B1 frame 0 and B6 hard sync) ----------
const BS = SB.map((s) => F(s[0])); // start frame of each sentence
const JC = 15; // 0.5 s J-cut
const TOTAL = EP24_FRAMES;
const WCRATER1 = wordAtS(1, 'crater');
const WSIBERIA = wordAtS(2, 'Siberia');
const WEXPLODED = wordAtS(3, 'exploded');
const WFLAT = wordAtS(4, 'flat');
const WWINDOWS = wordAtS(5, 'Windows');
const WCRATER6 = wordAtS(6, 'crater');
const WICE = wordAtS(7, 'ice');
const WWATER = wordAtS(8, 'water');
const WVOLCANO9 = wordAtS(9, 'volcano');
const WCIRCLE = wordAtS(10, 'circle');
const WROCK = wordAtS(11, 'rock');
const WBURST = wordAtS(12, 'burst');
const WMEG = wordAtS(12, 'fifteen');
const WDOWN = wordAtS(13, 'down');
const WWHAT = wordAtS(13, 'What');
const WUNSEEN = wordAtS(13, 'unseen');
const fOf = (w, fb) => (w != null ? F(w) : fb);

// ---------- B1 HOOK (S1-S2): plate-sky. Frame 1 = fireball streaking
// over the taiga above fallen trunks; the herder shields his eyes.
// Camera: PUSH-IN FAST. Living-camera action: punch on "crater".
const BeatB1 = ({frame}) => {
  const dur = BS[2] + JC;
  const craterF = fOf(WCRATER1, 30);
  const sibF = fOf(WSIBERIA, dur - 60);
  return (
    <Stage frame={frame} dur={dur} from={1.30} to={1.55} origin="50% 45%"
      scaleFn={(fr) => punch(fr, craterF, 0.08)}
      scene={<Bg src="bgimg-ep24/plate-sky.jpg" />}>
      <Ash frame={frame} count={22} speed={0.5} />
      {/* NO vector Herder here: plate-sky already paints a herder
          bottom-right (shielding his eyes) — a vector figure on top of
          him would read pasted-on and double the cast. The painted
          herder is the beat's figure; ash + fireball carry the motion. */}
      {/* hook chip f=-6: already partway visible in the FIRST frame */}
      <Chip frame={frame} f={-6} left={36} top={140}>FLATTENED — NO CRATER</Chip>
      <Chip frame={frame} f={sibF} left={36} top={200} color="#9FE8C9">30 JUNE 1908</Chip>
      <Chip frame={frame} f={sibF + 2} left={36} top={260} color="#9FE8C9">SIBERIA</Chip>
      <Grade color="rgba(120,160,220,0.10)" opacity={1 - ramp(frame, dur * 0.6, dur * 0.4)} />
    </Stage>
  );
};

// ---------- B2 THE BLAST (S3-S5): plate-blast. The white-hot flash;
// trunks falling radially; ash + dust rolling. Camera: LATERAL PAN in
// TWO pushes (AC6). Living-camera action: whip-pan snap on "exploded".
const BeatB2 = ({frame}) => {
  const start = BS[2] + JC;
  const f = frame - start;
  const dur = BS[5] + JC - start;
  const expF = fOf(WEXPLODED, 10) - start;
  const flatF = fOf(WFLAT, 10) - start;
  const winF = fOf(WWINDOWS, 10) - start;
  const panX = f < dur * 0.55
    ? interpolate(f, [0, dur * 0.55], [0, -35], clamp)
    : interpolate(f, [dur * 0.55, dur], [-35, -60], clamp);
  // NS2: "BRIGHTER THAN THE SUN" pulses white-hot
  const pulse = 0.5 + 0.5 * Math.sin(f / 9);
  return (
    <Stage frame={f} dur={dur} from={1.25} to={1.25} origin="50% 50%" panX={0}
      panFn={() => panX}
      scaleFn={(fr) => punch(fr, expF, 0.09)}
      scene={<Bg src="bgimg-ep24/plate-blast.jpg" />}>
      <Ash frame={f} count={26} speed={0.7} />
      <Chip frame={f} f={expF} left={36} top={140} color="#FFE9A8" glow={`0 0 ${12 + 16 * pulse}px rgba(255,220,140,0.65)`}>BRIGHTER THAN THE SUN</Chip>
      <Chip frame={f} f={flatF} left={36} top={200}>2,000 KM² FLATTENED</Chip>
      <Chip frame={f} f={winF} left={36} top={260} color="#9FE8C9">WINDOWS SHATTERED 200 KM AWAY</Chip>
      <Grade color="rgba(255,220,150,0.12)" opacity={1 - ramp(f, dur * 0.5, dur * 0.5)} />
    </Stage>
  );
};

// ---------- B3 THE SEARCH (S6): plate-expedition. 1927: Kulik and
// herders among the fallen trunks; stripped centre trees standing.
// Camera: DIVE into the standing centre trees. Living-camera action:
// focus-pull settle (slow punch) on "crater".
const BeatB3 = ({frame}) => {
  const start = BS[5] + JC;
  const f = frame - start;
  const dur = BS[6] + JC - start;
  const crF = fOf(WCRATER6, 10) - start;
  return (
    <Stage frame={f} dur={dur} from={1.15} to={1.42} origin="50% 55%" panYFrom={40} panY={-40}
      scaleFn={(fr) => punch(fr, crF, 0.05, 12, 30)}
      scene={<Bg src="bgimg-ep24/plate-expedition.jpg" />}>
      <Ash frame={f} count={20} speed={0.45} />
      <Chip frame={f} f={crF} left={36} top={140}>1927 — 19 YEARS LATER</Chip>
      <Chip frame={f} f={crF + 2} left={36} top={200} color="#9FE8C9">NO CRATER</Chip>
      <Grade color="rgba(160,200,230,0.10)" opacity={1} />
    </Stage>
  );
};

// ---------- B4 THEORY 1 — COMET (S7-S8): plate-comet. Icy comet with
// a pale tail; ice crystals drifting. Camera: ORBIT-ARC around the
// comet. Living-camera action: punch-in on "water" (S8).
const BeatB4 = ({frame}) => {
  const start = BS[6] + JC;
  const f = frame - start;
  const dur = BS[8] + JC - start;
  const iceF = fOf(WICE, 10) - start;
  const watF = fOf(WWATER, 10) - start;
  return (
    <Stage frame={f} dur={dur} from={1.25} to={1.25} origin="50% 50%" panX={-60} panY={25}
      scaleFn={(fr) => punch(fr, watF, 0.08)}
      scene={<Bg src="bgimg-ep24/plate-comet.jpg" />}>
      <Ash frame={f} count={18} speed={0.4} />
      <Chip frame={f} f={iceF} left={36} top={140}>COMET?</Chip>
      <Chip frame={f} f={iceF + 2} left={36} top={200} color="#9FE8C9">ICE FROM DEEP SPACE</Chip>
      <Chip frame={f} f={watF} left={36} top={260} color="#FF6B5E">ALMOST NO WATER ✗</Chip>
      <Grade color="rgba(140,190,255,0.10)" opacity={1} />
    </Stage>
  );
};

// ---------- B5 THEORY 2 — VOLCANO (S9-S10): plate-volcano. Gas vent
// cracking open; the radial-fall circle draws itself (AC10).
// Camera: PUSH-IN SLOW. Living-camera action: snap on "circle".
const BeatB5 = ({frame}) => {
  const start = BS[8] + JC;
  const f = frame - start;
  const dur = BS[10] - start;
  const volF = fOf(WVOLCANO9, 10) - start;
  const cirF = fOf(WCIRCLE, 10) - start;
  return (
    <Stage frame={f} dur={dur} from={1.10} to={1.32} origin="50% 60%"
      scaleFn={(fr) => punch(fr, cirF, 0.08)}
      scene={<Bg src="bgimg-ep24/plate-volcano.jpg" />}>
      <Ash frame={f} count={20} speed={0.5} />
      <RadialFall frame={f} startF={cirF} />
      <Chip frame={f} f={volF} left={36} top={140}>VOLCANO?</Chip>
      <Chip frame={f} f={volF + 2} left={36} top={200} color="#9FE8C9">GAS FROM BELOW?</Chip>
      <Chip frame={f} f={cirF} left={36} top={260} color="#FF6B5E">NO VOLCANO ✗</Chip>
      <Grade color="rgba(200,170,120,0.08)" opacity={1} />
    </Stage>
  );
};

// ---------- B6 MECHANISM (S11-S12): plate-cross (hero cross-section).
// The rock dives in; the burst at 8 km; shockwave cone strikes the
// forest; the small herder stands against the blast scale (HERO MAKRO
// + scale reveal). Camera: MACRO LOCKED + RS1 jump-cut punch-in
// 1.0->1.6->2.6x with jumps ON the word "burst" (burstF, burstF+45f),
// ticks in the mix at the same times. Hard sync (no J-cut here).
const BeatB6 = ({frame}) => {
  const start = BS[10];
  const f = frame - start;
  const dur = BS[12] + JC - start;
  const rockF = fOf(WROCK, 10) - start;
  const burstF = fOf(WBURST, 10) - start;
  const megF = fOf(WMEG, 10) - start;
  const punchLvl = f < burstF ? 1.0 : f < burstF + 45 ? 1.6 : 2.6;
  return (
    <Stage frame={f} dur={dur} from={1.18} to={1.18} origin="50% 60%"
      scaleFn={() => punchLvl}
      scene={<Bg src="bgimg-ep24/plate-cross.jpg" />}>
      <ShockRings frame={f} burstF={burstF} />
      <Ash frame={f} count={24} speed={0.6} />
      <Herder frame={f} small />
      <Chip frame={f} f={rockF} left={36} top={200}>50 M ROCK</Chip>
      <Chip frame={f} f={rockF + 2} left={36} top={260} color="#9FE8C9">27 KM/S</Chip>
      <Chip frame={f} f={burstF} left={36} top={320} color="#9FE8C9">8 KM UP</Chip>
      <Counter15 frame={f} megF={megF} />
      <Grade color="rgba(255,200,120,0.08)" opacity={1} />
    </Stage>
  );
};

// ---------- B7 CENTRE TREES (S13 clause 1): plate-centre. Stripped
// centre trees standing while shockwave dust passes over them; ash
// drifting. Camera: PULL-BACK SLOW. Living-camera action: pull-back
// snap on "down".
const BeatB7 = ({frame}) => {
  const start = BS[12] + JC;
  const f = frame - start;
  const dur = fOf(WWHAT, BS[12] + 2) + JC - start;
  const downF = fOf(WDOWN, 8) - start;
  return (
    <Stage frame={f} dur={dur} from={1.35} to={1.10} origin="50% 50%"
      scaleFn={(fr) => punch(fr, downF, 0.06)}
      scene={<Bg src="bgimg-ep24/plate-centre.jpg" />}>
      <Ash frame={f} count={24} speed={0.55} />
      <Chip frame={f} f={downF} left={36} top={140}>CENTRE TREES STILL STANDING</Chip>
      <Chip frame={f} f={downF + 2} left={36} top={200} color="#9FE8C9">BLAST CAME STRAIGHT DOWN</Chip>
      <Grade color="rgba(245,166,35,0.10)" opacity={1} />
    </Stage>
  );
};

// ---------- B8 PAYOFF + LOOP-BACK (S13 clause 2): plate-sky again,
// settling to frame-1's EXACT framing (scale 1.30, origin 50% 45% —
// B1 frame-0 scale/origin). AC5: one-frame snap (1.10 -> 1.34) +
// 0.4s settle tail to 1.30. RS6: during the question the ash freezes
// while the camera arcs (bullet-time freeze-orbit).
const BeatB8 = ({frame}) => {
  const start = fOf(WWHAT, BS[12] + 2) + JC;
  const f = frame - start;
  const dur = TOTAL - start;
  const s13F = 0; // the question starts the beat (J-cut already applied)
  const unF = fOf(WUNSEEN, 8) - start;
  const scaleFn = (fr) => {
    if (fr < 1) return 1.10;
    return 1.34 - 0.04 * ramp(fr, 1, 12);
  };
  const frozen = f >= s13F;
  const panFn = (fr) => (fr < s13F ? 0 : mapRange(fr, s13F, dur, -40, 40));
  return (
    <Stage frame={f} dur={dur} from={1.0} to={1.0} origin="50% 45%"
      scaleFn={scaleFn} panFn={panFn}
      scene={<Bg src="bgimg-ep24/plate-sky.jpg" />}>
      <Ash frame={f} count={22} speed={0.5} frozenFrame={frozen ? s13F : null} />
      <CenterChip frame={f} f={unF} top={150}>WHAT ELSE FALLS ABOVE US, UNSEEN?</CenterChip>
      <Grade color="rgba(120,160,220,0.10)" opacity={1} />
    </Stage>
  );
};

// ---------- captions: ONE system (Ricky 2026-12-05 final spec) —
// Montserrat ExtraBold, dark smoked pill rgba(28,28,32,0.58), luminance
// frost on the spoken word, upcoming words 82% white, pop spring, no
// outline. RS7: fontSize 38 in the 720-stage = 57px at 1080p (>=56px).
// NS2: hero words act their meaning — "Sun" glows white-hot, "unseen"
// turns amber. NS5: the outgoing phrase fades over 4f overlapping the
// next entry.
const normWord = (s) => s.toLowerCase().replace(/[^a-z0-9']/g, '');
const HERO_STYLE = {
  sun: {color: '#FFE9A8', textShadow: '0 0 12px rgba(255,220,140,0.9)'},
  unseen: {color: '#F5A623'},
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

export const Tunguska = () => {
  const frame = useCurrentFrame();
  let beat = null;
  if (frame < BS[2] + JC) beat = <BeatB1 frame={frame} />;
  else if (frame < BS[5] + JC) beat = <BeatB2 frame={frame} />;
  else if (frame < BS[6] + JC) beat = <BeatB3 frame={frame} />;
  else if (frame < BS[8] + JC) beat = <BeatB4 frame={frame} />;
  else if (frame < BS[10]) beat = <BeatB5 frame={frame} />;
  else if (frame < BS[12] + JC) beat = <BeatB6 frame={frame} />;
  else if (frame < fOf(WWHAT, BS[12] + 2) + JC) beat = <BeatB7 frame={frame} />;
  else beat = <BeatB8 frame={frame} />;
  return (
    <AbsoluteFill style={{backgroundColor: '#000'}}>
      <style>{`@font-face { font-family: 'Montserrat'; src: url(${FONT_URL}) format('truetype'); font-weight: 800; font-style: normal; font-display: swap; }`}</style>
      <div style={{position: 'absolute', width: 720, height: 1280, transform: 'scale(1.5)', transformOrigin: 'top left'}}>
        {beat}
        <Grain frame={frame} />
        <Captions />
      </div>
      <Audio src={staticFile('voice-ep24/mix-final.wav')} volume={1} />
    </AbsoluteFill>
  );
};
