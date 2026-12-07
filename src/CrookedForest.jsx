import React, {useMemo} from 'react';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame, interpolate, spring} from 'remotion';
import TOKENS from './tokens-ep21.json';

// EP21 — CROOKED FOREST (grow-a-bend process ladder). Grammar (DEMO-GAYA3D-PLAN.md):
// bent-trunk macro plates, row-uniformity plate, tree-ring cross-section
// as the hero mechanism shot, scale reveal (a person standing beside a
// 15 m J-bent trunk in plate-row — the 1-3 m sideways bend read against
// a human), grade shift warm amber morning -> cold snow pale -> grey
// tank mist -> warm dusk, loop-back final frame = frame 1 framing
// (B9 ends on plate-bend at B1's exact frame-0 scale/origin).
// LOOK: gaya-3D grammar standard look (forest-floor amber/mist) —
// Ep20's BATHYMETRIC card satisfied the card rule for this window.
// Beat boundaries derive from the shipped whisper tokens
// (TOKENS.sentenceBounds), never hand-shifted.
// Camera modes per beat: B1 push-in fast | B2 lateral pan | B3
// pull-back fast | B4 dive/selam | B5 push-in slow | B6 orbit-arc |
// B7 macro locked | B8 pull-back slow | B9 macro locked (settle to
// frame-1 framing). 8 distinct modes, no two consecutive beats share
// mode + speed class. Camera follows the VO: on every keyword the
// camera is already on the spoken subject.
// Lighting passport: low warm amber sun from the LEFT in the morning
// beats; cold pale light in the snow beat; grey overcast in the tank
// beat; warm dusk in the payoff. Vector elements take a warm amber rim
// from the left + teal-navy shadow (#0A1E2A). keyColor #F5A623.
const SB = TOKENS.sentenceBounds; // [[start,end] x13] seconds
const F = (sec) => Math.round(sec * 30);
export const EP21_FRAMES = F(SB[SB.length - 1][1] + 0.9);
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
// raw whisper words normalise numbers to digits ("forty" -> "40").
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
  <AbsoluteFill style={{overflow: 'hidden', backgroundColor: '#0A1E2A'}}>
    <div style={{position: 'absolute', inset: 0, transform: camT(frame, dur, from, to, panX, panY, panYFrom), transformOrigin: origin}}>{scene}</div>
    <div style={{position: 'absolute', inset: 0}}>{children}</div>
    {fg}
  </AbsoluteFill>
);
// drifting amber-lit motes (the forest motion carrier — mist + pollen)
const Mist = ({frame, count = 20, speed = 0.5}) => (
  <div style={{position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', zIndex: 3}}>
    {Array.from({length: count}).map((_, i) => {
      const x = ((i * 173 + frame * 0.35 * speed) % 760) - 20;
      const y = ((i * 211 + frame * (0.25 + (i % 3) * 0.12) * speed) % 1320) - 20;
      const r = 1.6 + (i % 3) * 1.0;
      const o = 0.15 + 0.35 * Math.abs(Math.sin(frame / 14 + i * 1.7));
      return <div key={i} style={{position: 'absolute', left: x, top: y, width: r, height: r, borderRadius: '50%', background: 'rgba(245,200,130,0.9)', boxShadow: '0 0 6px rgba(245,166,35,0.7)', opacity: o}} />;
    })}
  </div>
);
// falling snow (B5 — the stillness beat keeps moving through the snow)
const Snowfall = ({frame, count = 34, speed = 1.0}) => (
  <div style={{position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', zIndex: 3}}>
    {Array.from({length: count}).map((_, i) => {
      const x = ((i * 197 + frame * 0.55 * speed + Math.sin(frame / 20 + i) * 14) % 760) - 20;
      const y = ((i * 263 + frame * (1.6 + (i % 4) * 0.5) * speed) % 1320) - 20;
      const r = 2.0 + (i % 3) * 1.4;
      const o = 0.35 + 0.45 * Math.abs(Math.sin(frame / 10 + i * 2.1));
      return <div key={i} style={{position: 'absolute', left: x, top: y, width: r, height: r, borderRadius: '50%', background: 'rgba(255,255,255,0.95)', boxShadow: '0 0 6px rgba(255,255,255,0.6)', opacity: o}} />;
    })}
  </div>
);
// drifting grey smoke (B6 — tank beat)
const Smoke = ({frame, count = 16, speed = 0.4}) => (
  <div style={{position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', zIndex: 3}}>
    {Array.from({length: count}).map((_, i) => {
      const x = ((i * 229 + frame * 0.5 * speed) % 780) - 30;
      const y = ((i * 173 + frame * (0.2 + (i % 3) * 0.1) * speed) % 1320) - 20;
      const r = 14 + (i % 4) * 10;
      const o = 0.05 + 0.06 * Math.abs(Math.sin(frame / 16 + i * 1.3));
      return <div key={i} style={{position: 'absolute', left: x, top: y, width: r, height: r, borderRadius: '50%', background: 'rgba(180,190,195,0.9)', opacity: o}} />;
    })}
  </div>
);
const Grain = ({frame}) => (
  <div style={{position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', zIndex: 8, opacity: 0.5}}>
    {Array.from({length: 420}).map((_, i) => {
      const x = ((i * 373 + frame * 197) % 733) - 6;
      const y = ((i * 619 + frame * 311) % 1293) - 6;
      const dark = (i + frame) % 2 === 0;
      return <div key={i} style={{position: 'absolute', left: x, top: y, width: 2.4, height: 2.4, background: dark ? 'rgba(0,0,0,0.16)' : 'rgba(255,255,255,0.12)'}} />;
    })}
  </div>
);
const Grade = ({color, opacity}) => (
  <div style={{position: 'absolute', inset: 0, background: color, opacity, zIndex: 2, pointerEvents: 'none'}} />
);
const Chip = ({frame, f, children, left, top, color = '#F5A623', out = null}) => {
  const p = pop(frame, f, 12);
  if (p <= 0) return null;
  const o = out === null ? 1 : 1 - ramp(frame, out, 12);
  if (o <= 0) return null;
  return (
    <div style={{position: 'absolute', left, top, zIndex: 6, background: 'rgba(6,18,31,0.93)', color, fontFamily: FONT, fontWeight: 800, fontSize: 25, padding: '9px 17px', borderRadius: 10, border: '2px solid rgba(87,199,212,0.75)', opacity: Math.min(1, p) * o, transform: `scale(${0.6 + 0.4 * p})`, whiteSpace: 'nowrap'}}>{children}</div>
  );
};
const CenterChip = ({frame, f, children, top = 150}) => {
  const p = pop(frame, f, 12);
  if (p <= 0) return null;
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top, display: 'flex', justifyContent: 'center', zIndex: 6, pointerEvents: 'none'}}>
      <div style={{background: 'rgba(6,18,31,0.93)', color: '#F5A623', fontFamily: FONT, fontWeight: 800, fontSize: 23, padding: '10px 18px', borderRadius: 10, border: '2px solid rgba(87,199,212,0.75)', opacity: Math.min(1, p), transform: `scale(${0.6 + 0.4 * p})`, textAlign: 'center', maxWidth: 600, lineHeight: 1.35}}>{children}</div>
    </div>
  );
};
// fail stamp (theory tests B5/B6): red-bordered, slightly rotated, pops at the rebuttal
const Stamp = ({frame, f, children, left, top}) => {
  const p = pop(frame, f, 12);
  if (p <= 0) return null;
  return (
    <div style={{position: 'absolute', left, top, zIndex: 6, background: 'rgba(20,8,6,0.88)', color: '#FF6B5E', fontFamily: FONT, fontWeight: 800, fontSize: 24, padding: '9px 16px', borderRadius: 8, border: '3px solid rgba(255,107,94,0.9)', opacity: Math.min(1, p), transform: `scale(${0.6 + 0.4 * p}) rotate(-5deg)`, whiteSpace: 'nowrap'}}>{children}</div>
  );
};
// ---------- beat boundaries from sentence starts ----------
const BS = SB.map((s) => F(s[0])); // start frame of each sentence
const TOTAL = EP21_FRAMES;
const WSIDEWAYS = wordAtS(1, 'sideways');   // S1 hook word
const WPOLAND = wordAtS(2, 'Poland');       // S2 place
const WFOUR = wordAtS(2, 'four');           // S2 number
const WNORTH = wordAtS(3, 'north');         // S3 direction
const WFIFTEEN = wordAtS(4, 'fifteen');     // S4 height
const WSTRAIGHT5 = wordAtS(5, 'straight');  // S5 contrast
const WSEVEN = wordAtS(6, 'seven');         // S6 ring band
const WSNOW = wordAtS(7, 'Snow');           // S7 theory 1
const WEVERY = wordAtS(7, 'every');         // S7 rebuttal
const WTANKS = wordAtS(8, 'Tanks');         // S8 theory 2
const WCHAOS = wordAtS(8, 'chaos');         // S8 rebuttal
const WPURPOSE = wordAtS(9, 'purpose');     // S9 re-hook
const WDOWN = wordAtS(10, 'down');          // S10 step
const WBOW = wordAtS(10, 'bow');            // S10 mechanism
const WSHIPS = wordAtS(11, 'ships');        // S11 uses
const WSTRONGER = wordAtS(11, 'stronger');  // S11 comparison
const WRECORDS = wordAtS(12, 'records');    // S12 payoff
const WSHIPS13 = wordAtS(13, 'ships');      // S13 binary question
const WGROWING = wordAtS(13, 'growing');    // S13 bell accent
const fOf = (w, fb) => (w != null ? F(w) : fb);

// ---------- B1 HOOK (S1-S2): plate-bend macro close-up. Frame 1 = the
// J-curved trunk base filling the frame, amber morning light, mist
// drifting. The impossible detail is SHOWN in frame 1, not faded in.
// Camera: PUSH-IN FAST onto the bend.
const BeatB1 = ({frame}) => {
  const dur = BS[2];
  const sideF = fOf(WSIDEWAYS, 40);
  const polF = fOf(WPOLAND, dur - 60);
  const fourF = fOf(WFOUR, dur - 20);
  return (
    <Stage frame={frame} dur={dur} from={1.30} to={1.55} origin="30% 70%"
      scene={<Bg src="bgimg-ep21/plate-bend.jpg" />}>
      <Mist frame={frame} count={20} speed={0.5} />
      {/* hook chip f=-6: the spring is already partway at frame 0, so the
          hook text is visible in the FIRST frame (f=0 would render null
          at frame 0 — spring(0) = 0) */}
      <Chip frame={frame} f={-6} left={36} top={140}>THEY ALL BEND THE SAME WAY</Chip>
      <Chip frame={frame} f={polF} left={36} top={200} color="#9FE8C9">KRZYWY LAS, POLAND</Chip>
      <Chip frame={frame} f={fourF} left={36} top={260} color="#9FE8C9">400 PINE TREES</Chip>
      <Grade color="rgba(245,166,35,0.10)" opacity={1 - ramp(frame, dur * 0.6, dur * 0.4)} />
    </Stage>
  );
};

// ---------- B2 UNIFORMITY (S3-S4): plate-row. The row of identical
// bent pines receding into mist; the small human figure in the plate
// is the scale reveal (the 1-3 m sideways bend read against a person).
// Camera: LATERAL PAN at constant scale.
const BeatB2 = ({frame}) => {
  const start = BS[2];
  const f = frame - start;
  const dur = BS[4] - start;
  const northF = fOf(WNORTH, 10) - start;
  const fifteenF = fOf(WFIFTEEN, dur - 30) - start;
  return (
    <Stage frame={f} dur={dur} from={1.22} to={1.22} origin="50% 50%" panX={90}
      scene={<Bg src="bgimg-ep21/plate-row.jpg" />}>
      <Mist frame={f} count={22} speed={0.55} />
      <Chip frame={f} f={northF} left={36} top={140}>90° NORTH</Chip>
      <Chip frame={f} f={northF + 18} left={36} top={200} color="#9FE8C9">1–3 M SIDEWAYS</Chip>
      <Chip frame={f} f={fifteenF} left={36} top={260} color="#9FE8C9">15 M TALL</Chip>
      <Grade color="rgba(245,166,35,0.08)" opacity={1} />
    </Stage>
  );
};

// ---------- B3 CONTRAST (S5): plate-straight. Straight pines all
// around; the bent clearing glows in the distance. Camera: PULL-BACK
// FAST (the grove revealed as a small patch inside straight forest).
const BeatB3 = ({frame}) => {
  const start = BS[4];
  const f = frame - start;
  const dur = BS[5] - start;
  const stF = fOf(WSTRAIGHT5, 10) - start;
  return (
    <Stage frame={f} dur={dur} from={1.50} to={1.05} origin="50% 40%"
      scene={<Bg src="bgimg-ep21/plate-straight.jpg" />}>
      <Mist frame={f} count={18} speed={0.45} />
      <Chip frame={f} f={stF} left={36} top={140}>PERFECTLY STRAIGHT</Chip>
      <Grade color="rgba(245,166,35,0.06)" opacity={1} />
    </Stage>
  );
};

// ---------- B4 RINGS (S6): plate-rings (hero cross-section). The trunk
// cross-section with the amber 7-10-year band glowing; a pulse ring
// expands from the band on "seven". Camera: DIVE into the rings.
const BeatB4 = ({frame}) => {
  const start = BS[5];
  const f = frame - start;
  const dur = BS[6] - start;
  const sevenF = fOf(WSEVEN, 10) - start;
  const pulse = ramp(f, sevenF, 26);
  return (
    <Stage frame={f} dur={dur} from={1.15} to={1.42} origin="50% 20%" panYFrom={40} panY={-40}
      scene={<Bg src="bgimg-ep21/plate-rings.jpg" />}>
      {/* pulse ring on the amber band (plate disc centre ~360,250 r~100 at 720x1280) */}
      {pulse > 0 && (
        <div style={{position: 'absolute', left: 360 - 110 * pulse, top: 250 - 110 * pulse, width: 220 * pulse, height: 220 * pulse, borderRadius: '50%', border: '3px solid rgba(245,166,35,0.9)', zIndex: 3, pointerEvents: 'none', opacity: Math.max(0, 0.85 - pulse * 0.6)}} />
      )}
      <Chip frame={f} f={sevenF} left={36} top={140}>7–10 YEARS OLD</Chip>
      <Chip frame={f} f={sevenF + 18} left={36} top={200} color="#9FE8C9">TREE RINGS</Chip>
      <Grade color="rgba(245,166,35,0.05)" opacity={1} />
    </Stage>
  );
};

// ---------- B5 SNOW TEST (S7): plate-snow. A sapling pressed flat
// under snow; the snow keeps falling (the deliberate stillness beat —
// the sapling is still, the environment moves). Camera: PUSH-IN SLOW.
const BeatB5 = ({frame}) => {
  const start = BS[6];
  const f = frame - start;
  const dur = BS[7] - start;
  const snowF = fOf(WSNOW, 8) - start;
  const everyF = fOf(WEVERY, dur - 40) - start;
  const stampF = Math.max(everyF + 10, dur - 14);
  return (
    <Stage frame={f} dur={dur} from={1.08} to={1.30} origin="50% 75%"
      scene={<Bg src="bgimg-ep21/plate-snow.jpg" />}>
      <Snowfall frame={f} count={34} speed={1.0} />
      <Chip frame={f} f={snowF} left={36} top={140}>SNOW?</Chip>
      <Chip frame={f} f={everyF} left={36} top={200} color="#9FE8C9">FALLS ON EVERY TREE</Chip>
      <Stamp frame={f} f={stampF} left={36} top={270}>FAILS THE TEST ✗</Stamp>
      <Grade color="rgba(160,200,230,0.12)" opacity={1} />
    </Stage>
  );
};

// ---------- B6 TANKS TEST (S8): plate-tank. Tank tracks through
// saplings bent at random angles — chaos, not identical curves.
// Camera: ORBIT-ARC (sweep across the wreckage).
const BeatB6 = ({frame}) => {
  const start = BS[7];
  const f = frame - start;
  const dur = BS[8] - start;
  const tankF = fOf(WTANKS, 8) - start;
  const chaosF = fOf(WCHAOS, dur - 40) - start;
  const stampF = Math.max(chaosF + 10, dur - 14);
  return (
    <Stage frame={f} dur={dur} from={1.25} to={1.25} origin="50% 50%" panX={-70} panY={30}
      scene={<Bg src="bgimg-ep21/plate-tank.jpg" />}>
      <Smoke frame={f} count={16} speed={0.4} />
      <Chip frame={f} f={tankF} left={36} top={140}>TANKS?</Chip>
      <Chip frame={f} f={chaosF} left={36} top={200} color="#9FE8C9">LEAVE CHAOS</Chip>
      <Stamp frame={f} f={stampF} left={36} top={270}>NOT IDENTICAL ✗</Stamp>
      <Grade color="rgba(120,130,135,0.14)" opacity={1} />
    </Stage>
  );
};

// ---------- B7 HOW-IT-WORKS (S9-S10): plate-hands. REMOVED 2026-12-07:
// the SaplingRig vector sapling was deleted after the still QC — on the
// f1200 still it read pasted-on (thin brown stem + green tuft floating
// over the plate's own stakes/rope at centre-bottom, crossing the caption
// pill), because its position never matched the plate's real sapling on
// the right. The photorealistic plate already shows the whole mechanism
// (hands + rope + stakes + bent sapling); the step chips (BENT ON
// PURPOSE / HOLD IT DOWN / WOOD SETS LIKE A BOW) + Mist carry the beat.
// Camera: MACRO LOCKED (motion inside the scene: Mist + chip pops).
const BeatB7 = ({frame}) => {
  const start = BS[8];
  const f = frame - start;
  const dur = BS[10] - start;
  const purF = fOf(WPURPOSE, 10) - start;
  const downF = fOf(WDOWN, 10) - start;
  const bowF = fOf(WBOW, dur - 30) - start;
  return (
    <Stage frame={f} dur={dur} from={1.18} to={1.18} origin="50% 60%"
      scene={<Bg src="bgimg-ep21/plate-hands.jpg" />}>
      <Mist frame={f} count={14} speed={0.4} />
      <Chip frame={f} f={purF} left={36} top={140}>BENT ON PURPOSE</Chip>
      <Chip frame={f} f={downF} left={36} top={200} color="#9FE8C9">HOLD IT DOWN</Chip>
      <Chip frame={f} f={bowF} left={36} top={260} color="#9FE8C9">WOOD SETS LIKE A BOW</Chip>
      <Grade color="rgba(245,166,35,0.10)" opacity={1} />
    </Stage>
  );
};

// ---------- B8 WHY + PAYOFF (S11-S12): plate-grove at dusk. The whole
// grove, then the record that war erased. Camera: PULL-BACK SLOW.
const BeatB8 = ({frame}) => {
  const start = BS[10];
  const f = frame - start;
  const dur = BS[12] - start;
  const shipsF = fOf(WSHIPS, 10) - start;
  const strongF = fOf(WSTRONGER, dur - 60) - start;
  const recF = fOf(WRECORDS, dur - 20) - start;
  return (
    <Stage frame={f} dur={dur} from={1.35} to={1.10} origin="50% 50%"
      scene={<Bg src="bgimg-ep21/plate-grove.jpg" />}>
      <Mist frame={f} count={22} speed={0.5} />
      <Chip frame={f} f={shipsF} left={36} top={140}>SHIPS AND CHAIRS</Chip>
      <Chip frame={f} f={strongF} left={36} top={200} color="#9FE8C9">STRONGER THAN CUT</Chip>
      <Chip frame={f} f={recF} left={36} top={260} color="#9FE8C9">RECORDS VANISHED</Chip>
      <Grade color="rgba(245,166,35,0.12)" opacity={1} />
    </Stage>
  );
};

// ---------- B9 CLOSING QUESTION (S13): plate-bend again, settling to
// frame-1's EXACT framing (scale 1.30, origin 30% 70%) — the loop-back.
// Camera: MACRO LOCKED settle.
const BeatB9 = ({frame}) => {
  const start = BS[12];
  const f = frame - start;
  const dur = TOTAL - start;
  const qF = fOf(WSHIPS13, 8) - start;
  return (
    <Stage frame={f} dur={dur} from={1.10} to={1.30} origin="30% 70%"
      scene={<Bg src="bgimg-ep21/plate-bend.jpg" />}>
      <Mist frame={f} count={20} speed={0.5} />
      <CenterChip frame={f} f={qF} top={150}>SHIPS OR CHAIRS?</CenterChip>
      <Grade color="rgba(245,166,35,0.10)" opacity={1} />
    </Stage>
  );
};

// ---------- captions: ONE system (Ricky 2026-12-05 final spec) —
// copied verbatim from Baikal.jsx: Montserrat ExtraBold 34px, dark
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

export const CrookedForest = () => {
  const frame = useCurrentFrame();
  let beat = null;
  if (frame < BS[2]) beat = <BeatB1 frame={frame} />;
  else if (frame < BS[4]) beat = <BeatB2 frame={frame} />;
  else if (frame < BS[5]) beat = <BeatB3 frame={frame} />;
  else if (frame < BS[6]) beat = <BeatB4 frame={frame} />;
  else if (frame < BS[7]) beat = <BeatB5 frame={frame} />;
  else if (frame < BS[8]) beat = <BeatB6 frame={frame} />;
  else if (frame < BS[10]) beat = <BeatB7 frame={frame} />;
  else if (frame < BS[12]) beat = <BeatB8 frame={frame} />;
  else beat = <BeatB9 frame={frame} />;
  return (
    <AbsoluteFill style={{backgroundColor: '#000'}}>
      <style>{`@font-face { font-family: 'Montserrat'; src: url(${FONT_URL}) format('truetype'); font-weight: 800; font-style: normal; font-display: swap; }`}</style>
      <div style={{position: 'absolute', width: 720, height: 1280, transform: 'scale(1.5)', transformOrigin: 'top left'}}>
        {beat}
        <Grain frame={frame} />
        <Captions />
      </div>
      <Audio src={staticFile('voice-ep21/mix-final.wav')} volume={1} />
    </AbsoluteFill>
  );
};
