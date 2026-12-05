import React from 'react';
import {AbsoluteFill, Sequence, Audio, staticFile, useCurrentFrame, interpolate, spring, Easing} from 'remotion';
import {PersonV2} from './PersonV2';
import TOKENS from './tokens.json';

// EP15 — CENTENNIAL LIGHT BULB (bank topik #12, standard slot, hybrid
// mystery + "how it works"). Hypothesis: a "how it works" cross-section
// hero shot (cutaway: thick carbon filament vs a modern tungsten bulb) +
// a debunk-with-a-twist payoff (it survives because it was almost never
// switched off — not because of a secret) beats the channel median on
// stayed-to-watch % and average % viewed. FACT DISCIPLINE: the bulb has
// NOT burned literally non-stop — it has gone dark a handful of times
// (moves 1906 + 1976, ~1 week off 1937, power failure 2013); the script
// says "almost never turned off", never "never turned off". The exact
// filament recipe being unknown is a fact ("secret process").
// Style: 2D STORYBOOK (Ricky 2026-12-03) — AI-painted backgrounds per
// scene, flat vector storybook characters ACTING on top (1901 firefighter
// + Lantern Explorer mascot), hard cuts, VARIED camera direction per shot
// (never two same moves in a row), cross-section hero (S4A), year counter
// 1901->2025 (S1A), wattage counter 60->4 (S4B), "1,000,000+ HOURS"
// closing frame (S6B, loop rhyme with S1A framing).
// Captions: Montserrat ExtraBold, YELLOW highlight, timed from
// faster-whisper word timestamps (tokens.json, 51 chunks, 150 words).
// VO: Gemini TTS per full sentence (Charon) + atempo 1.15 + clarity chain
// (highpass 70 -> +3dB @4kHz -> light compression -> loudnorm -14 LUFS),
// single encode to mp3 192k/48kHz. Section frames = ceil(mp3 s x 30) + 8:
// s1 8.880s->275, s2 9.090s->281, s3 12.230s->375, s4 9.470s->293,
// s5 7.690s->239, s6 10.040s->310. Total 1773f = 59.1 s.
// v4 (2026-12-04 night): character-population + 2D-system production
// method (Ricky 20:12 + 21:57) — PersonV2 walk rebuilt as a τ-table
// (dual-lobe knee, pelvis bob 2×, elbow lag 0.05τ, cadence 110 spm =
// 33 f/cycle, left leg at τ+0.5); S2A gains a vector crew extra who
// points at the bulb on the screw-in beat; S3B is a two-man escort crew
// with cadence-matched translation (5.38 px/f, halt on the cord-cut
// beat); S6A Explorer speaks on phrase beats (face-kit `speak` prop);
// generator preset cards (idle/settle/strike) + named FX recipes with
// 3-step ramps + deterministic seeds. Locomotion QC: stance 0.62,
// knee peak τ≈0.73, loop closure exact; NO foot-lock IK in the rig —
// skate minimized by matched translation (see PersonV2 header note).
export const SECTIONS = [
  {audio: 's1.mp3', dur: 275, offsetMs: 0, text: 'This light bulb has been burning since 1901. A hundred and twenty-four years — longer than anyone alive today.'},
  {audio: 's2.mp3', dur: 281, offsetMs: 8830, text: 'It hangs in a fire station in Livermore, California. Donated in 1901, it has moved house four times.'},
  {audio: 's3.mp3', dur: 375, offsetMs: 17990, text: 'In a hundred and twenty-four years, it has gone dark only a handful of times. When it moved in 1976, it got a fire-truck escort — they cut the cord rather than risk unscrewing it.'},
  {audio: 's4.mp3', dur: 293, offsetMs: 30170, text: 'Look inside. A thick carbon filament — not the thin tungsten in your bulbs. Sixty watts at the start… now just four.'},
  {audio: 's5.mp3', dur: 239, offsetMs: 39590, text: 'Every flip heats, cools, and cracks the filament a little. This bulb was almost never switched off — so it never got the chance to break.'},
  {audio: 's6.mp3', dur: 310, offsetMs: 47230, text: 'So the bulb that never dies mostly just… never got turned off. But one thing has no answer: the exact recipe of its filament is a secret — lost with the company that made it.'},
];
const STARTS = [];
{
  let a = 0;
  for (const s of SECTIONS) { STARTS.push(a); a += s.dur; }
}
export const TOTAL_FRAMES = SECTIONS.reduce((a, s) => a + s.dur, 0);
const FONT = "'Montserrat', Arial, Helvetica, sans-serif";
const FONT_URL = staticFile('fonts/Montserrat-ExtraBold.ttf');
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'};
const easeInOut = Easing.inOut(Easing.cubic);
const easeOut = Easing.out(Easing.cubic);
const pop = (frame, start, damping = 11) => spring({frame: frame - start, fps: 30, config: {damping, stiffness: 170, mass: 0.7}});
const ramp = (frame, at, len = 12) => {
  const t = Math.min(1, Math.max(0, (frame - at) / len));
  return t * t * (3 - 2 * t);
};
const exprSeq = (frame, stops, len = 12) => {
  let prev = stops[0][1];
  let cur = stops[0][1];
  let t = 1;
  for (let i = 1; i < stops.length; i++) {
    if (frame >= stops[i][0]) { prev = stops[i - 1][1]; cur = stops[i][1]; t = ramp(frame, stops[i][0], len); }
  }
  return {expr: cur, prevExpr: prev, exprT: t};
};

// ---------- generator preset cards (2d-animation-system Ch.4) ----------
// Named reusable motion cards; the card is the unit of reuse.
// idle/breath: chest breath + head sway at half the breath frequency
// (the blink schedule lives in the rig).
const presetIdle = (frame, phase = 0) => ({
  breath: Math.sin((frame + phase * 13) / 16.5),
  sway: Math.sin(frame / 13 + phase) * 1.3,
});
// settle: decaying overshoot that lands an acting beat — the `pop` spring
// helper above IS this card.
const presetSettle = pop;
// strike: hitstop freeze (2 f) + flash on the impact frame (cord cut).
const presetStrike = (frame, at) => ({
  frozen: frame >= at && frame < at + 2,
  flash: frame >= at && frame < at + 8 ? interpolate(frame, [at, at + 8], [0.3, 0], clamp) : 0,
});

// ---------- FX recipes (2d-animation-system Ch.5) ----------
// One named recipe per effect: 3-step color ramp (dark → mid → bright) +
// deterministic seed — frame N of a recipe is always identical.
const FX = {
  bulbGlow: {ramp: ['#7a4a00', '#ffb300', '#ffe9a8'], seed: 7},
  dustMotes: {ramp: ['#8a6a42', '#c9a227', '#ffd76a'], seed: 173},
  switchSpark: {ramp: ['#ff5a3c', '#ffb300', '#fff3c4'], seed: 3},
};
const hexA = (hex, a) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};

// camera: scale + pan, eased; origin picks the pivot (tilt via origin)
const camT = (frame, dur, from, to, panX = 0, panY = 0, depth = 1) => {
  const s = interpolate(frame, [0, dur], [1 + (from - 1) * depth, 1 + (to - 1) * depth], {...clamp, easing: easeInOut});
  const tx = interpolate(frame, [0, dur], [0, panX * depth], {...clamp, easing: easeInOut});
  const ty = interpolate(frame, [0, dur], [0, panY * depth], {...clamp, easing: easeInOut});
  return `scale(${s}) translate(${tx}px, ${ty}px)`;
};
const Stage = ({frame, dur, from = 1.05, to = 1.15, origin = '50% 45%', panX = 0, panY = 0, bg = '#101c22', scene, children}) => (
  <AbsoluteFill style={{overflow: 'hidden', backgroundColor: bg}}>
    <div style={{position: 'absolute', inset: 0, transform: camT(frame, dur, from, to, panX, panY, 1), transformOrigin: origin}}>{scene}</div>
    <div style={{position: 'absolute', inset: 0, transform: camT(frame, dur, from, to, panX, panY, 0.45), transformOrigin: origin}}>{children}</div>
  </AbsoluteFill>
);
// AI-painted background, full-bleed 720x1280
const BgImg = ({src, opacity = 1, left = 0, top = 0}) => (
  <img src={staticFile(src)} alt="" style={{position: 'absolute', left, top, width: 720, height: 1280, objectFit: 'cover', opacity}} />
);
// bulb glow flicker (micro-event) — FX recipe `bulbGlow`, 3-step ramp.
// Bulb centre in stage coords.
const Flicker = ({frame, x = 337, y = 350, r = 200, slow = false}) => {
  const o = slow
    ? 0.26 + 0.04 * Math.sin(frame / 30)
    : 0.10 + 0.06 * Math.sin(frame / 4.3) + 0.03 * Math.sin(frame / 2.1);
  return <div style={{position: 'absolute', left: x - r, top: y - r, width: r * 2, height: r * 2, borderRadius: '50%', background: `radial-gradient(circle, ${hexA(FX.bulbGlow.ramp[2], 0.55)} 0%, ${hexA(FX.bulbGlow.ramp[2], 0)} 70%)`, opacity: o, pointerEvents: 'none', zIndex: 2}} />;
};
// drifting light motes / dust (micro-event) — FX recipe `dustMotes`.
// Placement is a deterministic function of the index (seed 173/241),
// so frame N is always identical.
const Motes = ({frame, count = 10, color = null}) => (
  <div style={{position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', zIndex: 2}}>
    {Array.from({length: count}).map((_, i) => {
      const x = ((i * 173) % 680) + 20 + Math.sin(frame / 26 + i * 1.7) * 14;
      const y = ((i * 241) % 900) + 60 + Math.cos(frame / 31 + i * 2.3) * 10;
      const o = 0.12 + 0.4 * Math.abs(Math.sin(frame / 17 + i * 2.9));
      const r = 2 + (i % 3);
      const c = color || FX.dustMotes.ramp[2];
      return <div key={i} style={{position: 'absolute', left: x, top: y, width: r, height: r, borderRadius: '50%', background: hexA(c, 0.9), boxShadow: `0 0 7px ${hexA(c, 0.8)}`, opacity: o}} />;
    })}
  </div>
);

// ---------- phrase captions from faster-whisper tokens ----------
// tokens.json chunks are absolute ms in voice.mp3; section offset converts
// them to section-local frames. Yellow highlight = current phrase.
const Captions = ({section, dur}) => {
  const frame = useCurrentFrame();
  const s = SECTIONS[section];
  const chunks = TOKENS.chunks.filter((c) => c.section === section + 1);
  const rel = chunks.map((c) => ({
    text: c.text,
    a: ((c.startMs - s.offsetMs) / 1000) * 30,
    b: ((c.endMs - s.offsetMs) / 1000) * 30,
  }));
  const idx = rel.findIndex(({a, b}) => frame >= a && frame < b);
  const label = idx >= 0 ? rel[idx].text : null;
  if (!label) return null;
  const since = frame - rel[idx].a;
  const p = spring({frame: since, fps: 30, config: {damping: 12, stiffness: 200, mass: 0.6}});
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: '81.5%', display: 'flex', justifyContent: 'center', pointerEvents: 'none', zIndex: 8}}>
      <div style={{fontFamily: FONT, fontWeight: 800, fontSize: 46, color: '#14181d', textAlign: 'center', padding: '6px 18px', backgroundColor: '#ffd500', borderRadius: 10, boxShadow: '0 3px 12px rgba(0,0,0,0.55)', letterSpacing: 0.2, maxWidth: 640, transform: `scale(${0.85 + 0.21 * Math.min(1, p)})`}}>{label}</div>
    </div>
  );
};

// ---------- shared overlays ----------
const Chip = ({frame, f, children, color = '#aee2ff', border = '#3d7ea6', left = 40, top = 116}) => {
  const p = presetSettle(frame, f, 12);
  if (p <= 0) return null;
  return (
    <div style={{position: 'absolute', left, top, zIndex: 6, background: 'rgba(8,26,40,0.92)', color, fontFamily: FONT, fontWeight: 800, fontSize: 24, padding: '9px 17px', borderRadius: 10, border: `2px solid ${border}`, opacity: Math.min(1, p), transform: `scale(${0.6 + 0.4 * p})`, whiteSpace: 'nowrap'}}>{children}</div>
  );
};

// ---------- the 1901 firefighter (ONE consistent design: navy uniform,
// brass helmet/cap) + the Lantern Explorer mascot ----------
const Firefighter = ({x, y, s = 1, frame, mode = 'stand', ...rest}) => (
  <PersonV2 x={x} y={y} s={s} frame={frame} mode={mode}
    jacket="#1f3a5f" pants="#22303a" skin="#e8b98a" hair="#3a2a1c"
    hairStyle="cap" cap="#c9a227" {...rest} />
);
const LanternExplorer = ({x, y, s = 1, frame, ...rest}) => (
  <PersonV2 x={x} y={y} s={s} frame={frame} mode="stand" prop="flashlight"
    jacket="#0f5f5a" pants="#22303a" skin="#e8b98a" hair="#3a2a1c" hairStyle="flat" {...rest} />
);

// small glowing bulb (held / drawn), with halo
const MiniBulb = ({x, y, r = 16, frame, glow = 0.5}) => {
  const g = glow + 0.15 * Math.abs(Math.sin(frame / 8));
  return (
    <div style={{position: 'absolute', left: x, top: y, zIndex: 4, pointerEvents: 'none'}}>
      <div style={{position: 'absolute', left: -r * 3, top: -r * 3, width: r * 6, height: r * 6, borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,205,110,0.6) 0%, rgba(255,205,110,0) 70%)', opacity: g}} />
      <svg width={r * 2} height={r * 2.6} viewBox="0 0 32 42" style={{position: 'absolute', left: -r, top: -r}}>
        <ellipse cx="16" cy="17" rx="13" ry="15" fill="#ffe9a8" stroke="#c9a227" strokeWidth="2" />
        <path d="M12 14 Q16 8 20 14 Q16 20 12 14 Z" fill="none" stroke="#ff9d00" strokeWidth="2" />
        <rect x="11" y="31" width="10" height="8" rx="2" fill="#c9a227" />
      </svg>
    </div>
  );
};

// ---------- S1A: HOOK — the bulb glows alone, year counter ticking ----------
// CAMERA: fast push-in (tension). Bulb centre in bg-station-night ≈ (337,350).
const Art1A = ({frame, dur}) => {
  const hookPop = pop(frame, 10, 10);
  const year = Math.round(1901 + ramp(frame, 5, 115) * 124);
  const stingO = Math.min(interpolate(frame, [0, 4], [0, 1], clamp), interpolate(frame, [12, 20], [1, 0], clamp));
  const stingS = interpolate(frame, [0, 20], [1.22, 1], {easing: easeOut, ...clamp});
  return (
    <Stage frame={frame} dur={dur} from={1.08} to={1.30} origin="50% 27%" bg="#101c22"
      scene={<BgImg src="bgimg/bg-station-night.jpg" />}>
      <Flicker frame={frame} x={337} y={350} r={230} />
      <Motes frame={frame} count={8} />
      <div style={{position: 'absolute', top: 104, width: '100%', textAlign: 'center', fontFamily: FONT, zIndex: 5, opacity: Math.min(1, hookPop), transform: `scale(${0.6 + 0.4 * hookPop})`}}>
        <div style={{fontSize: 42, fontWeight: 800, textShadow: '3px 3px 0 #000', color: '#fff'}}>SINCE 1901.</div>
        <div style={{fontSize: 42, fontWeight: 800, color: '#ffd76a', textShadow: '3px 3px 0 #000', marginTop: 4}}>STILL ON.</div>
      </div>
      {/* L2: year counter 1901 -> 2025, chime passes 2000 at local ~99.
          Placed below the bulb (bulb centre ~y350) in the dark mid-band. */}
      <div style={{position: 'absolute', top: 640, width: '100%', textAlign: 'center', fontFamily: FONT, zIndex: 5}}>
        <div style={{fontSize: 20, fontWeight: 800, color: '#aee2ff', letterSpacing: 4, textShadow: '2px 2px 0 #000'}}>THE YEARS TICK BY</div>
        <div style={{fontSize: 84, fontWeight: 800, color: '#ffd76a', textShadow: '4px 4px 0 #000', marginTop: 2}}>{year}</div>
      </div>
      {frame < 21 && (
        <div style={{position: 'absolute', inset: 0, background: 'rgba(3,10,18,0.55)', opacity: stingO, zIndex: 7, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center'}}>
          <div style={{fontFamily: FONT, textAlign: 'center', transform: `scale(${stingS})`}}>
            <div style={{fontSize: 54, fontWeight: 800, letterSpacing: 14, color: '#7fd4ff'}}>BEYOND</div>
            <div style={{fontSize: 74, fontWeight: 800, letterSpacing: 7, color: '#fff', textShadow: '0 0 30px rgba(127,212,255,0.85)'}}>UNEXPLAINED</div>
          </div>
        </div>
      )}
    </Stage>
  );
};

// ---------- S1B: pull-out — the whole station at night ----------
// CAMERA: pull-out (reveal).
const Art1B = ({frame, dur}) => {
  const ring = 1 + 0.12 * Math.sin(frame / 12);
  return (
    <Stage frame={frame} dur={dur} from={1.24} to={1.06} origin="50% 55%" bg="#101c22"
      scene={<BgImg src="bgimg/bg-station-night.jpg" />}>
      <Flicker frame={frame} x={337} y={350} r={230} />
      <Motes frame={frame} count={8} />
      {/* pulsing ring around the one bulb */}
      <div style={{position: 'absolute', left: 337 - 90 * ring, top: 350 - 90 * ring, width: 180 * ring, height: 180 * ring, borderRadius: '50%', border: '3px solid rgba(255,215,106,0.7)', zIndex: 3, pointerEvents: 'none', opacity: 0.5 + 0.3 * Math.sin(frame / 12)}} />
      <div style={{position: 'absolute', top: 104, width: '100%', textAlign: 'center', fontFamily: FONT, zIndex: 5, opacity: Math.min(1, pop(frame, 20, 10)), transform: `scale(${0.6 + 0.4 * pop(frame, 20, 10)})`}}>
        <div style={{fontSize: 36, fontWeight: 800, color: '#fff', textShadow: '3px 3px 0 #000'}}>ONE BULB. THE ONLY LIGHT.</div>
      </div>
    </Stage>
  );
};

// ---------- S2A: the 1901 firefighter hangs the bulb ----------
// CAMERA: pan right. CHARACTER POPULATION: the painted firefighter in
// bg-1901 IS the acting character — full figure, arms raised, hanging
// the bulb on "It hangs in a fire station" (sent3). A vector extra was
// tried and REMOVED: at any scale it broke proportion (small = toy next
// to the close-up painted figure; large = style clash + caption
// collision), so the scene is carried by the painted figure plus the
// animated overlays (glow flare, sparkle ring on the screw-in beat,
// camera pan, motes). Motion comes from those overlays, not a frozen frame.
const Art2A = ({frame, dur}) => {
  const ringP = pop(frame, 55, 9);
  return (
    <Stage frame={frame} dur={dur} from={1.05} to={1.12} origin="50% 55%" panX={-70} bg="#2e2010"
      scene={<BgImg src="bgimg/bg-1901.jpg" />}>
      <Flicker frame={frame} x={350} y={300} r={190} />
      <Motes frame={frame} count={8} />
      {/* sparkle ring as the bulb is screwed in */}
      {ringP > 0 && (
        <div style={{position: 'absolute', left: 350 - 70 * ringP, top: 300 - 70 * ringP, width: 140 * ringP, height: 140 * ringP, borderRadius: '50%', border: '3px solid rgba(255,215,106,0.9)', zIndex: 3, pointerEvents: 'none', opacity: Math.min(1, ringP) * (1 - ramp(frame, 55, 40))}} />
      )}
      <Chip frame={frame} f={10} left={90} top={120}>LIVERMORE, CALIFORNIA — 1901</Chip>
    </Stage>
  );
};

// ---------- S2B: the bulb moves station to station across the map ----------
// CAMERA: tilt-up (origin at the bottom). Four houses on bg-map, stamped
// 1901 / 1906 / 1937 / 1976 in route order. SPOT-THE-CLUE: one tiny label
// reads "40 CENTS — 1912 CATALOGUE PRICE".
const Art2B = ({frame, dur}) => {
  const stops = [
    {year: '1901', x: 144, y: 438, f: 10},
    {year: '1906', x: 438, y: 406, f: 45},
    {year: '1937', x: 450, y: 706, f: 80},
    {year: '1976', x: 206, y: 675, f: 115},
  ];
  const pts = stops.map((s) => [s.x, s.y]);
  const t = interpolate(frame, [0, 130], [0, 3], {...clamp, easing: easeInOut});
  const seg = Math.min(2, Math.floor(t));
  const lt = t - seg;
  const dx = pts[seg][0] + (pts[seg + 1][0] - pts[seg][0]) * lt;
  const dy = pts[seg][1] + (pts[seg + 1][1] - pts[seg][1]) * lt;
  return (
    <Stage frame={frame} dur={dur} from={1.05} to={1.18} origin="50% 90%" bg="#2e2010"
      scene={<BgImg src="bgimg/bg-map.jpg" />}>
      <Motes frame={frame} count={6} />
      {/* travelling dot along the route */}
      <div style={{position: 'absolute', left: dx - 9, top: dy - 9, width: 18, height: 18, borderRadius: '50%', background: '#ffd76a', boxShadow: '0 0 14px #ffd76a', zIndex: 4}} />
      {stops.map((s) => {
        const p = pop(frame, s.f, 10);
        if (p <= 0) return null;
        return (
          <div key={s.year} style={{position: 'absolute', left: s.x - 52, top: s.y - 78, zIndex: 4, opacity: Math.min(1, p), transform: `scale(${0.6 + 0.4 * p}) rotate(-3deg)`}}>
            <div style={{background: 'rgba(8,26,40,0.94)', border: '2px solid #c9a227', borderRadius: 8, padding: '6px 12px'}}>
              <span style={{fontFamily: FONT, fontSize: 24, fontWeight: 800, color: '#ffd76a'}}>{s.year}</span>
            </div>
          </div>
        );
      })}
      <div style={{position: 'absolute', left: 52, top: 1000, zIndex: 4, transform: 'rotate(-4deg)', opacity: Math.min(0.9, pop(frame, 100, 10))}}>
        <span style={{fontFamily: FONT, fontSize: 15, fontWeight: 800, color: '#e8d9b0', background: 'rgba(8,26,40,0.8)', padding: '4px 8px', borderRadius: 6}}>40 CENTS — 1912 CATALOGUE PRICE</span>
      </div>
      <Chip frame={frame} f={5} left={120} top={120} color="#ffd76a" border="#c9a227">MOVED HOUSE FOUR TIMES</Chip>
    </Stage>
  );
};

// ---------- S3A: the calendar flips — decades pass, the bulb still glows ----------
// CAMERA: diagonal drift (scale + pan down-right).
const Art3A = ({frame, dur}) => {
  const decade = Math.min(12, Math.floor((frame / dur) * 13));
  const year = 1901 + decade * 10;
  const flip = Math.sin(frame / 6) * 2;
  return (
    <Stage frame={frame} dur={dur} from={1.06} to={1.16} origin="50% 50%" panX={-50} panY={-40} bg="#101c22"
      scene={<BgImg src="bgimg/bg-station-night.jpg" />}>
      <Flicker frame={frame} x={337} y={350} r={230} />
      <Motes frame={frame} count={8} />
      {/* the turning calendar */}
      <div style={{position: 'absolute', left: 440, top: 260, width: 220, height: 150, zIndex: 4, background: '#f2ead2', border: '4px solid #c9a227', borderRadius: 10, boxShadow: '0 10px 30px rgba(0,0,0,0.55)', transform: `rotate(${2 + flip}deg)`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center'}}>
        <div style={{fontFamily: FONT, fontSize: 52, fontWeight: 800, color: '#22303a'}}>{year}</div>
        <div style={{fontFamily: FONT, fontSize: 16, fontWeight: 800, color: '#8a6a42', letterSpacing: 2}}>THE CALENDAR TURNS</div>
      </div>
      <Chip frame={frame} f={10} left={40} top={116}>TURNED OFF: 4 TIMES IN 124 YEARS</Chip>
    </Stage>
  );
};

// ---------- S3B: the 1976 move — fire-truck escort, cord cut ----------
// CAMERA: sudden crop-reframe (snap to a tighter crop at the beat).
// Music dips to near-silence here (held breath) — see Video music volume.
// CHARACTER POPULATION: a two-man escort crew carries the bulb — the lead
// firefighter holds it against his chest, the second lights the way with
// a flashlight 150 px behind, same gait, phase offset τ+0.5.
// LOCOMOTION (2d-animation-system Ch.3): cadence 110 spm = 33 f/cycle.
// No-skate translation: stride = 2 × legLen × sin(29°) ≈ 110 px per
// step-pair, stance 0.62 × 33 ≈ 20.5 f → 5.4 px/f. The crew walks 500 px
// in 93 f (5.38 px/f, linear = constant speed), then HALTS exactly on
// the "cut the cord" beat (local 93) — the halt IS the hitstop freeze.
// moveBlend ramps 0→1 over the first 12 f and 1→0 over 81–93 f so legs
// and body start/stop together. Residual: no foot-lock IK (see PersonV2
// header) — brief ramp skate at the very start/stop only.
const Art3B = ({frame, dur}) => {
  const cutAt = 93; // "cut the cord" lands at S3B local 93
  const cut = frame >= cutAt;
  const strike = presetStrike(frame, cutAt);
  const snap = frame >= 30 ? 1 : 0;
  const sc = interpolate(frame, [28, 36], [1.06, 1.28], {...clamp, easing: easeOut});
  const exF = exprSeq(frame, [[0, 'neutral'], [40, 'determined']]);
  const WALK_END = 93;
  const walkT = (x0, x1) => x0 + (x1 - x0) * Math.min(1, Math.max(0, frame / WALK_END));
  const leadX = walkT(-200, 300);
  const crewX = walkT(-350, 150);
  const mb = frame < 12 ? frame / 12 : frame < 81 ? 1 : frame >= WALK_END ? 0 : 1 - (frame - 81) / 12;
  return (
    <AbsoluteFill style={{overflow: 'hidden', backgroundColor: '#101c22'}}>
      <div style={{position: 'absolute', inset: 0, transform: `scale(${sc})`, transformOrigin: '62% 48%'}}>
        <BgImg src="bgimg/bg-station-night.jpg" />
      </div>
      {/* foreground floor shadow — grounds the walker's feet */}
      <div style={{position: 'absolute', left: 0, top: 980, width: 720, height: 300, background: 'linear-gradient(180deg, rgba(5,10,14,0) 0%, rgba(5,10,14,0.55) 100%)', zIndex: 2, pointerEvents: 'none'}} />
      {/* the cord, trailing behind the carried bulb — cut at the beat */}
      <svg width="720" height="1280" viewBox="0 0 720 1280" style={{position: 'absolute', left: 0, top: 0, zIndex: 3}}>
        <path d={`M${leadX + 85} 1040 Q ${leadX - 20} 1090 0 1110`} fill="none" stroke="#3a2a1c" strokeWidth="5" opacity={cut ? 0 : 0.9} />
        {cut && (
          <path d={`M${leadX + 85} 1040 Q ${leadX + 35} 1070 ${leadX - 5} ${1085 + Math.min(60, (frame - cutAt) * 2)}`} fill="none" stroke="#3a2a1c" strokeWidth="5" opacity={Math.max(0, 0.9 - (frame - cutAt) / 40)} />
        )}
      </svg>
      {strike.flash > 0 && (
        <div style={{position: 'absolute', inset: 0, background: '#fff', opacity: strike.flash, zIndex: 6, pointerEvents: 'none'}} />
      )}
      {/* escort: second firefighter, flashlight, phase τ+0.5 */}
      <div style={{position: 'absolute', left: crewX, top: 0, zIndex: 4}}>
        <div style={{position: 'absolute', left: 0, top: 1218, width: 200, height: 16, borderRadius: '50%', background: 'rgba(0,0,0,0.55)'}} />
        <Firefighter x={0} y={860} s={1.45} frame={frame} mode="walk" phase={Math.PI} moveBlend={mb} prop="flashlight" {...exF} />
      </div>
      {/* lead: carries the bulb against his chest */}
      <div style={{position: 'absolute', left: leadX, top: 0, zIndex: 4}}>
        <div style={{position: 'absolute', left: 0, top: 1238, width: 200, height: 16, borderRadius: '50%', background: 'rgba(0,0,0,0.55)'}} />
        <Firefighter x={0} y={880} s={1.45} frame={frame} mode="walk" moveBlend={mb} {...exF} gesture="holdUp" />
        <MiniBulb x={85} y={1010} r={20} frame={frame} glow={0.6} />
      </div>
      <Flicker frame={frame} x={337} y={350} r={180} />
      <Chip frame={frame} f={10} left={110} top={116} color="#ffd76a" border="#c9a227">22 MINUTES OFF — 1976</Chip>
      {snap === 1 && frame < 44 && (
        <div style={{position: 'absolute', inset: 0, background: '#fff', opacity: interpolate(frame, [30, 44], [0.25, 0], clamp), zIndex: 6, pointerEvents: 'none'}} />
      )}
    </AbsoluteFill>
  );
};

// ---------- S4A: CROSS-SECTION HERO — the bulb cut open ----------
// CAMERA: pan left (follows the filament loop). Layer legend peels in:
// glass shell -> vacuum -> carbon filament, timed to "Look inside."
const Art4A = ({frame, dur}) => {
  const layers = [
    {label: 'LAYER 1 — GLASS SHELL', f: 5},
    {label: 'LAYER 2 — VACUUM', f: 20},
    {label: 'LAYER 3 — CARBON FILAMENT', f: 40},
  ];
  const glow = 0.4 + 0.25 * Math.abs(Math.sin(frame / 9));
  return (
    <Stage frame={frame} dur={dur} from={1.06} to={1.14} origin="50% 60%" panX={60} bg="#041c2c"
      scene={<BgImg src="bgimg/bg-bulb-cross.jpg" />}>
      <div style={{position: 'absolute', left: 360 - 260, top: 720 - 260, width: 520, height: 520, borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,170,60,0.45) 0%, rgba(255,170,60,0) 70%)', opacity: glow, zIndex: 2, pointerEvents: 'none'}} />
      <Motes frame={frame} count={8} color="#ffbe5a" />
      <Chip frame={frame} f={70} left={110} top={116} color="#ffd76a" border="#c9a227">CARBON FILAMENT — NOT TUNGSTEN</Chip>
      {layers.map((l, i) => {
        const p = pop(frame, l.f, 10);
        if (p <= 0) return null;
        return (
          <div key={l.label} style={{position: 'absolute', left: 0, top: 190 + i * 56, width: '100%', display: 'flex', justifyContent: 'center', zIndex: 5, opacity: Math.min(1, p), transform: `scale(${0.7 + 0.3 * p})`}}>
            <div style={{background: i === 2 ? 'rgba(120,50,0,0.92)' : 'rgba(8,26,40,0.92)', border: `2px solid ${i === 2 ? '#ffb300' : '#3d7ea6'}`, borderRadius: 8, padding: '7px 16px'}}>
              <span style={{fontFamily: FONT, fontSize: 22, fontWeight: 800, color: i === 2 ? '#ffd76a' : '#aee2ff'}}>{l.label}</span>
            </div>
          </div>
        );
      })}
    </Stage>
  );
};

// ---------- S4B: split screen — old bulb vs modern bulb ----------
// CAMERA: peel-layers — the modern bulb flickers and dies while the old
// one burns steady. L2: wattage counter 60 -> 4, landing on "just four."
const Art4B = ({frame, dur}) => {
  const watts = Math.round(interpolate(frame, [0, 104], [60, 4], {...clamp, easing: easeInOut}));
  const dying = frame < 104
    ? Math.max(0.4, (0.85 + 0.15 * Math.sin(frame / 2.5)) * (1 - (frame / 104) * 0.5))
    : 0.12;
  return (
    <AbsoluteFill style={{overflow: 'hidden', backgroundColor: '#041c2c'}}>
      {/* left panel: the 1901 bulb (bg shifted so the bulb sits centred) */}
      <div style={{position: 'absolute', left: 0, top: 0, width: 360, height: 1280, overflow: 'hidden'}}>
        <BgImg src="bgimg/bg-bulb-cross.jpg" left={-180} />
        <div style={{position: 'absolute', left: 0, top: 0, width: 360, height: 1280, background: 'radial-gradient(circle at 50% 56%, rgba(255,170,60,0.25) 0%, rgba(255,170,60,0) 65%)', opacity: 0.5 + 0.2 * Math.abs(Math.sin(frame / 9))}} />
        <div style={{position: 'absolute', left: 0, top: 900, width: '100%', textAlign: 'center', fontFamily: FONT, fontSize: 22, fontWeight: 800, color: '#ffd76a', textShadow: '2px 2px 0 #000'}}>THE 1901 BULB</div>
      </div>
      {/* right panel: the modern bulb, flickering out */}
      <div style={{position: 'absolute', left: 360, top: 0, width: 360, height: 1280, background: 'linear-gradient(180deg, #0a141c 0%, #101c26 100%)'}}>
        <svg width="360" height="1280" viewBox="0 0 360 1280" style={{position: 'absolute', left: 0, top: 0, opacity: dying}}>
          {/* glass dome */}
          <ellipse cx="180" cy="600" rx="108" ry="138" fill="#e8f1f6" stroke="#7d8b96" strokeWidth="4" />
          {/* glass highlight */}
          <path d="M105 520 Q95 600 115 680" fill="none" stroke="#ffffff" strokeWidth="10" strokeLinecap="round" opacity="0.7" />
          {/* thin tungsten filament, zigzag */}
          <path d="M150 560 L162 600 L150 640 L168 600 L186 640 L174 600 L186 560" fill="none" stroke="#5a6a76" strokeWidth="4" strokeLinejoin="round" />
          <line x1="150" y1="560" x2="150" y2="700" stroke="#5a6a76" strokeWidth="4" />
          <line x1="186" y1="560" x2="186" y2="700" stroke="#5a6a76" strokeWidth="4" />
          {/* screw base */}
          <rect x="150" y="732" width="60" height="52" rx="5" fill="#9aa6ae" stroke="#6a767e" strokeWidth="3" />
          <line x1="150" y1="746" x2="210" y2="746" stroke="#6a767e" strokeWidth="3" />
          <line x1="150" y1="762" x2="210" y2="762" stroke="#6a767e" strokeWidth="3" />
          <ellipse cx="180" cy="600" rx="150" ry="185" fill="none" stroke="rgba(220,235,245,0.35)" strokeWidth="2" />
        </svg>
        <div style={{position: 'absolute', left: 0, top: 900, width: '100%', textAlign: 'center', fontFamily: FONT, fontSize: 22, fontWeight: 800, color: dying > 0.2 ? '#cfeeff' : '#5a6a76', textShadow: '2px 2px 0 #000'}}>{frame < 104 ? 'YOUR BULB TODAY' : 'YOUR BULB: GONE'}</div>
      </div>
      {/* divider */}
      <div style={{position: 'absolute', left: 358, top: 0, width: 4, height: 1280, background: '#ffb300', zIndex: 4, boxShadow: '0 0 12px rgba(255,179,0,0.7)'}} />
      {/* L2 wattage counter — dark pill so the divider never slices the text */}
      <div style={{position: 'absolute', top: 116, width: '100%', display: 'flex', justifyContent: 'center', zIndex: 5}}>
        <div style={{fontFamily: FONT, fontSize: 64, fontWeight: 800, color: '#ffd76a', textShadow: '3px 3px 0 #000', background: 'rgba(8,26,40,0.92)', border: '2px solid #c9a227', borderRadius: 12, padding: '4px 22px'}}>{watts} W</div>
      </div>
      <Chip frame={frame} f={20} left={200} top={210} color="#ffb0a0" border="#c0392b">YOURS: ~1,000 HOURS</Chip>
    </AbsoluteFill>
  );
};

// ---------- S5A: tilt-down to the switch — every flip cracks it ----------
// CAMERA: tilt-down (origin top). The painted hand flips the brass switch;
// the lever overlay + bulb flares + crack lines animate the flips.
const Art5A = ({frame, dur}) => {
  const flips = [10, 40, 70];
  const passed = flips.filter((f) => frame >= f).length;
  const lastFlip = flips.filter((f) => frame >= f).pop();
  const flare = lastFlip !== undefined
    ? 0.55 * Math.exp(-(frame - lastFlip) / 9) + 0.25
    : 0.25;
  const leverAngle = passed % 2 === 1 ? 24 : -24;
  const leverT = lastFlip !== undefined ? Math.min(1, (frame - lastFlip) / 4) : 0;
  const angle = interpolate(leverT, [0, 1], [passed % 2 === 1 ? -24 : 24, leverAngle], clamp);
  const cracks = [10, 40, 70].map((f, i) => ({f, i, on: ramp(frame, f, 8)}));
  return (
    <Stage frame={frame} dur={dur} from={1.05} to={1.16} origin="50% 20%" bg="#101c22"
      scene={<BgImg src="bgimg/bg-switch.jpg" />}>
      {/* bulb flare above the switch */}
      <div style={{position: 'absolute', left: 316 - 220, top: 206 - 220, width: 440, height: 440, borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,205,110,0.6) 0%, rgba(255,205,110,0) 70%)', opacity: flare, zIndex: 2, pointerEvents: 'none'}} />
      {/* crack lines (FX recipe `switchSpark`) growing on the filament with each flip */}
      <svg width="720" height="1280" viewBox="0 0 720 1280" style={{position: 'absolute', left: 0, top: 0, zIndex: 3}}>
        {cracks.map((c) => (
          <g key={c.i} opacity={c.on}>
            <path d={`M${300 + c.i * 14} 170 L${306 + c.i * 14} 200 L${298 + c.i * 14} 230`} fill="none" stroke={FX.switchSpark.ramp[0]} strokeWidth="3" strokeLinecap="round" />
          </g>
        ))}
      </svg>
      {/* the toggle lever, flipping */}
      <div style={{position: 'absolute', left: 256, top: 596, width: 26, height: 70, zIndex: 4, transform: `rotate(${angle}deg)`, transformOrigin: '50% 15%'}}>
        <div style={{width: 26, height: 70, background: 'linear-gradient(180deg, #e8c85a, #8a6a1e)', borderRadius: 8, border: '2px solid #5a4510', boxShadow: '0 3px 8px rgba(0,0,0,0.6)'}} />
      </div>
      <Chip frame={frame} f={10} left={170} top={116} color="#ffb0a0" border="#c0392b">ON–OFF = STRESS</Chip>
    </Stage>
  );
};

// ---------- S5B: the bulb glows steady, untouched ----------
// CAMERA: pan right. Steady warm glow — no flicker, no stress.
const Art5B = ({frame, dur}) => (
  <Stage frame={frame} dur={dur} from={1.05} to={1.12} origin="50% 55%" panX={-70} bg="#101c22"
    scene={<BgImg src="bgimg/bg-station-night.jpg" />}>
    <Flicker frame={frame} x={337} y={350} r={230} slow />
    <Motes frame={frame} count={10} />
    <div style={{position: 'absolute', left: 337 - 120, top: 350 - 120, width: 240, height: 240, borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,205,110,0.35) 0%, rgba(255,205,110,0) 70%)', opacity: 0.5 + 0.1 * Math.sin(frame / 30), zIndex: 2, pointerEvents: 'none'}} />
    <Chip frame={frame} f={10} left={70} top={116} color="#aee2ff" border="#3d7ea6">NEVER SWITCHED OFF = NEVER STRESSED</Chip>
  </Stage>
);

// ---------- S6A: pull-out — the Lantern Explorer under the bulb ----------
// CAMERA: pull-out (payoff reveal).
const Art6A = ({frame, dur}) => {
  const exL = exprSeq(frame, [[0, 'neutral'], [50, 'wow']]);
  // face kit (Ch.2): the Explorer's mouth opens/closes on the S6 phrase
  // beats (2-shape speaking simplification for a reacting character).
  const s6 = SECTIONS[5];
  const speak = (() => {
    const rel = TOKENS.chunks.filter((c) => c.section === 6).map((c) => ({
      a: ((c.startMs - s6.offsetMs) / 1000) * 30,
      b: ((c.endMs - s6.offsetMs) / 1000) * 30,
    }));
    const act = rel.find(({a, b}) => frame >= a && frame < b);
    if (!act) return 0;
    return Math.min(1, (frame - act.a) / 3, (act.b - frame) / 4) * 0.95;
  })();
  // idle card breathes the lantern glow.
  const idle = presetIdle(frame, 2.4);
  const lanternGlow = 0.55 + 0.2 * idle.breath;
  return (
    <Stage frame={frame} dur={dur} from={1.22} to={1.06} origin="50% 55%" bg="#101c22"
      scene={<BgImg src="bgimg/bg-closing.jpg" />}>
      <div style={{position: 'absolute', left: 350 - 180, top: 760 - 180, width: 360, height: 360, borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,190,90,0.5) 0%, rgba(255,190,90,0) 70%)', opacity: lanternGlow, zIndex: 2, pointerEvents: 'none'}} />
      <LanternExplorer x={270} y={600} s={1.35} frame={frame} {...exL} lookX={0.3} speak={speak} />
      <div style={{position: 'absolute', top: 90, width: '100%', textAlign: 'center', fontFamily: FONT, zIndex: 5, opacity: Math.min(1, pop(frame, 20, 10)), transform: `scale(${0.6 + 0.4 * pop(frame, 20, 10)})`}}>
        <div style={{fontSize: 40, fontWeight: 800, color: '#fff', textShadow: '3px 3px 0 #000'}}>MOSTLY JUST…</div>
        <div style={{fontSize: 40, fontWeight: 800, color: '#ffd76a', textShadow: '3px 3px 0 #000', marginTop: 4}}>NEVER TURNED OFF.</div>
      </div>
    </Stage>
  );
};

// ---------- S6B: loop rhyme — the opening framing again ----------
// CAMERA: push-in (same framing as S1A — loop rhyme).
const Art6B = ({frame, dur}) => {
  const t1 = pop(frame, 12, 10);
  const endO = interpolate(frame, [100, 130], [0, 1], {easing: easeOut, ...clamp});
  return (
    <Stage frame={frame} dur={dur} from={1.08} to={1.30} origin="50% 27%" bg="#101c22"
      scene={<BgImg src="bgimg/bg-station-night.jpg" />}>
      <Flicker frame={frame} x={337} y={350} r={230} />
      <Motes frame={frame} count={8} />
      <div style={{position: 'absolute', top: 110, width: '100%', textAlign: 'center', fontFamily: FONT, zIndex: 5, opacity: Math.min(1, t1), transform: `scale(${0.6 + 0.4 * t1})`}}>
        <div style={{fontSize: 56, fontWeight: 800, color: '#ffd76a', textShadow: '4px 4px 0 #000'}}>1,000,000+ HOURS</div>
      </div>
      <div style={{position: 'absolute', top: 856, width: '100%', textAlign: 'center', fontFamily: FONT, zIndex: 5, opacity: Math.min(1, pop(frame, 40, 10)), transform: `scale(${0.6 + 0.4 * pop(frame, 40, 10)})`}}>
        <div style={{fontSize: 40, fontWeight: 800, color: '#fff', textShadow: '3px 3px 0 #000'}}>BUILT TO LAST —</div>
        <div style={{fontSize: 40, fontWeight: 800, color: '#ffd76a', textShadow: '3px 3px 0 #000', marginTop: 2}}>OR NEVER SWITCHED OFF?</div>
      </div>
      <div style={{position: 'absolute', top: 1150, width: '100%', textAlign: 'center', fontFamily: FONT, opacity: endO, zIndex: 5}}>
        <span style={{fontSize: 19, fontWeight: 800, color: '#7fd4ff', letterSpacing: 3}}>FOLLOW FOR MORE STORIES &amp; MYSTERIES</span>
      </div>
    </Stage>
  );
};

// ---------- section assembly: two shots per section, HARD CUTs ----
// Splits at sentence boundaries (whisper ms -> local frames):
// S1 124 (sent2 starts 4120ms), S2 143 (sent4 starts 13600ms),
// S3 147 (sent6 starts 22880ms), S4 159 (sent9 starts 35460ms),
// S5 98 (sent11 starts 42840ms), S6 146 (sent13 starts 52080ms).
const Section = ({index}) => {
  const frame = useCurrentFrame();
  const s = SECTIONS[index];
  let visual = null;
  if (index === 0) {
    visual = frame < 124 ? <Art1A frame={frame} dur={124} /> : <Art1B frame={frame - 124} dur={s.dur - 124} />;
  } else if (index === 1) {
    visual = frame < 143 ? <Art2A frame={frame} dur={143} /> : <Art2B frame={frame - 143} dur={s.dur - 143} />;
  } else if (index === 2) {
    visual = frame < 147 ? <Art3A frame={frame} dur={147} /> : <Art3B frame={frame - 147} dur={s.dur - 147} />;
  } else if (index === 3) {
    visual = frame < 159 ? <Art4A frame={frame} dur={159} /> : <Art4B frame={frame - 159} dur={s.dur - 159} />;
  } else if (index === 4) {
    visual = frame < 98 ? <Art5A frame={frame} dur={98} /> : <Art5B frame={frame - 98} dur={s.dur - 98} />;
  } else if (frame < 146) {
    visual = <Art6A frame={frame} dur={146} />;
  } else {
    visual = <Art6B frame={frame - 146} dur={s.dur - 146} />;
  }
  return (
    <AbsoluteFill>
      {visual}
      <Captions section={index} dur={s.dur} />
    </AbsoluteFill>
  );
};

const Sfx = ({from, src, volume = 0.5, dur = 90, loop = false, playbackRate = 1}) => (
  <Sequence from={from} durationInFrames={dur}>
    <Audio src={staticFile(src)} volume={volume} loop={loop} playbackRate={playbackRate} />
  </Sequence>
);

export const Video = () => {
  return (
    <AbsoluteFill style={{backgroundColor: '#000'}}>
      <style>{`@font-face { font-family: 'Montserrat'; src: url(${FONT_URL}) format('truetype'); font-weight: 800; font-style: normal; font-display: swap; }`}</style>
      <div style={{position: 'absolute', width: 720, height: 1280, transform: 'scale(1.5)', transformOrigin: 'top left'}}>
        {SECTIONS.map((s, i) => (
          <Sequence key={i} from={STARTS[i]} durationInFrames={s.dur}>
            <Section index={i} />
            <Audio src={staticFile(s.audio)} volume={1} />
          </Sequence>
        ))}
      </div>
      {/* music bed, ducked under the voice; near-silence during the 1976
          escort (S3B, global frames 703-931) = held breath */}
      <Audio src={staticFile('sfx/music.wav')} volume={(f) => {
        let v = 0.10;
        if (f >= 703 && f < 931) v = 0.02;
        return v * interpolate(f, [TOTAL_FRAMES - 70, TOTAL_FRAMES], [1, 0.25], clamp);
      }} />
      {/* low hum under the hook (S1) */}
      <Sfx from={0} src="sfx/rumble.wav" volume={0.12} dur={275} loop />
      {/* HOOK spikes: sting + low gong */}
      <Sfx from={0} src="sfx/sting.wav" volume={0.5} dur={42} />
      <Sfx from={0} src="sfx/gong.wav" volume={0.5} dur={105} />
      {/* quiet whooshes on section changes */}
      {[1, 2, 3, 4, 5].map((i) => <Sfx key={i} from={STARTS[i]} src="sfx/whoosh.wav" volume={0.16} dur={22} />)}
      {/* chime as the year counter passes 2000 (S1A local 99) */}
      <Sfx from={99} src="sfx/chime.wav" volume={0.4} dur={56} />
      {/* pings as the four station stops stamp on the map (S2B starts 418) */}
      {[428, 463, 498, 533].map((f) => <Sfx key={f} from={f} src="sfx/ping.wav" volume={0.25} dur={20} />)}
      {/* clicks on every switch-off mention: "dark only" (642), "cut the cord" (796) */}
      <Sfx from={642} src="sfx/clickoff.wav" volume={0.5} dur={20} />
      <Sfx from={796} src="sfx/clickoff.wav" volume={0.5} dur={20} />
      {/* crackle on the filament reveal (S4A local 36 -> 967) */}
      <Sfx from={967} src="sfx/static.wav" volume={0.15} dur={40} />
      {/* drum on "just four." (S4B local 104 -> 1194) */}
      <Sfx from={1194} src="sfx/drum.wav" volume={0.7} dur={20} />
      {/* switch flips (S5A local 10/40/70 -> 1234/1264/1294) */}
      <Sfx from={1234} src="sfx/clickoff.wav" volume={0.5} dur={20} />
      <Sfx from={1264} src="sfx/clickoff.wav" volume={0.5} dur={20} />
      <Sfx from={1294} src="sfx/clickoff.wav" volume={0.5} dur={20} />
      {/* PAYOFF close: shimmer on the loop rhyme (S6B starts 1609) */}
      <Sfx from={1609} src="sfx/shimmer.wav" volume={0.4} dur={56} />
    </AbsoluteFill>
  );
};
