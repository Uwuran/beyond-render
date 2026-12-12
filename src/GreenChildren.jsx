import React from 'react';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame, interpolate, spring} from 'remotion';
import TOKENS from './tokens-ep33.json';

// EP33 — THE GREEN CHILDREN OF WOOLPIT. Script verbatim (14 sentences,
// 164 words). Style: Cinematic 2.5D per the pointed skill (realistic
// digital painting, layered FG/MG/BG, parallax depth, volumetric light,
// atmospheric fog) — NOT Midas cartoon, NOT gaya-3D storybook.
// Vertical 1080x1920 via the 720x1280 stage scaled 1.5x (Ep30 v2 pattern).
// 2.5D PARALLAX: every beat has a screen-space particle/fog plane drifting
// at a DIFFERENT rate than the camera move (BrainHook demo technique).
// CORRECTIONS (parent, skill deep-study):
//  1. Reconstruction labels (§6/§19.5): the Fornham map + chlorosis diagram
//     (B11) carry an on-screen "ILLUSTRATIVE RECONSTRUCTION" tag —
//     reconstructions never pose as real evidence.
//  2. Rhythm (§14): every beat longer than ~4 s has a mid-beat visual
//     event — a punch on the hero word + a staggered second label — on top
//     of the continuous camera move, particle drift and caption pops.
//  3. Captions vs labels (§12): captions = Montserrat ExtraBold white on
//     dark smoked pill (bottom); graphic/source labels = Source Serif 4
//     Italic on PARCHMENT cards (#E4E0D4, dark-brown text, thin border)
//     at the top — different font, colour, shape and position.
// CAPTIONS KINETIC (Ricky 2026-12-12): word-by-word spring pop, hero words
// 1.28x + amber + glow. Pill widened to 620 (Ep32 weakness: 560 wrapped
// 3-long-word chunks to two lines). RS7: base fontSize 38 in the 720-stage
// = 57px at 1080p.
// TEMUKAN DETIK RUSAKNYA: S10 — the girl names "St Martin's Land" (B9):
// 24f freeze + marker + "THE BREAKING SECOND" label.
// PAYOFF (MEKANISME MENJAWAB): chlorosis (B11, S12-S13).
// LOOP-BACK: B12 returns to the p01 field (p12, same pit/house, empty).
const SB = TOKENS.sentenceBounds; // [[start,end] x14] seconds
const F = (sec) => Math.round(sec * 30);
export const EP33_FRAMES = 1875; // (lastEnd 60.70 + 1.8) * 30 = 1875; ElevenLabs Jay VO 61.04 s, pace ~153 wpm (Charon take was 2156 frames — superseded 2026-12-12)
const TOTAL = EP33_FRAMES;
const FONT = "'Montserrat', Arial, Helvetica, sans-serif";
const SERIF = "'SourceSerif', Georgia, serif";
const FONT_URL = staticFile('fonts/Montserrat-ExtraBold.ttf');
const SERIF_URL = staticFile('fonts/SourceSerif4-Italic.ttf');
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
    <AbsoluteFill style={{overflow: 'hidden', backgroundColor: '#0C1A14'}}>
      <div style={{position: 'absolute', inset: 0, transform: base + extra + pan, transformOrigin: origin}}>{scene}</div>
      <div style={{position: 'absolute', inset: 0}}>{children}</div>
      {fg}
    </AbsoluteFill>
  );
};
// --- 2.5D parallax planes (screen space: drift at a different rate than
// the camera — the parallax claim). All transform-only. ---
// drifting fog wisps: soft horizontal bands, slow lateral drift.
const Fog = ({frame, count = 5, tint = 'rgba(220,235,225,0.10)', speed = 0.35, frozenFrame = null}) => {
  const fr = frozenFrame !== null ? frozenFrame : frame;
  return (
    <div style={{position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', zIndex: 3}}>
      {Array.from({length: count}).map((_, i) => {
        const w = 420 + (i % 3) * 180;
        const h = 34 + (i % 3) * 18;
        const x = ((i * 263 + fr * speed * (1 + (i % 2) * 0.5)) % 900) - 120;
        const y = 180 + ((i * 251) % 950);
        const o = (0.35 + 0.3 * Math.sin(fr / 40 + i * 1.7)) * 1;
        return <div key={i} style={{position: 'absolute', left: 0, top: 0, width: w, height: h, borderRadius: '50%', background: tint, filter: 'blur(14px)', opacity: o, transform: `translate(${x}px, ${y}px)`}} />;
      })}
    </div>
  );
};
// drifting motes: dust / wheat pollen / fireflies, slow fall + sway.
const Motes = ({frame, count = 18, color = 'rgba(245,198,107,0.9)', speed = 0.5, frozenFrame = null}) => {
  const fr = frozenFrame !== null ? frozenFrame : frame;
  return (
    <div style={{position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', zIndex: 3}}>
      {Array.from({length: count}).map((_, i) => {
        const x = ((i * 173 + fr * 0.35 * speed) % 760) - 20 + Math.sin(fr / 12 + i * 2.1) * 8;
        const y = ((i * 211 + fr * (0.25 + (i % 3) * 0.12) * speed) % 1320) - 20;
        const r = 1.6 + (i % 3) * 1.0;
        const o = 0.15 + 0.35 * Math.abs(Math.sin(fr / 14 + i * 1.7));
        return <div key={i} style={{position: 'absolute', left: 0, top: 0, width: r, height: r, borderRadius: '50%', background: color, boxShadow: `0 0 6px ${color}`, opacity: o, transform: `translate(${x}px, ${y}px)`}} />;
      })}
    </div>
  );
};
// rising candle smoke: thin vertical wisps climbing + swaying.
const Smoke = ({frame, count = 8, frozenFrame = null}) => {
  const fr = frozenFrame !== null ? frozenFrame : frame;
  return (
    <div style={{position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', zIndex: 3}}>
      {Array.from({length: count}).map((_, i) => {
        const rise = ((i * 97 + fr * (0.9 + (i % 3) * 0.35)) % 900) - 40;
        const x = 120 + ((i * 89) % 480) + Math.sin(fr / 11 + i * 2.7) * 14;
        const o = (0.10 + 0.22 * Math.abs(Math.sin(fr / 10 + i * 1.3)));
        return <div key={i} style={{position: 'absolute', left: 0, top: 0, width: 5, height: 60 + (i % 3) * 30, borderRadius: 3, background: 'rgba(200,205,200,0.5)', filter: 'blur(4px)', opacity: o, transform: `translate(${x}px, ${1240 - rise}px)`}} />;
      })}
    </div>
  );
};
const Marker = ({frame, atF, left = 360, top = 640}) => {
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
// PARCHMENT LABEL — graphic/source text (§12: deliberately unlike the
// caption pill). Serif italic on parchment, dark-brown text, thin border.
const Label = ({frame, f, children, left, top, color = '#2A2118', size = 24, out = null}) => {
  const sc = 0.6 + 0.4 * ramp(frame, f, 12);
  const op = ramp(frame, f, 6);
  if (op <= 0) return null;
  const o = out === null ? 1 : 1 - ramp(frame, out, 12);
  if (o <= 0) return null;
  return (
    <div style={{position: 'absolute', left, top, zIndex: 6, background: '#E4E0D4', color, fontFamily: SERIF, fontStyle: 'italic', fontWeight: 400, fontSize: size, padding: '8px 16px', borderRadius: 4, border: '1.5px solid rgba(42,33,24,0.85)', boxShadow: '0 2px 10px rgba(0,0,0,0.45)', opacity: op * o, transform: `scale(${sc})`, whiteSpace: 'nowrap', letterSpacing: '0.5px'}}>{children}</div>
  );
};
// RECONSTRUCTION TAG — small, always under the graphic it qualifies (§6).
const ReconTag = ({frame, f, left, top}) => {
  const op = ramp(frame, f, 6);
  if (op <= 0) return null;
  return (
    <div style={{position: 'absolute', left, top, zIndex: 6, background: 'rgba(42,33,24,0.88)', color: '#E4E0D4', fontFamily: SERIF, fontStyle: 'italic', fontSize: 19, padding: '5px 12px', borderRadius: 4, border: '1px solid rgba(228,224,212,0.6)', opacity: op, whiteSpace: 'nowrap', letterSpacing: '0.5px'}}>✦ illustrative reconstruction</div>
  );
};

// ---------- beat boundaries (J-CUT +15f after sentence starts) ----------
// 12 beats over 14 sentences: B6 covers S6+S7, B11 covers S12+S13.
const BS = SB.map((s) => F(s[0]));
const C2 = BS[1] + 15;   // S2 — B1 -> B2
const C3 = BS[2] + 15;   // S3
const C4 = BS[3] + 15;   // S4
const C5 = BS[4] + 15;   // S5
const C6 = BS[5] + 15;   // S6 (B6 = S6+S7)
const C7 = BS[7] + 15;   // S8
const C8 = BS[8] + 15;   // S9
const C9 = BS[9] + 15;   // S10 (breaking second)
const C10 = BS[10] + 15; // S11
const C11 = BS[11] + 15; // S12 (B11 = S12+S13)
const C12 = BS[13] + 15; // S14
const WMARTIN = wordAtS(10, "Martin");
const WCHLOR = wordAtS(12, 'chlorosis');
const fOf = (w, fb) => (w != null ? F(w) : fb);

// B1 HOOK (S1): P1 two green children at the wolf pit, dusk. Camera: slow
// push. Mid-beat event: punch on "green" + fog plane.
const BeatB1 = ({frame}) => {
  const dur = C2;
  const greenF = fOf(wordAtS(1, 'green'), 30);
  return (
    <Stage frame={frame} dur={dur} from={1.0} to={1.06} origin="50% 55%"
      scaleFn={(fr) => punch(fr, greenF, 8, 0.10)}
      scene={<Bg src="ep33/p01.jpg" />}>
      <Fog frame={frame} count={5} speed={0.35} />
      <Motes frame={frame} count={16} speed={0.45} />
      <Label frame={frame} f={-6} left={36} top={120}>A medieval field · harvest time</Label>
      <Grade color="rgba(245,198,107,0.07)" opacity={1} />
    </Stage>
  );
};
// B2 (S2): P2 Woolpit aerial. Camera: lateral slide right.
const BeatB2 = ({frame}) => {
  const start = C2;
  const f = frame - start;
  const dur = C3 - start;
  return (
    <Stage frame={f} dur={dur} from={1.15} to={1.15} origin="50% 50%" panX={-45}
      scene={<Bg src="ep33/p02.jpg" />}>
      <Fog frame={f} count={4} speed={0.3} />
      <Motes frame={f} count={14} speed={0.4} />
      <Label frame={frame} f={-15} left={36} top={120}>Woolpit, Suffolk — named for its wolf traps</Label>
      <Grade color="rgba(245,200,120,0.05)" opacity={1} />
    </Stage>
  );
};
// B3 (S3): P3 siblings close. Camera: slow push on their faces.
const BeatB3 = ({frame}) => {
  const start = C3;
  const f = frame - start;
  const dur = C4 - start;
  const langF = fOf(wordAtS(3, 'language'), 40) - start;
  return (
    <Stage frame={f} dur={dur} from={1.02} to={1.10} origin="50% 40%"
      scaleFn={(fr) => punch(fr, langF, 8, 0.08)}
      scene={<Bg src="ep33/p03.jpg" />}>
      <Motes frame={f} count={12} speed={0.35} />
      <Grade color="rgba(20,60,50,0.10)" opacity={1} />
    </Stage>
  );
};
// B4 (S4): P4 manor at dusk. Camera: slow push toward the door.
const BeatB4 = ({frame}) => {
  const start = C4;
  const f = frame - start;
  const dur = C5 - start;
  const manorF = fOf(wordAtS(4, 'manor'), 40) - start;
  return (
    <Stage frame={f} dur={dur} from={1.0} to={1.05} origin="50% 55%"
      scaleFn={(fr) => punch(fr, manorF, 8, 0.07)}
      scene={<Bg src="ep33/p04.jpg" />}>
      <Fog frame={f} count={4} speed={0.3} />
      <Motes frame={f} count={16} speed={0.4} color="rgba(255,210,122,0.9)" />
      <Label frame={f} f={-15} left={36} top={120}>Sir Richard de Calne’s manor</Label>
      <Grade color="rgba(245,180,90,0.08)" opacity={1} />
    </Stage>
  );
};
// B5 (S5): P5 laden table, children refusing. Camera: slow pull-out.
const BeatB5 = ({frame}) => {
  const start = C5;
  const f = frame - start;
  const dur = C6 - start;
  const refF = fOf(wordAtS(5, 'refused'), 40) - start;
  return (
    <Stage frame={f} dur={dur} from={1.08} to={1.0} origin="50% 50%"
      scaleFn={(fr) => punch(fr, refF, 8, 0.06)}
      scene={<Bg src="ep33/p05.jpg" />}>
      <Smoke frame={f} count={7} />
      <Motes frame={f} count={10} speed={0.3} />
      <Grade color="rgba(245,160,60,0.08)" opacity={1} />
    </Stage>
  );
};
// B6 (S6-S7): P6 broad beans close. Camera: macro push on the bowl.
// Mid-beat event: second punch on "joy" + "BROAD BEANS" label at S7.
const BeatB6 = ({frame}) => {
  const start = C6;
  const f = frame - start;
  const dur = C7 - start;
  const beansF = fOf(wordAtS(6, 'beans'), 30) - start;
  const joyF = fOf(wordAtS(6, 'joy'), 60) - start;
  const s7 = BS[6] - start;
  const scaleAt = (fr) => {
    let s = 1.05 + 0.09 * ramp(fr, 0, dur);
    s *= punch(fr, beansF, 8, 0.08);
    s *= punch(fr, joyF, 8, 0.06);
    return s;
  };
  return (
    <Stage frame={f} dur={dur} from={1.0} to={1.0} origin="50% 65%"
      scaleFn={scaleAt}
      scene={<Bg src="ep33/p06.jpg" />}>
      <Smoke frame={f} count={6} />
      <Label frame={f} f={s7} left={36} top={120}>Broad beans — raw, in the pod</Label>
      <Grade color="rgba(245,170,70,0.07)" opacity={1} />
    </Stage>
  );
};
// B7 (S8): P7 sickly boy on straw bed. Camera: slow push, restrained.
// Small punch on "died" (0.05 — sombre, not celebratory).
const BeatB7 = ({frame}) => {
  const start = C7;
  const f = frame - start;
  const dur = C8 - start;
  const diedF = fOf(wordAtS(8, 'died'), 50) - start;
  return (
    <Stage frame={f} dur={dur} from={1.0} to={1.04} origin="50% 45%"
      scaleFn={(fr) => punch(fr, diedF, 10, 0.05)}
      scene={<Bg src="ep33/p07.jpg" />}>
      <Smoke frame={f} count={6} />
      <Motes frame={f} count={8} speed={0.25} />
      <Grade color="rgba(20,30,60,0.14)" opacity={1} />
    </Stage>
  );
};
// B8 (S9): P8 girl eating bread, green fading. Camera: slow pull-out
// (morning light reveal). Punch on "green".
const BeatB8 = ({frame}) => {
  const start = C8;
  const f = frame - start;
  const dur = C9 - start;
  const greenF = fOf(wordAtS(9, 'green'), 40) - start;
  return (
    <Stage frame={f} dur={dur} from={1.06} to={1.0} origin="50% 50%"
      scaleFn={(fr) => punch(fr, greenF, 8, 0.07)}
      scene={<Bg src="ep33/p08.jpg" />}>
      <Smoke frame={f} count={5} />
      <Motes frame={f} count={12} speed={0.4} color="rgba(255,230,170,0.9)" />
      <Grade color="rgba(245,200,130,0.07)" opacity={1} />
    </Stage>
  );
};
// B9 (S10): P9 twilight-land vision. TEMUKAN DETIK RUSAKNYA — 24f freeze
// at "Martin's" + pulsing marker + "THE BREAKING SECOND" label.
const BeatB9 = ({frame}) => {
  const start = C9;
  const f = frame - start;
  const dur = C10 - start;
  const martinF = fOf(WMARTIN, 90) - start;
  const freezeEnd = martinF + 24;
  const frozen = f >= martinF;
  const scaleAt = (fr) => {
    if (fr < martinF) return 1.0 + 0.10 * ramp(fr, 0, martinF);
    if (fr < freezeEnd) return 1.10;
    return 1.10 + 0.05 * ramp(fr, freezeEnd, dur - freezeEnd);
  };
  return (
    <Stage frame={f} dur={dur} from={1.0} to={1.0} origin="50% 50%"
      scaleFn={scaleAt}
      scene={<Bg src="ep33/p09.jpg" />}>
      <Fog frame={f} count={6} tint="rgba(140,220,170,0.12)" speed={0.45} frozenFrame={frozen ? martinF : null} />
      <Motes frame={f} count={14} speed={0.4} color="rgba(160,230,180,0.9)" frozenFrame={frozen ? martinF : null} />
      <Marker frame={f} atF={martinF} left={360} top={560} />
      <Label frame={f} f={martinF} left={36} top={120} color="#8A2A1E">THE BREAKING SECOND</Label>
      <Label frame={f} f={martinF + 12} left={36} top={180}>“St Martin’s Land” — a land with no sun</Label>
      <Grade color="rgba(30,90,60,0.14)" opacity={1} />
    </Stage>
  );
};
// B10 (S11): P10 two chronicles. Camera: lateral slide left across desk.
// Labels staggered: Newburgh first, Coggeshall at "independently".
const BeatB10 = ({frame}) => {
  const start = C10;
  const f = frame - start;
  const dur = C11 - start;
  const indF = fOf(wordAtS(11, 'independently'), 60) - start;
  return (
    <Stage frame={f} dur={dur} from={1.10} to={1.10} origin="50% 50%" panX={40}
      scene={<Bg src="ep33/p10.jpg" />}>
      <Smoke frame={f} count={6} />
      <Motes frame={f} count={10} speed={0.3} />
      <Label frame={f} f={-15} left={36} top={120}>William of Newburgh · c. 1189</Label>
      <Label frame={f} f={indF} left={36} top={180}>Ralph of Coggeshall · 1220s</Label>
      <Grade color="rgba(245,190,110,0.07)" opacity={1} />
    </Stage>
  );
};
// B11 (S12-S13): P11 map + chlorosis diagram. PAYOFF. Camera: slow push
// on the desk. Labels staggered: map at S12 "Fornham", diagram at S13
// "chlorosis"; the RECONSTRUCTION tag qualifies both graphics (§6/§19.5).
const BeatB11 = ({frame}) => {
  const start = C11;
  const f = frame - start;
  const dur = C12 - start;
  const chlorF = fOf(WCHLOR, 60) - start;
  const s13 = BS[12] - start;
  return (
    <Stage frame={f} dur={dur} from={1.0} to={1.08} origin="50% 70%"
      scaleFn={(fr) => punch(fr, chlorF, 8, 0.08)}
      scene={<Bg src="ep33/p11.jpg" />}>
      <Smoke frame={f} count={5} />
      <Motes frame={f} count={10} speed={0.3} />
      <Label frame={f} f={-15} left={36} top={120}>Fornham St Martin — two miles away</Label>
      <Label frame={f} f={s13} left={36} top={180}>Chlorosis — “green sickness”</Label>
      <ReconTag frame={f} f={-15} left={36} top={1040} />
      <Grade color="rgba(245,190,110,0.06)" opacity={1} />
    </Stage>
  );
};
// B12 (S14): P12 empty field, loop-back. Camera: pull-back 1.06→1.00,
// then slow push mirroring B1. Closing question label.
const BeatB12 = ({frame}) => {
  const start = C12;
  const f = frame - start;
  const dur = TOTAL - start;
  const s14 = BS[13] - start;
  const scaleAt = (fr) => {
    if (fr < s14) return interpolate(fr, [0, s14], [1.06, 1.0], clamp);
    return interpolate(fr, [s14, dur], [1.0, 1.05], clamp);
  };
  return (
    <Stage frame={f} dur={dur} from={1.0} to={1.0} origin="50% 55%"
      scaleFn={scaleAt}
      scene={<Bg src="ep33/p12.jpg" />}>
      <Fog frame={f} count={5} speed={0.35} />
      <Motes frame={f} count={14} speed={0.4} />
      <Label frame={f} f={-15} left={36} top={120}>What do you think they were?</Label>
      <Grade color="rgba(245,198,107,0.07)" opacity={1} />
    </Stage>
  );
};

// ---------- captions KINETIC (Ep30 v2 system): word spring pop, hero
// 1.28x + amber + glow while spoken, pill lifts 6px on hero. RS7: base
// fontSize 38 in the 720-stage = 57px at 1080p. Pill widened to 620
// (Ep32 fix: 560 wrapped 3-long-word chunks to two lines).
const normWord = (s) => s.toLowerCase().replace(/[^a-z0-9']/g, '');
const HERO_STYLE = {
  green: {color: '#F5C66B', textShadow: '0 0 12px rgba(245,198,107,0.8)'},
  wolf: {color: '#F5C66B', textShadow: '0 0 12px rgba(245,198,107,0.8)'},
  language: {color: '#F5C66B', textShadow: '0 0 12px rgba(245,198,107,0.8)'},
  manor: {color: '#F5C66B', textShadow: '0 0 12px rgba(245,198,107,0.8)'},
  refused: {color: '#F5C66B', textShadow: '0 0 12px rgba(245,198,107,0.8)'},
  beans: {color: '#F5C66B', textShadow: '0 0 12px rgba(245,198,107,0.8)'},
  all: {color: '#F5C66B', textShadow: '0 0 12px rgba(245,198,107,0.8)'},
  died: {color: '#F5C66B', textShadow: '0 0 12px rgba(245,198,107,0.8)'},
  joy: {color: '#F5C66B', textShadow: '0 0 12px rgba(245,198,107,0.8)'},
  martin: {color: '#F5C66B', textShadow: '0 0 12px rgba(245,198,107,0.8)'},
  independently: {color: '#F5C66B', textShadow: '0 0 12px rgba(245,198,107,0.8)'},
  chlorosis: {color: '#F5C66B', textShadow: '0 0 12px rgba(245,198,107,0.8)'},
  starvation: {color: '#F5C66B', textShadow: '0 0 12px rgba(245,198,107,0.8)'},
  think: {color: '#F5C66B', textShadow: '0 0 12px rgba(245,198,107,0.8)'},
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
      <div style={{fontFamily: FONT, fontWeight: 800, fontSize: 38, color: '#ffffff', textAlign: 'center', padding: '7px 16px', backgroundColor: 'rgba(28,28,32,0.58)', borderRadius: 12, boxShadow: '0 2px 12px rgba(0,0,0,0.45)', maxWidth: 620, transform: `scale(${0.92 + 0.08 * Math.min(1, p)}) translateY(${heroNow ? -6 : 0}px)`, opacity}}>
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

export const GreenChildren = () => {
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
  else beat = <BeatB12 frame={frame} />;
  return (
    <AbsoluteFill style={{backgroundColor: '#000'}}>
      <style>{`@font-face { font-family: 'Montserrat'; src: url(${FONT_URL}) format('truetype'); font-weight: 800; font-style: normal; font-display: swap; }
@font-face { font-family: 'SourceSerif'; src: url(${SERIF_URL}) format('truetype'); font-weight: 400; font-style: italic; font-display: swap; }`}</style>
      <div style={{position: 'absolute', width: 720, height: 1280, transform: 'scale(1.5)', transformOrigin: 'top left'}}>
        {beat}
        <Grain frame={frame} />
        <Captions />
      </div>
      <Audio src={staticFile('sfx-ep33/mix-final.wav')} volume={1} />
    </AbsoluteFill>
  );
};
