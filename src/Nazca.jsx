import React from 'react';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame, interpolate, spring, Easing} from 'remotion';
import TOKENS from './tokens-ep17.json';

// EP17 — THE NAZCA LINES (Tebak Dulu interactive episode).
// Grammar (DEMO-GAYA3D-PLAN.md): desert cross-section plate, constant-
// velocity travelling AERIAL camera over the pampa, macro hero (pebble-
// lift cutaway), scale reveal vs a human speck, grade shift warm sand
// -> pale cutaway -> dusk rain gold -> warm, loop-back final frame =
// frame 1 framing (camera ends at B1's opening transform: scale 1.08,
// origin 50% 42%). Captions: Ricky's final v2 spec (copied from
// Antikythera.jsx). Beat boundaries derive from the shipped whisper
// tokens (TOKENS.sentenceBounds), never hand-shifted. Three 2 s TEBAK
// DULU pauses live in the gaps after S3, S5, S7.
// Camera modes per beat (playbook 2026-12-05: no two consecutive beats
// share mode + speed class; >=4 modes): B1 push-in slow | B2 lateral
// pan (const scale) -> hard cut -> push-in | B3 pull-back | B4 vertical
// travel (const scale) | B5 push-in fast | B6 pull-back fast |
// B7 push-in slow | B8 pull-back. Modes used: push-in, pull-back,
// lateral pan, vertical travel, hard cut = 5.
// Camera follows the VO (playbook 2026-12-05): on every keyword the
// camera is already on the spoken subject (see->monkey, 500->altitude,
// thirteen->lines, seventy->the line, ten->trench, speck->human,
// prayer->dusk sky, aliens->sky, water->geoglyphs).
// NO acting characters — objects and landscape only (same as Ep16).
// Lighting passport (sampled from the plates with PIL before drawing):
// low warm sun from the LEFT on every plate (bright warm top-left,
// dark teal-navy bottom-right); vector elements take a warm amber rim
// from the left + teal shadow.
const SB = TOKENS.sentenceBounds; // [[start,end] x13] seconds
const F = (sec) => Math.round(sec * 30);
export const EP17_FRAMES = F(SB[SB.length - 1][1] + 0.9);
const FONT = "'Montserrat', Arial, Helvetica, sans-serif";
const FONT_URL = staticFile('fonts/Montserrat-ExtraBold.ttf');
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'};
const pop = (frame, start, damping = 11) => spring({frame: frame - start, fps: 30, config: {damping, stiffness: 170, mass: 0.7}});
const ramp = (frame, at, len = 12) => {
  const t = Math.min(1, Math.max(0, (frame - at) / len));
  return t * t * (3 - 2 * t);
};
const normW = (s) => s.toLowerCase().replace(/[^a-z0-9'-]/g, '');
// word lookups use alignedWords (script words with whisper timings):
// raw whisper words normalise numbers to digits ("seventy" -> "370").
const WORDS = TOKENS.alignedWords || TOKENS.words;
const wordAt = (w) => {
  const hit = WORDS.find((x) => normW(x.word) === normW(w));
  return hit ? hit.start : null;
};
// sentence-scoped lookup (words like 'ten'/'pale' repeat across sentences)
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
const Stage = ({frame, dur, from, to, origin, panX = 0, panY = 0, panYFrom = 0, scene, children, fg}) => (
  <AbsoluteFill style={{overflow: 'hidden', backgroundColor: '#1a1208'}}>
    <div style={{position: 'absolute', inset: 0, transform: camT(frame, dur, from, to, panX, panY, panYFrom), transformOrigin: origin}}>{scene}</div>
    <div style={{position: 'absolute', inset: 0}}>{children}</div>
    {fg}
  </AbsoluteFill>
);
// wind-blown sand: warm grains drifting sideways (the desert's motion
// carrier — keeps every beat, including the 2 s pauses, alive)
const Sand = ({frame, count = 22, area = [20, 700, 180, 1220], speed = 1}) => (
  <div style={{position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', zIndex: 3}}>
    {Array.from({length: count}).map((_, i) => {
      const span = area[1] - area[0];
      const x = area[0] + ((i * 173 + frame * (1.1 + (i % 3) * 0.5) * speed) % (span + 120)) - 60;
      const y = area[2] + ((i * 211) % (area[3] - area[2])) + Math.sin(frame / 17 + i * 2.1) * 7;
      const r = 1.6 + (i % 3) * 0.9;
      const o = 0.25 + 0.45 * Math.abs(Math.sin(frame / 12 + i * 1.7));
      return <div key={i} style={{position: 'absolute', left: x, top: y, width: r, height: r, borderRadius: '50%', background: 'rgba(255,224,170,0.85)', boxShadow: '0 0 4px rgba(255,200,120,0.6)', opacity: o}} />;
    })}
  </div>
);
const Grain = ({frame}) => (
  <div style={{position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', zIndex: 8, opacity: 0.55}}>
    {Array.from({length: 420}).map((_, i) => {
      const x = ((i * 373 + frame * 197) % 733) - 6;
      const y = ((i * 619 + frame * 311) % 1293) - 6;
      const dark = (i + frame) % 2 === 0;
      return <div key={i} style={{position: 'absolute', left: x, top: y, width: 2.4, height: 2.4, background: dark ? 'rgba(0,0,0,0.16)' : 'rgba(255,255,255,0.13)'}} />;
    })}
  </div>
);
const Haze = ({frame, warm = true}) => (
  <div style={{position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', zIndex: 2}}>
    <div style={{position: 'absolute', left: -220 + Math.sin(frame / 51) * 48, top: -280 + Math.cos(frame / 63) * 30, width: 920, height: 720, borderRadius: '50%', background: `radial-gradient(circle, ${warm ? 'rgba(255,170,90,0.20)' : 'rgba(110,170,210,0.18)'} 0%, rgba(0,0,0,0) 70%)`}} />
    <div style={{position: 'absolute', right: -260 + Math.cos(frame / 57) * 54, bottom: -320 + Math.sin(frame / 43) * 36, width: 980, height: 780, borderRadius: '50%', background: 'radial-gradient(circle, rgba(30,80,120,0.16) 0%, rgba(0,0,0,0) 70%)'}} />
  </div>
);
// heat shimmer: slow horizontal breathing bands over the ground
const Shimmer = ({frame, top = 500}) => (
  <div style={{position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', zIndex: 2}}>
    {[0, 1].map((i) => (
      <div key={i} style={{position: 'absolute', left: -80 + Math.sin(frame / 19 + i * 2.4) * 60, top: top + i * 260, width: 880, height: 150, background: 'linear-gradient(180deg, rgba(255,230,180,0) 0%, rgba(255,230,180,0.13) 50%, rgba(255,230,180,0) 100%)', transform: `skewX(${Math.sin(frame / 23 + i) * 4}deg)`}} />
    ))}
  </div>
);
// large-area warm light play — the proven motion carrier for smooth plates
const LightPlay = ({frame, tint = '255,190,110', top = 300}) => (
  <div style={{position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', zIndex: 2}}>
    {[0, 1, 2].map((i) => {
      const cx = 130 + i * 220 + Math.sin(frame / 23 + i * 2.2) * 52;
      const cy = top + 120 + i * 190 + Math.cos(frame / 29 + i * 1.6) * 36;
      const o = 0.16 + 0.13 * (0.5 + 0.5 * Math.sin(frame / 12 + i * 2.7));
      return <div key={i} style={{position: 'absolute', left: cx - 280, top: cy - 210, width: 560, height: 420, borderRadius: '50%', background: `radial-gradient(circle, rgba(${tint},0.34) 0%, rgba(${tint},0) 68%)`, opacity: o / 0.29}} />;
    })}
    <div style={{position: 'absolute', left: -160, top: 200, width: 1040, height: 900, background: `linear-gradient(100deg, rgba(${tint},0) 30%, rgba(${tint},0.16) 50%, rgba(${tint},0) 70%)`, transform: `rotate(${Math.sin(frame / 23) * 6}deg)`, transformOrigin: '50% 0%'}} />
  </div>
);
const Chip = ({frame, f, children, left, top, color = '#ffd76a'}) => {
  const p = pop(frame, f, 12);
  if (p <= 0) return null;
  return (
    <div style={{position: 'absolute', left, top, zIndex: 6, background: 'rgba(10,22,16,0.93)', color, fontFamily: FONT, fontWeight: 800, fontSize: 25, padding: '9px 17px', borderRadius: 10, border: '2px solid rgba(220,190,120,0.75)', opacity: Math.min(1, p), transform: `scale(${0.6 + 0.4 * p})`, whiteSpace: 'nowrap'}}>{children}</div>
  );
};
const CenterChip = ({frame, f, children, top = 150}) => {
  const p = pop(frame, f, 12);
  if (p <= 0) return null;
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top, display: 'flex', justifyContent: 'center', zIndex: 6, pointerEvents: 'none'}}>
      <div style={{background: 'rgba(10,22,16,0.93)', color: '#ffd76a', fontFamily: FONT, fontWeight: 800, fontSize: 23, padding: '10px 18px', borderRadius: 10, border: '2px solid rgba(220,190,120,0.75)', opacity: Math.min(1, p), transform: `scale(${0.6 + 0.4 * p})`, textAlign: 'center', maxWidth: 620, lineHeight: 1.35}}>{children}</div>
    </div>
  );
};
// TEBAK DULU countdown: shown during the 2 s silence gaps after S3/S5/S7.
// The figure stays frozen; the countdown + wind-blown sand keep moving.
const PauseCountdown = ({frame, startF, endF}) => {
  if (frame < startF || frame >= endF) return null;
  const el = frame - startF;
  const total = Math.max(1, endF - startF);
  const num = Math.max(1, 3 - Math.floor(el / (total / 3)));
  const barW = 100 * (1 - el / total);
  const p = pop(frame, startF, 12);
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: '26%', display: 'flex', flexDirection: 'column', alignItems: 'center', zIndex: 7, pointerEvents: 'none', opacity: Math.min(1, p)}}>
      <div style={{fontFamily: FONT, fontWeight: 800, fontSize: 40, color: '#ffd76a', background: 'rgba(10,22,16,0.93)', padding: '10px 22px', borderRadius: 12, border: '2px solid rgba(220,190,120,0.75)', boxShadow: '0 2px 14px rgba(0,0,0,0.5)'}}>TEBAK DULU — GUESS!</div>
      <div style={{fontFamily: FONT, fontWeight: 800, fontSize: 96, color: '#ffffff', marginTop: 18, textShadow: '0 3px 18px rgba(0,0,0,0.65)'}}>{num}</div>
      <div style={{width: 300, height: 10, borderRadius: 5, background: 'rgba(255,255,255,0.25)', marginTop: 10, overflow: 'hidden'}}>
        <div style={{width: `${barW}%`, height: '100%', background: '#ffd76a', borderRadius: 5}} />
      </div>
    </div>
  );
};

// ---------- beat boundaries from sentence starts ----------
const BS = SB.map((s) => F(s[0])); // start frame of each sentence
const TOTAL = EP17_FRAMES;
const WSEE = wordAtS(1, 'see');            // S1 hook landing
const WPALE = wordAtS(4, 'pale');          // S4 reveal
const WTHIRTEEN = wordAtS(6, 'thirteen');  // S6 reveal
const WSEVENTY = wordAtS(7, 'seventy');    // S7: 370 m bracket
const WUNBROKEN = wordAtS(7, 'unbroken');  // S7 chime
const WTEN = wordAtS(9, 'ten');            // S9 mechanism
const WSPECK = wordAtS(10, 'speck');       // S10 scale
const WPRAYER = wordAtS(11, 'prayer');     // S11 reframe
const W110TEN = wordAtS(2, 'ten');       // S2: 110 m (annotated when spoken)
const W2000 = wordAtS(5, 'thousand');    // S5: 2,000 years (annotated when spoken)
const WALIENS = wordAtS(12, 'aliens');     // S12 myth
const WEVIDENCE = wordAtS(12, 'evidence'); // S12 stamp
const WWATER = wordAtS(13, 'water');     // S13: water rituals (annotated when spoken)
const WRITUALS = wordAtS(13, 'rituals');   // S13 payoff glow
const WMESSAGE = wordAtS(13, 'message');   // S13 binary chip
// pause windows (2 s silence after S3, S5, S7)
const P1 = [F(SB[2][1]), F(SB[3][0])];
const P2 = [F(SB[4][1]), F(SB[5][0])];
const P3 = [F(SB[6][1]), F(SB[7][0])];

// ---------- B1 HOOK (S1-S2): aerial descent, the monkey resolving.
// Camera: push-in, scale 1.08 -> 1.30, origin 50% 42% (B8 must END here).
// ANNOTATION (L2 density, playbook 2026-12-05): every number/name in the
// script gets a graphic annotation WHEN SPOKEN — 110 M here (S2), 2,000
// years in B3, 500 M altitude in B2, 1,300 KM in B3, 370 M in B4,
// 10-15 CM in B5, Nazca Desert/Peru here, Clue 1/2/3 per beat,
// aliens in B7, water rituals in B8.
const BeatB1 = ({frame}) => {
  const dur = BS[2];
  const seeF = WSEE != null ? F(WSEE) : 60;
  const ten2F = W110TEN != null ? F(W110TEN) : 9999;
  const glow = ramp(frame, seeF - 4, 12) - ramp(frame, seeF + 40, 26) * 0.85;
  const resolve = 1 - ramp(frame, 0, Math.max(12, dur - 10)); // sand haze lifts
  return (
    <Stage frame={frame} dur={dur} from={1.08} to={1.30} origin="50% 42%"
      scene={(
        <>
          <Bg src="bgimg-ep17/plate-aerial.jpg" />
          {/* the monkey resolving out of the sand */}
          <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(circle at 50% 42%, rgba(214,178,128,0.55) 0%, rgba(214,178,128,0.28) 55%, rgba(214,178,128,0) 80%)', opacity: resolve * 0.85, zIndex: 2, pointerEvents: 'none'}} />
          {/* warm boom glow on the monkey's head on 'see it' (plate ~(430,300)) */}
          <div style={{position: 'absolute', left: 430 - 130, top: 300 - 130, width: 260, height: 260, borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,190,90,0.9) 0%, rgba(255,150,50,0.28) 48%, rgba(255,150,50,0) 74%)', opacity: Math.max(0, glow), zIndex: 2, pointerEvents: 'none'}} />
        </>
      )}>
      <Chip frame={frame} f={6} left={36} top={140}>NAZCA DESERT, PERU</Chip>
      <Chip frame={frame} f={ten2F} left={470} top={140}>110 M LONG</Chip>
      <Sand frame={frame} count={24} speed={1.0} />
      <LightPlay frame={frame} top={300} />
      <Shimmer frame={frame} top={520} />
      <Haze frame={frame} warm />
    </Stage>
  );
};

// ---------- B2 CLUE 1 (S3-S4): altitude countdown on the aerial plate,
// then a hard drop to ground level where the lines are just pale paths.
// Camera: LATERAL PAN at constant scale 1.30 on the aerial (NOT a
// push-in — B1 already pushed in; no two consecutive beats share a
// mode), then a hard cut to a ground push-in 1.12 -> 1.28.
// Pause P1: countdown over the frozen monkey.
const BeatB2 = ({frame}) => {
  const start = BS[2];
  const f = frame - start;
  const dur = BS[4] - start;
  const groundAt = BS[3] - start; // S4 starts: cut to ground plate
  const paleF = WPALE != null ? F(WPALE) - start : Math.round(dur * 0.8);
  if (f < groundAt) {
    const prog = Math.min(1, f / Math.max(1, groundAt));
    const alt = Math.round(500 - 420 * prog);
    return (
      <Stage frame={f} dur={dur} from={1.30} to={1.30} origin="50% 42%" panX={80}
        scene={<Bg src="bgimg-ep17/plate-aerial.jpg" />}>
        <Chip frame={f} f={4} left={36} top={140}>CLUE 1</Chip>
        <Chip frame={f} f={4} left={470} top={140}>{alt} M UP</Chip>
        <PauseCountdown frame={frame} startF={P1[0]} endF={P1[1]} />
        <Sand frame={f} count={24} speed={1.0} />
        <LightPlay frame={f} top={300} />
        <Shimmer frame={f} top={520} />
        <Haze frame={f} warm />
      </Stage>
    );
  }
  const g = f - groundAt;
  const gDur = dur - groundAt;
  const pathGlow = ramp(g, paleF - groundAt - 4, 12) - ramp(g, paleF - groundAt + 34, 24) * 0.8;
  return (
    <Stage frame={g} dur={gDur} from={1.12} to={1.28} origin="50% 62%"
      scene={(
        <>
          <Bg src="bgimg-ep17/plate-ground.jpg" />
          {/* pale-path light sweep on 'pale paths' */}
          <div style={{position: 'absolute', left: -60, top: 640, width: 840, height: 120, background: 'linear-gradient(180deg, rgba(255,235,190,0) 0%, rgba(255,235,190,0.5) 50%, rgba(255,235,190,0) 100%)', transform: 'rotate(-24deg)', opacity: Math.max(0, pathGlow), pointerEvents: 'none'}} />
        </>
      )}>
      <Sand frame={g} count={26} speed={1.2} />
      <LightPlay frame={g} top={420} />
      <Shimmer frame={g} top={560} />
      <Haze frame={g} warm />
    </Stage>
  );
};

// ---------- B3 CLUE 2 (S5-S6): ground plate. A stake-and-rope line
// draws itself across the frame while hands clear pebbles (S5); the
// line pulls back along its length to the horizon (S6). Pause P2.
const BeatB3 = ({frame}) => {
  const start = BS[4];
  const f = frame - start;
  const dur = BS[6] - start;
  const drawF = WTHIRTEEN != null ? F(WTHIRTEEN) - start : Math.round(dur * 0.6);
  const y2000F = W2000 != null ? F(W2000) - start : 9999;
  const kmF = WTHIRTEEN != null ? F(WTHIRTEEN) - start : 9999;
  const prog = ramp(f, 10, Math.max(20, drawF));
  const stakes = [150, 300, 450, 600];
  return (
    <Stage frame={f} dur={dur} from={1.22} to={1.06} origin="50% 58%"
      scene={(
        <>
          <Bg src="bgimg-ep17/plate-ground.jpg" />
          <svg width="720" height="1280" viewBox="0 0 720 1280" style={{position: 'absolute', left: 0, top: 0}}>
            {/* the rope line, drawn progressively (scene plane) */}
            <line x1="80" y1="700" x2={80 + 560 * prog} y2="700" stroke="rgba(255,240,205,0.95)" strokeWidth="5" strokeLinecap="round" />
            {stakes.map((x, i) => {
              const on = ramp(f, 10 + i * Math.max(8, drawF / 4), 8);
              return (
                <g key={i} opacity={on}>
                  <line x1={x} y1="700" x2={x} y2="668" stroke="#e8c88a" strokeWidth="6" strokeLinecap="round" />
                  <circle cx={x} cy="664" r="7" fill="#caa050" stroke="#3a2a10" strokeWidth="2" />
                </g>
              );
            })}
            {/* cleared pebbles: dark dots turning pale along the line */}
            {Array.from({length: 14}).map((_, i) => {
              const x = 100 + i * 38;
              const on = ramp(f, 12 + i * Math.max(6, drawF / 14), 7);
              return <circle key={i} cx={x} cy={712 + (i % 3) * 7} r={6} fill={on > 0.5 ? 'rgba(240,225,190,0.95)' : 'rgba(40,26,14,0.9)'} opacity={0.4 + 0.6 * on} />;
            })}
          </svg>
        </>
      )}>
      <Chip frame={f} f={4} left={36} top={140}>CLUE 2</Chip>
      <Chip frame={f} f={y2000F} left={470} top={140}>2,000 YEARS</Chip>
      <Chip frame={f} f={kmF} left={470} top={205}>1,300 KM</Chip>
      <PauseCountdown frame={frame} startF={P2[0]} endF={P2[1]} />
      <Sand frame={f} count={26} speed={1.2} />
      <LightPlay frame={f} top={420} />
      <Shimmer frame={f} top={560} />
      <Haze frame={f} warm />
    </Stage>
  );
};

// ---------- B4 CLUE 3 (S7-S8): plate-lines. ONE continuous travelling
// move following the single unbroken central line — no cut. A glow dot
// travels down the line; the 370 M bracket draws on 'seventy'.
// Pause P3: countdown over the frozen line.
const BeatB4 = ({frame}) => {
  const start = BS[6];
  const f = frame - start;
  const dur = BS[8] - start;
  const sevF = WSEVENTY != null ? F(WSEVENTY) - start : Math.round(dur * 0.4);
  const dotProg = Math.min(1, f / (dur * 0.95));
  const dotY = 180 + dotProg * 920;
  const bracket = ramp(f, sevF - 10, 20);
  return (
    <Stage frame={f} dur={dur} from={1.18} to={1.18} origin="50% 50%" panY={150} panYFrom={-150}
      scene={(
        <>
          <Bg src="bgimg-ep17/plate-lines.jpg" />
          {/* travelling glow dot on the central line (plate x ~360) */}
          <div style={{position: 'absolute', left: 360 - 26, top: dotY - 26, width: 52, height: 52, borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,240,200,0.95) 0%, rgba(255,210,120,0.4) 55%, rgba(255,210,120,0) 75%)', pointerEvents: 'none'}} />
          <svg width="720" height="1280" viewBox="0 0 720 1280" style={{position: 'absolute', left: 0, top: 0}}>
            <line x1="398" y1={200} x2="398" y2={200 + 880 * bracket} stroke="#ffd76a" strokeWidth="4" strokeDasharray="12 9" opacity={bracket} />
            <line x1="382" y1="200" x2="414" y2="200" stroke="#ffd76a" strokeWidth="4" opacity={bracket} />
            <line x1="382" y1="1080" x2="414" y2="1080" stroke="#ffd76a" strokeWidth="4" opacity={bracket * (dotProg > 0.9 ? 1 : 0)} />
          </svg>
        </>
      )}>
      <Chip frame={f} f={4} left={36} top={140}>CLUE 3</Chip>
      <Chip frame={f} f={sevF} left={430} top={150}>370 M</Chip>
      <PauseCountdown frame={frame} startF={P3[0]} endF={P3[1]} />
      <Sand frame={f} count={22} speed={1.1} />
      <LightPlay frame={f} top={300} />
      <Shimmer frame={f} top={500} />
      <Haze frame={f} warm />
    </Stage>
  );
};

// ---------- B5 MECHANISM (S9): plate-cutaway (hero). The dark pebble
// layer lifts and pale earth shows on 'ten'; depth bracket draws;
// grade shifts pale.
const BeatB5 = ({frame}) => {
  const start = BS[8];
  const f = frame - start;
  const dur = BS[9] - start;
  const tenF = WTEN != null ? F(WTEN) - start : Math.round(dur * 0.4);
  const reveal = ramp(f, tenF - 6, 18);
  const bracket = ramp(f, tenF + 2, 20);
  const paleGrade = ramp(f, tenF - 10, 30);
  return (
    <Stage frame={f} dur={dur} from={1.14} to={1.34} origin="50% 55%"
      scene={(
        <>
          <Bg src="bgimg-ep17/plate-cutaway.jpg" />
          {/* pale earth blooming inside the trench on 'ten centimetres' */}
          <div style={{position: 'absolute', left: 340 - 150, top: 700 - 190, width: 300, height: 380, borderRadius: '50%', background: 'radial-gradient(ellipse, rgba(245,230,190,0.85) 0%, rgba(240,220,170,0.35) 55%, rgba(240,220,170,0) 75%)', opacity: reveal * (0.55 + 0.25 * Math.sin(f / 6)), pointerEvents: 'none'}} />
          <svg width="720" height="1280" viewBox="0 0 720 1280" style={{position: 'absolute', left: 0, top: 0}}>
            <line x1="545" y1={560} x2="545" y2={560 + 300 * bracket} stroke="#ffd76a" strokeWidth="4" strokeDasharray="12 9" opacity={bracket} />
            <line x1="529" y1="560" x2="561" y2="560" stroke="#ffd76a" strokeWidth="4" opacity={bracket} />
            <line x1="529" y1="860" x2="561" y2="860" stroke="#ffd76a" strokeWidth="4" opacity={bracket} />
          </svg>
          {/* grade shift to pale */}
          <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(245,235,205,0.14) 0%, rgba(245,235,205,0.05) 60%, rgba(0,0,0,0) 100%)', opacity: paleGrade, pointerEvents: 'none'}} />
        </>
      )}>
      <Chip frame={f} f={tenF + 2} left={300} top={470}>10–15 CM DEEP</Chip>
      <Sand frame={f} count={20} speed={0.9} />
      <LightPlay frame={f} tint="245,230,190" top={420} />
      <Haze frame={f} warm />
    </Stage>
  );
};

// ---------- B6 SCALE (S10): plate-scale. Pull-back — the camera rises
// and the human shrinks to a speck beside the monkey; the comparison
// bracket draws on 'speck'.
const BeatB6 = ({frame}) => {
  const start = BS[9];
  const f = frame - start;
  const dur = BS[10] - start;
  const speckF = WSPECK != null ? F(WSPECK) - start : Math.round(dur * 0.6);
  const bracket = ramp(f, speckF - 12, 20);
  return (
    <Stage frame={f} dur={dur} from={1.48} to={1.04} origin="50% 55%"
      scene={(
        <>
          <Bg src="bgimg-ep17/plate-scale.jpg" />
          <svg width="720" height="1280" viewBox="0 0 720 1280" style={{position: 'absolute', left: 0, top: 0}}>
            <line x1="140" y1={990} x2={140 + 200 * bracket} y2={990} stroke="#ffd76a" strokeWidth="4" strokeDasharray="12 9" opacity={bracket} />
            <line x1="140" y1={974} x2="140" y2={1006} stroke="#ffd76a" strokeWidth="4" opacity={bracket} />
            <line x1="340" y1={974} x2="340" y2={1006} stroke="#ffd76a" strokeWidth="4" opacity={bracket} />
          </svg>
        </>
      )}>
      <Chip frame={f} f={speckF} left={430} top={150}>110 M</Chip>
      <Sand frame={f} count={24} speed={1.0} />
      <LightPlay frame={f} top={380} />
      <Shimmer frame={f} top={520} />
      <Haze frame={f} warm />
    </Stage>
  );
};

// ---------- B7 REFRAME + MYTH (S11-S12): plate-theory (dusk sky +
// rain). Runway stripes dissolve; warm rain glow on 'prayer'; the
// aliens chip gets stamped NO EVIDENCE on 'evidence'.
const BeatB7 = ({frame}) => {
  const start = BS[10];
  const f = frame - start;
  const dur = BS[12] - start;
  const prayerF = WPRAYER != null ? F(WPRAYER) - start : 30;
  const aliensF = WALIENS != null ? F(WALIENS) - start : Math.round(dur * 0.55);
  const evF = WEVIDENCE != null ? F(WEVIDENCE) - start : Math.round(dur * 0.8);
  const stripes = 1 - ramp(f, 4, 26);
  const glow = ramp(f, prayerF - 4, 16) - ramp(f, prayerF + 44, 30) * 0.8;
  const stamp = pop(frame, start + evF, 10);
  return (
    <Stage frame={f} dur={dur} from={1.10} to={1.24} origin="50% 30%"
      scene={(
        <>
          <Bg src="bgimg-ep17/plate-theory.jpg" />
          {/* runway stripes dissolving into walking paths */}
          <div style={{position: 'absolute', left: -100, top: 780, width: 920, height: 46, background: 'linear-gradient(180deg, rgba(255,240,200,0.75) 0%, rgba(255,240,200,0.35) 100%)', transform: 'rotate(-8deg)', opacity: stripes * 0.8, pointerEvents: 'none'}} />
          <div style={{position: 'absolute', left: -100, top: 880, width: 920, height: 34, background: 'linear-gradient(180deg, rgba(255,240,200,0.6) 0%, rgba(255,240,200,0.28) 100%)', transform: 'rotate(-8deg)', opacity: stripes * 0.7, pointerEvents: 'none'}} />
          {/* warm rain glow on 'prayer' */}
          <div style={{position: 'absolute', left: 360 - 260, top: 420 - 260, width: 520, height: 520, borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,205,120,0.75) 0%, rgba(255,180,90,0.25) 50%, rgba(255,180,90,0) 74%)', opacity: Math.max(0, glow), pointerEvents: 'none'}} />
        </>
      )}>
      <Chip frame={f} f={aliensF} left={300} top={150}>SOME SAY ALIENS</Chip>
      {stamp > 0 && (
        <div style={{position: 'absolute', left: 330, top: 235, zIndex: 6, fontFamily: FONT, fontWeight: 800, fontSize: 30, color: '#ff7a6a', background: 'rgba(20,6,6,0.88)', padding: '8px 16px', borderRadius: 8, border: '3px solid rgba(255,110,90,0.9)', transform: `rotate(-6deg) scale(${0.6 + 0.4 * Math.min(1, stamp)})`, opacity: Math.min(1, stamp)}}>NO EVIDENCE</div>
      )}
      <Sand frame={f} count={22} speed={1.0} />
      <LightPlay frame={f} tint="255,190,110" top={240} />
      <Haze frame={f} warm />
    </Stage>
  );
};

// ---------- B8 PAYOFF + QUESTION (S13): back on the aerial plate.
// Camera rises OUT to frame 1's exact opening framing (scale 1.08,
// origin 50% 42%). A rain glow passes on 'rituals'; the binary
// question chip lands on 'message for the sky'.
const BeatB8 = ({frame}) => {
  const start = BS[12];
  const f = frame - start;
  const dur = TOTAL - start;
  const ritF = WRITUALS != null ? F(WRITUALS) - start : 20;
  const msgF = WMESSAGE != null ? F(WMESSAGE) - start : 50;
  const waterF = WWATER != null ? F(WWATER) - start : 9999;
  const rainGlow = ramp(f, ritF - 4, 18) - ramp(f, ritF + 50, 34) * 0.75;
  return (
    <Stage frame={f} dur={dur} from={1.30} to={1.08} origin="50% 42%"
      scene={(
        <>
          <Bg src="bgimg-ep17/plate-aerial.jpg" />
          {/* rain glow passing over the desert on 'rituals for water' */}
          <div style={{position: 'absolute', left: -160 + rainGlow * 320, top: 240, width: 560, height: 800, borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,210,130,0.55) 0%, rgba(255,190,110,0.18) 55%, rgba(255,190,110,0) 75%)', opacity: Math.max(0, rainGlow), pointerEvents: 'none'}} />
        </>
      )}>
      <CenterChip frame={f} f={msgF} top={150}>PRAYER FOR RAIN — OR A MESSAGE FOR THE SKY?</CenterChip>
      <Chip frame={f} f={waterF} left={440} top={250}>WATER RITUALS?</Chip>
      <Sand frame={f} count={24} speed={1.0} />
      <LightPlay frame={f} top={300} />
      <Shimmer frame={f} top={520} />
      <Haze frame={f} warm />
    </Stage>
  );
};

// ---------- captions: ONE system (Ricky 2026-12-05 final spec) —
// copied verbatim from Antikythera.jsx: Montserrat ExtraBold 34px, dark
// smoked pill rgba(28,28,32,0.58), luminance frost on the spoken word,
// upcoming words 82% white, pop spring, no outline.
const normWord = (s) => s.toLowerCase().replace(/[^a-z0-9']/g, '');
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
  const words = DISPLAY_WORDS.filter((w) => w.chunk === idx);
  const p = spring({frame: frame - chunks[idx].a, fps: 30, config: {damping: 12, stiffness: 200, mass: 0.6}});
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: '81.5%', display: 'flex', justifyContent: 'center', pointerEvents: 'none', zIndex: 9}}>
      <div style={{fontFamily: FONT, fontWeight: 800, fontSize: 34, color: '#ffffff', textAlign: 'center', padding: '7px 16px', backgroundColor: 'rgba(28,28,32,0.58)', borderRadius: 12, boxShadow: '0 2px 12px rgba(0,0,0,0.45)', maxWidth: 560, transform: `scale(${0.85 + 0.21 * Math.min(1, p)})`}}>
        {words.map((w, i) => {
          const isCurrent = tSec >= w.start && tSec < w.end;
          const isUpcoming = tSec < w.start;
          return (
            <span key={i}>
              {i > 0 ? ' ' : ''}
              <span style={{padding: '0 5px', borderRadius: 6, backgroundColor: isCurrent ? 'rgba(255,255,255,0.20)' : 'transparent', color: isUpcoming ? 'rgba(255,255,255,0.82)' : '#ffffff'}}>{w.text}</span>
            </span>
          );
        })}
      </div>
    </div>
  );
};

export const Nazca = () => {
  const frame = useCurrentFrame();
  let beat = null;
  if (frame < BS[2]) beat = <BeatB1 frame={frame} />;
  else if (frame < BS[4]) beat = <BeatB2 frame={frame} />;
  else if (frame < BS[6]) beat = <BeatB3 frame={frame} />;
  else if (frame < BS[8]) beat = <BeatB4 frame={frame} />;
  else if (frame < BS[9]) beat = <BeatB5 frame={frame} />;
  else if (frame < BS[10]) beat = <BeatB6 frame={frame} />;
  else if (frame < BS[12]) beat = <BeatB7 frame={frame} />;
  else beat = <BeatB8 frame={frame} />;
  return (
    <AbsoluteFill style={{backgroundColor: '#000'}}>
      <style>{`@font-face { font-family: 'Montserrat'; src: url(${FONT_URL}) format('truetype'); font-weight: 800; font-style: normal; font-display: swap; }`}</style>
      <div style={{position: 'absolute', width: 720, height: 1280, transform: 'scale(1.5)', transformOrigin: 'top left'}}>
        {beat}
        <Grain frame={frame} />
        <Captions />
      </div>
      <Audio src={staticFile('voice-ep17/mix-final.wav')} volume={1} />
    </AbsoluteFill>
  );
};
