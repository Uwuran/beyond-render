import React from 'react';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame, interpolate, spring, Easing} from 'remotion';
import TOKENS from './tokens-ep19.json';

// EP19 — LOCH NESS DUEL (Duel Teori format test, treatment approved by
// Ricky 2026-12-06). Split screen the whole episode: TEAM MONSTER
// (plesiosaur, cold teal-grey, left) vs TEAM EEL (giant eel, warm
// amber-green, right); the vertical divide IS the scoreboard — it shifts
// a few percent toward the winning side at each beat. The eDNA mechanism
// lands in the first third (B2); the 1934 photo scores for A (B3) then
// gets killed live by the 1994 hoax reveal (B4); the 2019 eDNA readout
// is the payoff (B6); the ending is a side-vote in ON-SCREEN TEXT ONLY
// ("TEAM MONSTER or TEAM EEL?") — no spoken binary question, no CTA.
// Gaya-3D grammar: loch cross-section plate, travelling camera, macro
// hero (the sampling vial / the readout wall), scale reveal (60 cm toy
// vs the sighting claim), grade shift, loop-back final frame = frame 1
// framing (split screen, both sides, scoreboard settled 0-1).
// Captions: Ricky's final v2 spec (copied from Nazca.jsx).
// Camera modes per beat (playbook 2026-12-05: no two consecutive beats
// share mode + speed class; >=4 modes): B1 push-in slow | B2 dive/selam
// | B3 push-in fast | B4 hard cut + pull-back fast | B5 lateral pan
// (const scale) | B6 push-in slow + scan band (was macro locked —
// frozen-gate fix 2026-12-06: run-2 master measured 0.19 rolling-1s
// at 49.5 s) | B7 pull-back slow | B8 settle to frame-1 framing.
// Modes used: 7.
// Camera follows the VO (playbook 2026-12-05): on every keyword the
// camera is already on the spoken subject (winner->divide/scoreboard,
// bottles->sampling bottle, DNA->rising strands, photograph->1934 photo,
// submarine->toy in the pond, every->eel looping, suspect->readout wall,
// size->full-frame eel, gone->settled split screen).
// Lighting passport: cold teal-grey light from the LEFT on Monster's
// half, warm amber-green light from the RIGHT on Eel's half; vector
// elements take a teal rim on the left, amber rim on the right.
const SB = TOKENS.sentenceBounds; // [[start,end] x13] seconds
const F = (sec) => Math.round(sec * 30);
export const EP19_FRAMES = F(SB[SB.length - 1][1] + 0.9);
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
// raw whisper words normalise numbers to digits ("sixty" -> "60").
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
const Stage = ({frame, dur, from, to, origin, panX = 0, panY = 0, panYFrom = 0, scene, children, fg}) => (
  <AbsoluteFill style={{overflow: 'hidden', backgroundColor: '#0a1a20'}}>
    <div style={{position: 'absolute', inset: 0, transform: camT(frame, dur, from, to, panX, panY, panYFrom), transformOrigin: origin}}>{scene}</div>
    <div style={{position: 'absolute', inset: 0}}>{children}</div>
    {fg}
  </AbsoluteFill>
);
// rising bubbles + drifting motes: the loch's motion carrier — keeps
// every beat, including the quiet caveat beat, alive
const Bubbles = ({frame, count = 26, teal = true}) => (
  <div style={{position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', zIndex: 3}}>
    {Array.from({length: count}).map((_, i) => {
      const x = 30 + ((i * 137) % 660) + Math.sin(frame / 21 + i * 1.9) * 9;
      const y = 1250 - ((i * 251 + frame * (1.2 + (i % 3) * 0.6)) % 1300);
      const r = 2 + (i % 3) * 1.6;
      const o = 0.2 + 0.4 * Math.abs(Math.sin(frame / 14 + i * 2.3));
      return <div key={i} style={{position: 'absolute', left: x, top: y, width: r, height: r, borderRadius: '50%', background: teal ? 'rgba(170,230,240,0.8)' : 'rgba(255,220,150,0.8)', boxShadow: '0 0 5px rgba(180,230,240,0.5)', opacity: o}} />;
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
const Haze = ({frame, warm = false}) => (
  <div style={{position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', zIndex: 2}}>
    <div style={{position: 'absolute', left: -220 + Math.sin(frame / 51) * 48, top: -280 + Math.cos(frame / 63) * 30, width: 920, height: 720, borderRadius: '50%', background: `radial-gradient(circle, ${warm ? 'rgba(255,170,90,0.20)' : 'rgba(110,170,210,0.18)'} 0%, rgba(0,0,0,0) 70%)`}} />
    <div style={{position: 'absolute', right: -260 + Math.cos(frame / 57) * 54, bottom: -320 + Math.sin(frame / 43) * 36, width: 980, height: 780, borderRadius: '50%', background: 'radial-gradient(circle, rgba(30,80,120,0.16) 0%, rgba(0,0,0,0) 70%)'}} />
  </div>
);
const LightPlay = ({frame, tint = '150,210,230', top = 300}) => (
  <div style={{position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', zIndex: 2}}>
    {[0, 1, 2].map((i) => {
      const cx = 130 + i * 220 + Math.sin(frame / 23 + i * 2.2) * 52;
      const cy = top + 120 + i * 190 + Math.cos(frame / 29 + i * 1.6) * 36;
      const o = 0.16 + 0.13 * (0.5 + 0.5 * Math.sin(frame / 12 + i * 2.7));
      return <div key={i} style={{position: 'absolute', left: cx - 280, top: cy - 210, width: 560, height: 420, borderRadius: '50%', background: `radial-gradient(circle, rgba(${tint},0.34) 0%, rgba(${tint},0) 68%)`, opacity: o / 0.29}} />;
    })}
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
// The scoreboard: MONSTER a — b EEL, top centre, with a VS badge on the
// divide. Scores: B1 0-0, B3 1-0, B4 0-0, B5+ 0-1.
const Scoreboard = ({frame, a, b, f = 4}) => {
  const p = pop(frame, f, 12);
  if (p <= 0) return null;
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: 44, display: 'flex', justifyContent: 'center', zIndex: 7, pointerEvents: 'none', opacity: Math.min(1, p)}}>
      <div style={{fontFamily: FONT, fontWeight: 800, fontSize: 26, color: '#ffffff', background: 'rgba(8,18,24,0.94)', padding: '10px 20px', borderRadius: 12, border: '2px solid rgba(220,190,120,0.8)', boxShadow: '0 2px 14px rgba(0,0,0,0.5)', letterSpacing: 1}}>
        <span style={{color: '#9fc4d4'}}>MONSTER {a}</span>
        <span style={{color: '#ffd76a'}}> — </span>
        <span style={{color: '#ffd76a'}}>{b} EEL</span>
      </div>
    </div>
  );
};
// The divide itself: a glowing vertical bar that shifts toward the
// winning side. dividePct = % from the left edge (50 = even).
const Divide = ({pct, greyLeft = 0, glowRight = 0}) => (
  <div style={{position: 'absolute', inset: 0, zIndex: 4, pointerEvents: 'none'}}>
    <div style={{position: 'absolute', left: `${pct}%`, top: 0, bottom: 0, width: 6, marginLeft: -3, background: 'linear-gradient(180deg, rgba(255,215,106,0.95), rgba(255,215,106,0.55) 60%, rgba(255,215,106,0.95))', boxShadow: '0 0 18px rgba(255,200,100,0.8)'}} />
    {greyLeft > 0 && <div style={{position: 'absolute', left: 0, top: 0, bottom: 0, width: `${pct}%`, background: 'rgba(120,125,130,0.55)', mixBlendMode: 'saturation', opacity: greyLeft}} />}
    {greyLeft > 0 && <div style={{position: 'absolute', left: 0, top: 0, bottom: 0, width: `${pct}%`, background: 'rgba(20,22,26,0.28)', opacity: greyLeft}} />}
    {glowRight > 0 && <div style={{position: 'absolute', left: `${pct}%`, top: 0, bottom: 0, right: 0, background: 'radial-gradient(ellipse at 70% 55%, rgba(255,190,90,0.28) 0%, rgba(255,190,90,0) 70%)', opacity: glowRight}} />}
  </div>
);
// crack overlay: A's half cracks when the point is lost (B4)
const Cracks = ({frame, f, pct = 50}) => {
  const p = ramp(frame, f, 14);
  if (p <= 0) return null;
  return (
    <svg width="720" height="1280" viewBox="0 0 720 1280" style={{position: 'absolute', left: 0, top: 0, zIndex: 5, pointerEvents: 'none', opacity: p}}>
      <polyline points="60,180 150,420 110,640 210,860 160,1120" fill="none" stroke="rgba(230,235,240,0.85)" strokeWidth="4" />
      <polyline points="150,420 240,500 210,640" fill="none" stroke="rgba(230,235,240,0.6)" strokeWidth="3" />
      <polyline points="280,300 330,520 300,760" fill="none" stroke="rgba(230,235,240,0.7)" strokeWidth="3" />
    </svg>
  );
};

// ---------- beat boundaries from sentence starts ----------
const BS = SB.map((s) => F(s[0])); // start frame of each sentence
const TOTAL = EP19_FRAMES;
const WWINNER = wordAtS(1, 'winner');
const WFIFTEEN = wordAtS(1, 'fifteen');
const WGEMMELL = wordAtS(2, 'Gemmell');
const W2019 = wordAtS(2, '2019');
const WBOTTLES = wordAtS(2, 'bottles');
const WDNA = wordAtS(4, 'DNA');
const WPHOTO = wordAtS(6, 'photograph');
const WSUB = wordAtS(7, 'submarine');
const WSIXTY = wordAtS(7, 'sixty');
const WEVERY = wordAtS(9, 'every');
const WREPTILE = wordAtS(10, 'reptile');
const WSHARK = wordAtS(10, 'shark');
const WCATFISH = wordAtS(10, 'catfish');
const WSTURGEON = wordAtS(10, 'sturgeon');
const WSUSPECT = wordAtS(11, 'suspect');
const WEEL11 = wordAtS(11, 'eel');
const WSIZE = wordAtS(12, 'size');
const WGONE = wordAtS(13, 'gone');

// ---------- B1 HOOK (S1-S2): split screen already up. Frame 1 =
// the duel: long-neck silhouette left (cold), giant eel right (warm),
// divide at 50%, scoreboard 0-0. Camera: push-in slow 1.08 -> 1.24.
const BeatB1 = ({frame}) => {
  const dur = BS[2];
  const winF = WWINNER != null ? F(WWINNER) : 60;
  const fifteenF = WFIFTEEN != null ? F(WFIFTEEN) : 9999;
  const y2019F = W2019 != null ? F(W2019) : 9999;
  const gemF = WGEMMELL != null ? F(WGEMMELL) : 9999;
  const botF = WBOTTLES != null ? F(WBOTTLES) : 9999;
  const glow = ramp(frame, winF - 4, 12) - ramp(frame, winF + 40, 26) * 0.85;
  return (
    <Stage frame={frame} dur={dur} from={1.08} to={1.24} origin="50% 50%"
      scene={(
        <>
          <Bg src="bgimg-ep19/plate-duel.jpg" />
          <div style={{position: 'absolute', left: 360 - 130, top: 640 - 130, width: 260, height: 260, borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,200,100,0.9) 0%, rgba(255,170,60,0.28) 48%, rgba(255,170,60,0) 74%)', opacity: Math.max(0, glow), zIndex: 2, pointerEvents: 'none'}} />
        </>
      )}>
      <Scoreboard frame={frame} a={0} b={0} />
      <Divide pct={50} />
      <Chip frame={frame} f={6} left={24} top={140} color="#9fc4d4">TEAM MONSTER</Chip>
      <Chip frame={frame} f={10} left={470} top={140}>TEAM EEL</Chip>
      <Chip frame={frame} f={fifteenF} left={24} top={335} color="#9fc4d4">1,500 YEARS</Chip>
      <Chip frame={frame} f={y2019F} left={470} top={270}>2019 SURVEY</Chip>
      <Chip frame={frame} f={gemF} left={24} top={205} color="#9fc4d4">PROF NEIL GEMMELL</Chip>
      <Chip frame={frame} f={botF} left={470} top={205}>250 SAMPLES</Chip>
      <Chip frame={frame} f={gemF} left={24} top={270} color="#9fc4d4">LOCH NESS, SCOTLAND</Chip>
      <Bubbles frame={frame} count={26} />
      <LightPlay frame={frame} tint="150,210,230" top={320} />
      <Haze frame={frame} />
    </Stage>
  );
};

// ---------- B2 MECHANISM (S3-S5): loch cross-section. A bottle
// descends, DNA strands rise, the readout scans. Camera: dive/selam
// down the water column 1.10 -> 1.32, origin on the bottle.
const BeatB2 = ({frame}) => {
  const start = BS[2];
  const f = frame - start;
  const dur = BS[5] - start;
  const dnaF = WDNA != null ? F(WDNA) - start : Math.round(dur * 0.4);
  const helixGlow = 0.5 + 0.3 * Math.sin(f / 9);
  return (
    <Stage frame={f} dur={dur} from={1.10} to={1.32} origin="50% 22%" panY={120} panYFrom={-60}
      scene={(
        <>
          <Bg src="bgimg-ep19/plate-cross.jpg" />
          {/* DNA helices pulsing as they are read */}
          <div style={{position: 'absolute', left: 360 - 200, top: 560 - 200, width: 400, height: 400, borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,210,110,0.55) 0%, rgba(255,190,90,0.18) 55%, rgba(255,190,90,0) 75%)', opacity: ramp(f, dnaF - 6, 16) * helixGlow, pointerEvents: 'none'}} />
        </>
      )}>
      <Chip frame={f} f={4} left={36} top={140}>eDNA — ENVIRONMENTAL DNA</Chip>
      <Chip frame={f} f={dnaF} left={36} top={205}>CATCH IT. READ IT.</Chip>
      <Bubbles frame={f} count={30} />
      <LightPlay frame={f} tint="255,200,110" top={380} />
      <Haze frame={f} />
    </Stage>
  );
};

// ---------- B3 DUEL A SCORES (S6): the 1934 photo fills A's half.
// Camera: push-in fast 1.10 -> 1.38 on the photo.
const BeatB3 = ({frame}) => {
  const start = BS[5];
  const f = frame - start;
  const dur = BS[6] - start;
  const photoF = WPHOTO != null ? F(WPHOTO) - start : 20;
  return (
    <Stage frame={f} dur={dur} from={1.10} to={1.38} origin="50% 45%"
      scene={(
        <>
          <Bg src="bgimg-ep19/plate-duel.jpg" />
          {/* the photograph takes over A's half — the img is 360 wide
              with objectFit cover, so the neck (56% across the plate)
              must be centred via objectPosition, else it crops out */}
          <div style={{position: 'absolute', left: 0, top: 0, width: 360, height: 1280, overflow: 'hidden'}}>
            <img src={staticFile('bgimg-ep19/plate-photo.jpg')} alt="" style={{width: 360, height: 1280, objectFit: 'cover', objectPosition: '56% 45%'}} />
          </div>
          <div style={{position: 'absolute', left: 0, top: 0, width: 360, height: 1280, background: 'linear-gradient(90deg, rgba(0,0,0,0) 80%, rgba(0,0,0,0.35) 100%)', pointerEvents: 'none'}} />
        </>
      )}>
      <Scoreboard frame={frame} a={1} b={0} f={photoF} />
      <Divide pct={54} />
      <Chip frame={f} f={4} left={24} top={140} color="#9fc4d4">1934 — SURGEON'S PHOTO</Chip>
      <Bubbles frame={f} count={20} />
      <Haze frame={f} />
    </Stage>
  );
};

// ---------- B4 A LOSES (S7-S8): hard cut to the toy submarine in a
// pond; A's half cracks and greys; the HOAX stamp lands; the
// scoreboard ticks back down. Camera: hard cut + pull-back fast.
const BeatB4 = ({frame}) => {
  const start = BS[6];
  const f = frame - start;
  const dur = BS[8] - start;
  const subF = WSUB != null ? F(WSUB) - start : 30;
  const sixtyF = WSIXTY != null ? F(WSIXTY) - start : 9999;
  const stamp = pop(frame, start + subF + 24, 10);
  return (
    <Stage frame={f} dur={dur} from={1.30} to={1.06} origin="50% 45%"
      scene={<Bg src="bgimg-ep19/plate-toy.jpg" />}>
      <Scoreboard frame={frame} a={0} b={0} f={subF + 30} />
      <Cracks frame={f} f={subF + 6} pct={50} />
      <Chip frame={f} f={4} left={36} top={140}>1994</Chip>
      <Chip frame={f} f={sixtyF} left={430} top={140}>60 CM LONG</Chip>
      {stamp > 0 && (
        <div style={{position: 'absolute', left: 260, top: 560, zIndex: 6, fontFamily: FONT, fontWeight: 800, fontSize: 44, color: '#ff7a6a', background: 'rgba(20,6,6,0.88)', padding: '10px 22px', borderRadius: 10, border: '4px solid rgba(255,110,90,0.9)', transform: `rotate(-8deg) scale(${0.6 + 0.4 * Math.min(1, stamp)})`, opacity: Math.min(1, stamp)}}>HOAX</div>
      )}
      <Bubbles frame={f} count={22} teal={false} />
      <LightPlay frame={f} tint="255,200,110" top={420} />
      <Haze frame={f} warm />
    </Stage>
  );
};

// ---------- B5 DUEL B SCORES (S9): the eel loops across the split;
// B's half brightens, A stays grey. Camera: lateral pan following
// the eel at constant scale 1.20.
const BeatB5 = ({frame}) => {
  const start = BS[8];
  const f = frame - start;
  const dur = BS[9] - start;
  const everyF = WEVERY != null ? F(WEVERY) - start : 20;
  const bright = ramp(f, everyF - 4, 16);
  return (
    <Stage frame={f} dur={dur} from={1.20} to={1.20} origin="50% 55%" panX={90}
      scene={(
        <>
          <Bg src="bgimg-ep19/plate-duel.jpg" />
          {/* B's half brightens as the eel takes the point */}
          <div style={{position: 'absolute', left: 360, top: 0, bottom: 0, right: 0, background: 'radial-gradient(ellipse at 72% 55%, rgba(255,190,90,0.4) 0%, rgba(255,190,90,0) 70%)', opacity: bright, pointerEvents: 'none'}} />
        </>
      )}>
      <Scoreboard frame={frame} a={0} b={1} f={everyF} />
      <Divide pct={46} greyLeft={0.85} glowRight={bright} />
      <Chip frame={f} f={4} left={240} top={140}>EEL DNA — NEARLY EVERY SITE</Chip>
      <Bubbles frame={f} count={28} teal={false} />
      <LightPlay frame={f} tint="255,190,110" top={420} />
      <Haze frame={f} warm />
    </Stage>
  );
};

// ---------- B6 VERDICT READOUT (S10-S11): the lab readout wall.
// Four NO MATCH stamps land one by one (reptile / shark / catfish /
// sturgeon), then one green MATCH — EEL. Camera: push-in slow
// 1.30 -> 1.33 + a scan band sweeping the wall (frozen-gate fix).
const BeatB6 = ({frame}) => {
  const start = BS[9];
  const f = frame - start;
  const dur = BS[11] - start;
  const stamps = [
    {word: 'REPTILE', at: WREPTILE != null ? F(WREPTILE) - start : 10, y: 36},
    {word: 'SHARK', at: WSHARK != null ? F(WSHARK) - start : 30, y: 219},
    {word: 'CATFISH', at: WCATFISH != null ? F(WCATFISH) - start : 50, y: 386},
    {word: 'STURGEON', at: WSTURGEON != null ? F(WSTURGEON) - start : 70, y: 544},
  ];
  const matchF = WEEL11 != null ? F(WEEL11) - start : Math.round(dur * 0.8);
  const match = pop(frame, start + matchF, 10);
  const susF = WSUSPECT != null ? F(WSUSPECT) - start : Math.round(dur * 0.7);
  const glow = ramp(f, susF - 4, 16) - ramp(f, susF + 44, 30) * 0.8;
  // scan band: the readout is scanned top-to-bottom once per beat —
  // the motion carrier that keeps this macro beat alive (frozen-gate
  // fix: run-2 master measured 0.19 rolling-1s at 49.5 s, gate >= 1.0).
  const scanY = 60 + (f / dur) * 720;
  return (
    <Stage frame={f} dur={dur} from={1.30} to={1.33} origin="50% 45%"
      scene={(
        <>
          <Bg src="bgimg-ep19/plate-lab.jpg" />
          <div style={{position: 'absolute', left: 360 - 260, top: 620 - 260, width: 520, height: 520, borderRadius: '50%', background: 'radial-gradient(circle, rgba(90,255,150,0.6) 0%, rgba(90,255,150,0.2) 50%, rgba(90,255,150,0) 74%)', opacity: Math.max(0, glow), pointerEvents: 'none'}} />
        </>
      )}>
      <div style={{position: 'absolute', left: 0, right: 0, top: scanY, height: 90, zIndex: 2, background: 'linear-gradient(180deg, rgba(120,255,180,0) 0%, rgba(120,255,180,0.17) 50%, rgba(120,255,180,0) 100%)', pointerEvents: 'none'}} />
      {stamps.map((s) => {
        const p = pop(frame, start + s.at, 10);
        if (p <= 0) return null;
        return (
          <div key={s.word} style={{position: 'absolute', left: 180, top: s.y, zIndex: 6, fontFamily: FONT, fontWeight: 800, fontSize: 24, color: '#ff7a6a', background: 'rgba(20,6,6,0.88)', padding: '7px 14px', borderRadius: 8, border: '3px solid rgba(255,110,90,0.9)', transform: `rotate(-5deg) scale(${0.6 + 0.4 * Math.min(1, p)})`, opacity: Math.min(1, p), whiteSpace: 'nowrap'}}>NO MATCH — {s.word}</div>
        );
      })}
      {match > 0 && (
        <div style={{position: 'absolute', left: 240, top: 710, zIndex: 6, fontFamily: FONT, fontWeight: 800, fontSize: 34, color: '#7dffb0', background: 'rgba(6,26,14,0.92)', padding: '10px 20px', borderRadius: 10, border: '3px solid rgba(90,255,150,0.95)', transform: `scale(${0.6 + 0.4 * Math.min(1, match)})`, opacity: Math.min(1, match), whiteSpace: 'nowrap'}}>MATCH: EEL</div>
      )}
      <Bubbles frame={f} count={30} />
      <Haze frame={f} />
    </Stage>
  );
};

// ---------- B7 CAVEAT (S12): B's half takes the full frame — the eel
// glides in warm amber water; the grade softens. Camera: pull-back
// slow 1.24 -> 1.10. Deliberately quiet: no accent on this beat.
const BeatB7 = ({frame}) => {
  const start = BS[11];
  const f = frame - start;
  const dur = BS[12] - start;
  const sizeF = WSIZE != null ? F(WSIZE) - start : 20;
  return (
    <Stage frame={f} dur={dur} from={1.24} to={1.10} origin="50% 55%"
      scene={<Bg src="bgimg-ep19/plate-eel.jpg" />}>
      <Chip frame={f} f={sizeF} left={180} top={140}>DNA CAN'T PROVE SIZE</Chip>
      <Bubbles frame={f} count={26} teal={false} />
      <LightPlay frame={f} tint="255,190,110" top={300} />
      <Haze frame={f} warm />
    </Stage>
  );
};

// ---------- B8 PAYOFF + VOTE (S13): back to frame 1's exact
// split-screen framing (scale 1.08, origin 50% 50%); the scoreboard
// reads 0-1. CenterChip: TEAM MONSTER or TEAM EEL? — text only,
// never spoken.
const BeatB8 = ({frame}) => {
  const start = BS[12];
  const f = frame - start;
  const dur = TOTAL - start;
  const goneF = WGONE != null ? F(WGONE) - start : 30;
  return (
    <Stage frame={f} dur={dur} from={1.24} to={1.08} origin="50% 50%"
      scene={<Bg src="bgimg-ep19/plate-duel.jpg" />}>
      <Scoreboard frame={frame} a={0} b={1} f={4} />
      <Divide pct={46} greyLeft={0.85} glowRight={0.5} />
      <CenterChip frame={f} f={goneF} top={150}>TEAM MONSTER or TEAM EEL?</CenterChip>
      <Bubbles frame={f} count={26} />
      <LightPlay frame={f} tint="180,210,230" top={320} />
      <Haze frame={f} />
    </Stage>
  );
};

// ---------- captions: ONE system (Ricky 2026-12-05 final spec) —
// copied verbatim from Nazca.jsx: Montserrat ExtraBold 34px, dark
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

export const LochNess = () => {
  const frame = useCurrentFrame();
  let beat = null;
  if (frame < BS[2]) beat = <BeatB1 frame={frame} />;
  else if (frame < BS[5]) beat = <BeatB2 frame={frame} />;
  else if (frame < BS[6]) beat = <BeatB3 frame={frame} />;
  else if (frame < BS[8]) beat = <BeatB4 frame={frame} />;
  else if (frame < BS[9]) beat = <BeatB5 frame={frame} />;
  else if (frame < BS[11]) beat = <BeatB6 frame={frame} />;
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
      <Audio src={staticFile('voice-ep19/mix-final.wav')} volume={1} />
    </AbsoluteFill>
  );
};
