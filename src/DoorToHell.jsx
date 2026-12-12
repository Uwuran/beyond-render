import React from 'react';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame, interpolate, spring} from 'remotion';
import TOKENS from './tokens-ep32.json';

// EP32 — DOOR TO HELL (Darvaza crater). ChatGPT script verbatim (16
// sentences, 130 words); Ricky's orders: Midas style (painterly 2D
// storybook cartoon, plates p01-p13), fresh SFX, VO ElevenLabs Jay.
// Vertical 1080x1920 via the 720x1280 stage scaled 1.5x (Ep30 v2 pattern).
// CAPTIONS KINETIC (Ricky 2026-12-12): word-by-word spring pop, hero words
// 1.28x + amber + glow. CAMERA: one planned move per beat, never static.
// TEMUKAN DETIK RUSAKNYA: the 1971 collapse (B4) — 24f freeze + marker +
// "THE BREAKING SECOND" chip. PAYOFF: methane mechanism (B10, S12).
// LOOP-BACK: final frame = P1 framing (P13 ~= P1).
const SB = TOKENS.sentenceBounds; // [[start,end] x16] seconds
const F = (sec) => Math.round(sec * 30);
export const EP32_FRAMES = 1627; // round((52.42+1.8)*30)
const TOTAL = EP32_FRAMES;
const FONT = "'Montserrat', Arial, Helvetica, sans-serif";
const FONT_URL = staticFile('fonts/Montserrat-ExtraBold.ttf');
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'};
const ramp = (frame, at, len = 12) => {
  const t = Math.min(1, Math.max(0, (frame - at) / len));
  return t * t * (3 - 2 * t);
};
const normW = (s) => s.toLowerCase().replace(/[^a-z0-9'-]/g, '');
const WORDS = TOKENS.alignedWords || TOKENS.words;
const wordAtS = (sent, w) => {
  const [s0, s1] = SB[sent - 1];
  const hit = WORDS.find((x) => normW(x.word) === normW(w) && x.start >= s0 - 0.05 && x.start <= s1 + 0.05);
  return hit ? hit.start : null;
};
const punch = (frame, at, len = 8, amp = 0.12) => 1 + amp * ramp(frame, at, len);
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
// rising fire embers (transform-only): orange dots climbing + flickering.
const Embers = ({frame, count = 26, frozenFrame = null, opacity = 0.9}) => {
  const fr = frozenFrame !== null ? frozenFrame : frame;
  return (
    <div style={{position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', zIndex: 3}}>
      {Array.from({length: count}).map((_, i) => {
        const rise = ((i * 89 + fr * (1.1 + (i % 4) * 0.4)) % 1360) - 40;
        const x = ((i * 167) % 680) + 20 + Math.sin(fr / 10 + i * 2.3) * 10;
        const r = 1.8 + (i % 3) * 1.4;
        const o = (0.25 + 0.55 * Math.abs(Math.sin(fr / 9 + i * 1.9))) * opacity;
        return <div key={i} style={{position: 'absolute', left: 0, top: 0, width: r, height: r, borderRadius: '50%', background: 'rgba(255,170,60,0.95)', boxShadow: '0 0 8px rgba(255,140,40,0.8)', opacity: o, transform: `translate(${x}px, ${1280 - rise}px)`}} />;
      })}
    </div>
  );
};
// drifting desert dust (transform-only, warm gold).
const Dust = ({frame, count = 20, speed = 0.5, frozenFrame = null}) => {
  const fr = frozenFrame !== null ? frozenFrame : frame;
  return (
    <div style={{position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', zIndex: 3}}>
      {Array.from({length: count}).map((_, i) => {
        const x = ((i * 173 + fr * 0.35 * speed) % 760) - 20;
        const y = ((i * 211 + fr * (0.25 + (i % 3) * 0.12) * speed) % 1320) - 20;
        const r = 1.6 + (i % 3) * 1.0;
        const o = 0.15 + 0.35 * Math.abs(Math.sin(fr / 14 + i * 1.7));
        return <div key={i} style={{position: 'absolute', left: 0, top: 0, width: r, height: r, borderRadius: '50%', background: 'rgba(245,198,107,0.9)', boxShadow: '0 0 6px rgba(245,180,80,0.7)', opacity: o, transform: `translate(${x}px, ${y}px)`}} />;
      })}
    </div>
  );
};
// diagonal wind streaks (transform-only).
const WindStreaks = ({frame, count = 14, frozenFrame = null, speed = 1, opacity = 0.28}) => {
  const fr = frozenFrame !== null ? frozenFrame : frame;
  return (
    <div style={{position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', zIndex: 3}}>
      {Array.from({length: count}).map((_, i) => {
        const len = 60 + (i % 4) * 30;
        const x = ((i * 197 + fr * (6 + (i % 3) * 2) * speed) % 900) - 90;
        const y = ((i * 311 + fr * (2 + (i % 5)) * speed) % 1400) - 60;
        return <div key={i} style={{position: 'absolute', left: 0, top: 0, width: len, height: 2.5, background: 'rgba(220,235,250,0.55)', borderRadius: 2, opacity, transform: `translate(${x}px, ${y}px) rotate(-18deg)`, boxShadow: '0 0 6px rgba(220,235,250,0.4)'}} />;
      })}
    </div>
  );
};
const Marker = ({frame, atF, left = 360, top = 700}) => {
  if (frame < atF) return null;
  const pulse = 0.6 + 0.4 * Math.sin(frame / 6);
  const r = 26 + 6 * Math.sin(frame / 6);
  return (
    <div style={{position: 'absolute', left: left - r, top: top - r, width: r * 2, height: r * 2, zIndex: 5, pointerEvents: 'none'}}>
      <div style={{width: '100%', height: '100%', borderRadius: '50%', border: `3px solid rgba(245,198,107,${0.75 * pulse})`, boxShadow: '0 0 14px rgba(245,198,107,0.6)'}} />
      <div style={{position: 'absolute', left: '50%', top: '50%', width: 10, height: 10, borderRadius: '50%', background: '#F5C66B', transform: 'translate(-50%,-50%)'}} />
    </div>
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
const Chip = ({frame, f, children, left, top, color = '#F5C66B', glow = null, out = null, strike = false, size = 25}) => {
  const sc = 0.6 + 0.4 * ramp(frame, f, 12);
  const op = ramp(frame, f, 6);
  if (op <= 0) return null;
  const o = out === null ? 1 : 1 - ramp(frame, out, 12);
  if (o <= 0) return null;
  return (
    <div style={{position: 'absolute', left, top, zIndex: 6, background: 'rgba(6,18,31,0.93)', color, fontFamily: FONT, fontWeight: 800, fontSize: size, padding: '9px 17px', borderRadius: 10, border: '2px solid rgba(245,198,107,0.75)', opacity: op * o, transform: `scale(${sc})`, whiteSpace: 'nowrap', boxShadow: glow || 'none', textDecoration: strike ? 'line-through' : 'none'}}>{children}</div>
  );
};

// ---------- beat boundaries (J-CUT +15f after sentence starts) ----------
const BS = SB.map((s) => F(s[0]));
const C2 = BS[1] + 15;   // S2 — B1 -> B2
const C3 = BS[2] + 15;   // S3
const C4 = BS[3] + 15;   // S4
const C5 = BS[4] + 15;   // S5
const C6 = BS[5] + 15;   // S6
const C7 = BS[6] + 15;   // S7
const C8 = BS[7] + 15;   // S8
const C9 = BS[9] + 15;   // S10
const C10 = BS[11] + 15; // S12
const C11 = BS[12] + 15; // S13
const C12 = BS[13] + 15; // S14
const C13 = BS[14] + 15; // S15
const WCOLLAPSE = wordAtS(4, 'collapse');
const WIGNITE = wordAtS(6, 'fire');
const WMETHANE = wordAtS(12, 'methane');
const fOf = (w, fb) => (w != null ? F(w) : fb);

// B1 HOOK (S1): P1 wide night crater. Camera: slow push. Embers + boom.
const BeatB1 = ({frame}) => {
  const dur = C2;
  const pulse = 0.5 + 0.5 * Math.sin(frame / 9);
  return (
    <Stage frame={frame} dur={dur} from={1.0} to={1.05} origin="50% 60%"
      scene={<Bg src="ep32/p01.jpg" />}>
      <Embers frame={frame} count={26} />
      <Dust frame={frame} count={12} speed={0.3} />
      <Chip frame={frame} f={-6} left={36} top={140} size={23} glow={`0 0 ${12 + 16 * pulse}px rgba(245,198,107,0.65)`}>A CRATER BURNING FOR DECADES</Chip>
      <Grade color="rgba(245,166,35,0.08)" opacity={1} />
    </Stage>
  );
};
// B2 (S2): P2 aerial dunes. Camera: lateral slide right.
const BeatB2 = ({frame}) => {
  const start = C2;
  const f = frame - start;
  const dur = C3 - start;
  return (
    <Stage frame={f} dur={dur} from={1.15} to={1.15} origin="50% 50%" panX={-45}
      scene={<Bg src="ep32/p02.jpg" />}>
      <Dust frame={f} count={22} speed={0.55} />
      <WindStreaks frame={f} count={8} speed={0.5} opacity={0.18} />
      <Chip frame={f} f={-15} left={36} top={140}>KARAKUM DESERT · TURKMENISTAN</Chip>
      <Grade color="rgba(245,200,120,0.06)" opacity={1} />
    </Stage>
  );
};
// B3 (S3): P3 cross-section. Camera: slow tilt-down the strata.
const BeatB3 = ({frame}) => {
  const start = C3;
  const f = frame - start;
  const dur = C4 - start;
  return (
    <Stage frame={f} dur={dur} from={1.08} to={1.08} origin="50% 50%" panY={55} panYFrom={-25}
      scene={<Bg src="ep32/p03.jpg" />}>
      <Chip frame={f} f={-15} left={36} top={140}>69 m WIDE</Chip>
      <Chip frame={f} f={fOf(wordAtS(3, '30'), 60) - start} left={36} top={200} color="#8FD8C9">30 m DEEP</Chip>
      <Grade color="rgba(245,200,120,0.05)" opacity={1} />
    </Stage>
  );
};
// B4 (S4): P4 drill rig 1971. TEMUKAN DETIK RUSAKNYA — 24f freeze at
// "collapse" + pulsing marker + "THE BREAKING SECOND" chip.
const BeatB4 = ({frame}) => {
  const start = C4;
  const f = frame - start;
  const dur = C5 - start;
  const collapseF = fOf(WCOLLAPSE, 120) - start;
  const freezeEnd = collapseF + 24;
  const frozen = f >= collapseF;
  const scaleAt = (fr) => {
    if (fr < collapseF) return 1.0 + 0.12 * ramp(fr, 0, collapseF);
    if (fr < freezeEnd) return 1.12;
    return 1.12 + 0.06 * ramp(fr, freezeEnd, dur - freezeEnd);
  };
  return (
    <Stage frame={f} dur={dur} from={1.0} to={1.0} origin="50% 45%"
      scaleFn={scaleAt}
      scene={<Bg src="ep32/p04.jpg" />}>
      <Dust frame={f} count={16} speed={0.4} frozenFrame={frozen ? collapseF : null} />
      <Marker frame={f} atF={collapseF} left={360} top={700} />
      <Chip frame={f} f={-15} left={36} top={140}>1971</Chip>
      <Chip frame={f} f={collapseF} left={36} top={200} color="#FF6B5E">THE BREAKING SECOND</Chip>
      <Grade color="rgba(20,40,90,0.10)" opacity={1} />
    </Stage>
  );
};
// B5 (S5): P5 gas pocket cutaway. Camera: slow pull-out.
const BeatB5 = ({frame}) => {
  const start = C5;
  const f = frame - start;
  const dur = C6 - start;
  return (
    <Stage frame={f} dur={dur} from={1.10} to={1.0} origin="50% 50%"
      scene={<Bg src="ep32/p05.jpg" />}>
      <Embers frame={f} count={10} opacity={0.5} />
      <Chip frame={f} f={-15} left={36} top={140} color="#8FD8C9">A GAS POCKET, SEALED FOR MILLIONS OF YEARS</Chip>
      <Grade color="rgba(20,60,80,0.12)" opacity={1} />
    </Stage>
  );
};
// B6 (S6): P6 torch ignition. Camera: whip-pan into the torch.
const BeatB6 = ({frame}) => {
  const start = C6;
  const f = frame - start;
  const dur = C7 - start;
  const igniteF = fOf(WIGNITE, 40) - start;
  const panFn = (fr) => {
    if (fr < 12) return interpolate(fr, [0, 12], [80, 0], clamp);
    return interpolate(fr, [12, dur], [0, -25], clamp);
  };
  return (
    <Stage frame={f} dur={dur} from={1.10} to={1.10} origin="50% 45%" panFn={panFn}
      scaleFn={(fr) => punch(fr, igniteF, 8, 0.08)}
      scene={<Bg src="ep32/p06.jpg" />}>
      <Embers frame={f} count={30} />
      <Chip frame={f} f={igniteF} left={36} top={140} color="#FF6B5E">THEY LIT IT — ON PURPOSE</Chip>
      <Grade color="rgba(245,120,35,0.10)" opacity={1} />
    </Stage>
  );
};
// B7 (S7): P7 crater 50 years later. Camera: slow push (P1 framing).
const BeatB7 = ({frame}) => {
  const start = C7;
  const f = frame - start;
  const dur = C8 - start;
  return (
    <Stage frame={f} dur={dur} from={1.0} to={1.04} origin="50% 60%"
      scene={<Bg src="ep32/p07.jpg" />}>
      <Embers frame={f} count={26} />
      <Chip frame={f} f={-15} left={36} top={140}>50+ YEARS LATER</Chip>
      <Chip frame={f} f={30} left={36} top={200} color="#8FD8C9">STILL BURNING</Chip>
      <Grade color="rgba(245,166,35,0.08)" opacity={1} />
    </Stage>
  );
};
// B8 (S8-S9): P8 hell portal. Camera: quick zoom punch on "hell".
const BeatB8 = ({frame}) => {
  const start = C8;
  const f = frame - start;
  const dur = C9 - start;
  const hellF = fOf(wordAtS(8, 'hell'), 20) - start;
  return (
    <Stage frame={f} dur={dur} from={1.0} to={1.0} origin="50% 50%"
      scaleFn={(fr) => punch(fr, hellF, 8, 0.14)}
      scene={<Bg src="ep32/p08.jpg" />}>
      <Embers frame={f} count={20} opacity={0.7} />
      <Chip frame={f} f={-15} left={36} top={140} color="#FF6B5E" strike>A PORTAL TO HELL?</Chip>
      <Chip frame={f} f={fOf(wordAtS(9, 'evidence'), 40) - start} left={36} top={200} color="#FF6B5E">✕ NO EVIDENCE</Chip>
      <Grade color="rgba(120,10,10,0.18)" opacity={1} />
    </Stage>
  );
};
// B9 (S10-S11): P9 secret base. Camera: lateral slide left.
const BeatB9 = ({frame}) => {
  const start = C9;
  const f = frame - start;
  const dur = C10 - start;
  return (
    <Stage frame={f} dur={dur} from={1.12} to={1.12} origin="50% 50%" panX={40}
      scene={<Bg src="ep32/p09.jpg" />}>
      <WindStreaks frame={f} count={8} speed={0.6} opacity={0.2} />
      <Chip frame={f} f={-15} left={36} top={140} color="#FF6B5E" strike>A SECRET WEAPON?</Chip>
      <Chip frame={f} f={fOf(wordAtS(11, 'proof'), 40) - start} left={36} top={200} color="#FF6B5E">✕ NO PROOF</Chip>
      <Grade color="rgba(20,40,90,0.14)" opacity={1} />
    </Stage>
  );
};
// B10 (S12): P10 methane cutaway. PAYOFF. Camera: slow tilt-down
// following the bubbles.
const BeatB10 = ({frame}) => {
  const start = C10;
  const f = frame - start;
  const dur = C11 - start;
  const methF = fOf(WMETHANE, 60) - start;
  return (
    <Stage frame={f} dur={dur} from={1.06} to={1.06} origin="50% 50%" panY={45} panYFrom={-30}
      scene={<Bg src="ep32/p10.jpg" />}>
      <Embers frame={f} count={14} opacity={0.6} />
      <Chip frame={f} f={methF} left={36} top={140}>CH₄ — METHANE</Chip>
      <Chip frame={f} f={methF + 30} left={36} top={200} color="#8FD8C9">LEAKING FROM AN UNDERGROUND RESERVOIR</Chip>
      <Grade color="rgba(245,166,35,0.06)" opacity={1} />
    </Stage>
  );
};
// B11 (S13): P11 explorer descent. Camera: diagonal drop down the rope.
const BeatB11 = ({frame}) => {
  const start = C11;
  const f = frame - start;
  const dur = C12 - start;
  const dropX = interpolate(f, [0, dur], [0, 30], clamp);
  const dropY = interpolate(f, [0, dur], [0, 60], clamp);
  return (
    <Stage frame={f} dur={dur} from={1.08} to={1.08} origin="50% 40%" panX={dropX} panY={dropY}
      scene={<Bg src="ep32/p11.jpg" />}>
      <Embers frame={f} count={18} opacity={0.6} />
      <Chip frame={f} f={-15} left={36} top={140}>2013</Chip>
      <Chip frame={f} f={fOf(wordAtS(13, 'microbes'), 90) - start} left={36} top={200} color="#8FD8C9">MICROBES LIVING AT THE BOTTOM</Chip>
      <Grade color="rgba(20,60,80,0.10)" opacity={1} />
    </Stage>
  );
};
// B12 (S14): P12 documents. Camera: push-in on the two dates.
const BeatB12 = ({frame}) => {
  const start = C12;
  const f = frame - start;
  const dur = C13 - start;
  return (
    <Stage frame={f} dur={dur} from={1.0} to={1.08} origin="50% 55%"
      scene={<Bg src="ep32/p12.jpg" />}>
      <Chip frame={f} f={-15} left={36} top={140}>1971?</Chip>
      <Chip frame={f} f={30} left={300} top={140} color="#8FD8C9">1960s?</Chip>
      <Chip frame={f} f={fOf(wordAtS(14, 'disputed'), 50) - start} left={36} top={200} color="#FF6B5E">THE YEAR ITSELF IS DISPUTED</Chip>
      <Grade color="rgba(245,200,120,0.05)" opacity={1} />
    </Stage>
  );
};
// B13 (S15-S16): P13 loop-back. Camera: pull-back on the question,
// then slow push mirroring S1.
const BeatB13 = ({frame}) => {
  const start = C13;
  const f = frame - start;
  const dur = TOTAL - start;
  const s16 = BS[15] - start;
  const scaleAt = (fr) => {
    if (fr < s16) return interpolate(fr, [0, s16], [1.06, 1.0], clamp);
    return interpolate(fr, [s16, dur], [1.0, 1.05], clamp);
  };
  return (
    <Stage frame={f} dur={dur} from={1.0} to={1.0} origin="50% 60%"
      scaleFn={scaleAt}
      scene={<Bg src="ep32/p13.jpg" />}>
      <Embers frame={f} count={26} />
      <Dust frame={f} count={12} speed={0.3} />
      <Chip frame={f} f={-15} left={36} top={140} size={21}>WHAT DO YOU THINK HAPPENED?</Chip>
      <Grade color="rgba(245,166,35,0.08)" opacity={1} />
    </Stage>
  );
};

// ---------- captions KINETIC (Ep30 v2 system): word spring pop, hero
// 1.28x + amber + glow while spoken, pill lifts 6px on hero. RS7: base
// fontSize 38 in the 720-stage = 57px at 1080p.
const normWord = (s) => s.toLowerCase().replace(/[^a-z0-9']/g, '');
const HERO_STYLE = {
  burning: {color: '#F5C66B', textShadow: '0 0 12px rgba(245,198,107,0.8)'},
  furnace: {color: '#F5C66B', textShadow: '0 0 12px rgba(245,198,107,0.8)'},
  69: {color: '#F5C66B', textShadow: '0 0 12px rgba(245,198,107,0.8)'},
  1971: {color: '#F5C66B', textShadow: '0 0 12px rgba(245,198,107,0.8)'},
  pocket: {color: '#F5C66B', textShadow: '0 0 12px rgba(245,198,107,0.8)'},
  fire: {color: '#F5C66B', textShadow: '0 0 12px rgba(245,198,107,0.8)'},
  still: {color: '#F5C66B', textShadow: '0 0 12px rgba(245,198,107,0.8)'},
  hell: {color: '#F5C66B', textShadow: '0 0 12px rgba(245,198,107,0.8)'},
  weapon: {color: '#F5C66B', textShadow: '0 0 12px rgba(245,198,107,0.8)'},
  methane: {color: '#F5C66B', textShadow: '0 0 12px rgba(245,198,107,0.8)'},
  microbes: {color: '#F5C66B', textShadow: '0 0 12px rgba(245,198,107,0.8)'},
  disputed: {color: '#F5C66B', textShadow: '0 0 12px rgba(245,198,107,0.8)'},
  you: {color: '#F5C66B', textShadow: '0 0 12px rgba(245,198,107,0.8)'},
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
    const heroNow = words.some((w) => tSec >= w.start && tSec < w.end && HERO_STYLE[normWord(w.text)]);
    const p = spring({frame: frame - chunks[ci].a, fps: 30, config: {damping: 12, stiffness: 200, mass: 0.6}});
    return (
      <div style={{fontFamily: FONT, fontWeight: 800, fontSize: 38, color: '#ffffff', textAlign: 'center', padding: '7px 16px', backgroundColor: 'rgba(28,28,32,0.58)', borderRadius: 12, boxShadow: '0 2px 12px rgba(0,0,0,0.45)', maxWidth: 560, transform: `scale(${0.92 + 0.08 * Math.min(1, p)}) translateY(${heroNow ? -6 : 0}px)`, opacity}}>
        {words.map((w, i) => {
          const wf = F(w.start);
          const wp = spring({frame: frame - wf, fps: 30, config: {damping: 11, stiffness: 280, mass: 0.5}});
          const isCurrent = tSec >= w.start && tSec < w.end;
          const isUpcoming = tSec < w.start;
          const hero = HERO_STYLE[normWord(w.text)];
          const sc = (0.4 + 0.6 * wp) * (hero && isCurrent ? 1.28 : 1);
          return (
            <span key={i}>
              {i > 0 ? ' ' : ''}
              <span style={{display: 'inline-block', padding: '0 5px', borderRadius: 6, backgroundColor: isCurrent ? 'rgba(255,255,255,0.20)' : 'transparent', color: hero ? hero.color : (isUpcoming ? 'rgba(255,255,255,0.82)' : '#ffffff'), textShadow: hero ? hero.textShadow : 'none', transform: `scale(${sc}) translateY(${(1 - wp) * 8}px)`}}>{w.text}</span>
            </span>
          );
        })}
      </div>
    );
  };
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

export const DoorToHell = () => {
  const frame = useCurrentFrame();
  let beat = null;
  if (frame < C2) beat = <BeatB1 frame={frame} />;
  else if (frame < C3) beat = <BeatB2 frame={frame} />;
  else if (frame < C4) beat = <BeatB3 frame={frame} />;
  else if (frame < C5) beat = <BeatB4 frame={frame} />;
  else if (frame < C6) beat = <BeatB5 frame={frame} />;
  else if (frame < C7) beat = <BeatB6 frame={frame} />;
  else if (frame < C8) beat = <BeatB7 frame={frame} />;
  else if (frame < C9) beat = <BeatB8 frame={frame} />;
  else if (frame < C10) beat = <BeatB9 frame={frame} />;
  else if (frame < C11) beat = <BeatB10 frame={frame} />;
  else if (frame < C12) beat = <BeatB11 frame={frame} />;
  else if (frame < C13) beat = <BeatB12 frame={frame} />;
  else beat = <BeatB13 frame={frame} />;
  return (
    <AbsoluteFill style={{backgroundColor: '#000'}}>
      <style>{`@font-face { font-family: 'Montserrat'; src: url(${FONT_URL}) format('truetype'); font-weight: 800; font-style: normal; font-display: swap; }`}</style>
      <div style={{position: 'absolute', width: 720, height: 1280, transform: 'scale(1.5)', transformOrigin: 'top left'}}>
        {beat}
        <Grain frame={frame} />
        <Captions />
      </div>
      <Audio src={staticFile('sfx-ep32/mix-final.wav')} volume={1} />
    </AbsoluteFill>
  );
};
