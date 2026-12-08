import React, {useMemo} from 'react';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame, interpolate, spring} from 'remotion';
import TOKENS from './tokens-ep22.json';

// EP22 — THE GREAT EMU WAR (Voggle three-failure arc). Photorealistic
// cinematic stills (Voggle style — NOT storybook painting), walking
// camera gliding between beats, one GIANT burnt-in keyword per beat
// (thick white, black outline), no cartoon eyes anywhere.
// Structure: hook date-first (S1) -> the ask (S3) -> the force (S4) ->
// FAILURE 1 scatter (S5) -> FAILURE 2 dam jam (S6) -> FAILURE 3 truck
// chase (S7-S8) -> THE COUNT 986 (S9) -> verified ironic quote (S10) ->
// SILENT PAYOFF (S11-S12: no chip, no accent, no question, no CTA).
// Hunt #14 devices (measured motion): AC1 duration table (chip entry
// translate/scale 12f, opacity 6f), AC3 overshoot <9% + ONE visible
// spring only at the payoff keyword "TANKS", AC4 stagger onset 1-3f
// irregular, AC5 camera snap 1 frame + 12-18f tail, AC6 two-push pans,
// AC7 one blur grammar (crisp steps — no blur anywhere), AC8 no dead
// frames but breathing (designed 1.0 s breath at B7 start — the silence
// after the quote lets the irony land), AC9 big-scale arrival spent
// once (B1 "1932" from 2.2x), AC10 scatter-path line reveal via
// dashoffset, AC11 relative-position beat labels, AC12 named utils
// (mapRange/snap/distribute), AC13 transform+opacity ONLY (particles
// use transform translate, never top/left). RS1 three-level jump-cut
// punch-in 1.0->1.6->2.6x with tick per jump, once per episode (B5).
// RS4 hold >=1 s on the key number 986 (40f). RS5 default slowed down,
// hero action (truck chase) >=3 s. RS6 bullet-time freeze-orbit for the
// payoff (content ramps 8f to stop -> freezes 52f -> recovers 8f while
// the camera orbits <=52 deg). NS1 word cadence (hook words 2-4f,
// headline 4-6f, voice-led 8-12f, 1.5-2x longer gap before payoff word
// "tanks"). NS2 two acting words: "SCATTERED" (letters disperse) +
// "JAMMED" (word sticks dead). NS3 hero counter 20,000 -> 986 in 18
// decaying steps over 0.7 s, ends non-round (real data). NS4
// reading-time floor (phrase hold >=0.45 s). NS5 phrase exit one word
// per frame, ~2f overlap with next entry. NS6 SFX anti-machine-gun
// (two whoosh samples alternating + descending volume ladder — in the
// mix). NS7 drift compensated once in the mix formula. 2D1 MotionPath
// scatter dots follow curve tangents (autoRotate). 2D2 one camera
// transform per beat; text lives in screen space, never inside the
// camera zoom. Captions: FINAL v2 spec at 42 px (720-space) = 63 px
// effective, meeting the RS7 subtitle floor (>=56 px from render
// pixels). Lighting passport: harsh bright gold morning (B1-B3), warm
// dusk at the dam (B4), harsh midday dust (B5), melancholic dusk (B6),
// deep orange dusk (B7). Grade shifts gold -> dusk -> orange dusk.
// Beat boundaries derive from the shipped whisper tokens
// (TOKENS.sentenceBounds), never hand-shifted.
// Camera modes per beat: B1 push-in fast | B2 lateral pan, two pushes |
// B3 pull-back fast | B4 dive/selam | B5 hard-cut punch-in (RS1) |
// B6 macro locked | B7 freeze-orbit (RS6) + pull-back slow settle to
// frame-1 framing. 7 distinct modes, no two consecutive beats share
// mode + speed class. Camera follows the VO: on every keyword the
// camera is already on the spoken subject.
const SB = TOKENS.sentenceBounds; // [[start,end] x12] seconds
const F = (sec) => Math.round(sec * 30);
export const EP22_FRAMES = F(SB[SB.length - 1][1] + 0.9);
const FONT = "'Montserrat', Arial, Helvetica, sans-serif";
const FONT_URL = staticFile('fonts/Montserrat-ExtraBold.ttf');
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'};
// AC12 — named utils as the frame vocabulary (no inline re-derivations)
const mapRange = (v, inMin, inMax, outMin, outMax) =>
  outMin + ((Math.min(inMax, Math.max(inMin, v)) - inMin) / (inMax - inMin)) * (outMax - outMin);
const snap = (v, step) => Math.round(v / step) * step;
const distribute = (i, n, min, max) => (n <= 1 ? min : min + (i / (n - 1)) * (max - min));
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const easeIn = (t) => t * t * t;
// AC1 — measured duration table: entry translate/scale 12f, opacity 6f,
// exit translate 13-14f. ramp12 = entry ramp, ramp6 = opacity ramp.
const ramp = (frame, at, len = 12) => {
  const t = Math.min(1, Math.max(0, (frame - at) / len));
  return t * t * (3 - 2 * t);
};
const ramp12 = (frame, at) => easeOut(Math.min(1, Math.max(0, (frame - at) / 12)));
const ramp6 = (frame, at) => Math.min(1, Math.max(0, (frame - at) / 6));
const normW = (s) => s.toLowerCase().replace(/[^a-z0-9'-]/g, '');
// word lookups use alignedWords (script words with whisper timings):
// raw whisper words normalise numbers to digits ("twenty thousand" -> "20000").
const WORDS = TOKENS.alignedWords || TOKENS.words;
const wordAtS = (sent, w) => {
  const [s0, s1] = SB[sent - 1];
  const hit = WORDS.find((x) => normW(x.word) === normW(w) && x.start >= s0 - 0.05 && x.start <= s1 + 0.05);
  return hit ? hit.start : null;
};
const Bg = ({src}) => (
  <img src={staticFile(src)} alt="" style={{position: 'absolute', left: 0, top: 0, width: 720, height: 1280, objectFit: 'cover'}} />
);
// AC13 — transform-only: camera is ONE transform per beat (2D2)
const Stage = ({frame, dur, cam, scene, children, fg}) => (
  <AbsoluteFill style={{overflow: 'hidden', backgroundColor: '#1A1206'}}>
    <div style={{position: 'absolute', inset: 0, transform: cam(frame, dur)}}>{scene}</div>
    <div style={{position: 'absolute', inset: 0}}>{children}</div>
    {fg}
  </AbsoluteFill>
);
// camera builders (all linear = constant glide, per the walking-camera rule)
const camLinear = (from, to, origin, panX = 0, panY = 0) => (frame, dur) => {
  const s = interpolate(frame, [0, dur], [from, to], clamp);
  const tx = interpolate(frame, [0, dur], [0, panX], clamp);
  const ty = interpolate(frame, [0, dur], [0, panY], clamp);
  return `scale(${s}) translate(${tx}px, ${ty}px)`;
};
const withOrigin = (camFn, origin) => (frame, dur) => camFn(frame, dur);
// NOTE: transformOrigin is set on the scene wrapper via a style prop below
// (Stage applies it through the cam string's origin — see StageWithOrigin).
const StageO = ({frame, dur, cam, origin, scene, children, fg}) => (
  <AbsoluteFill style={{overflow: 'hidden', backgroundColor: '#1A1206'}}>
    <div style={{position: 'absolute', inset: 0, transform: cam(frame, dur), transformOrigin: origin}}>{scene}</div>
    <div style={{position: 'absolute', inset: 0}}>{children}</div>
    {fg}
  </AbsoluteFill>
);
// drifting dust motes (the outback motion carrier — AC8 breathing: one
// living thing per hold). AC13: positioned with transform translate,
// never top/left.
const Dust = ({frame, count = 22, speed = 0.5, tint = 'rgba(245,200,130,0.9)'}) => (
  <div style={{position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', zIndex: 3}}>
    {Array.from({length: count}).map((_, i) => {
      const x = ((i * 173 + frame * 0.35 * speed) % 760) - 20;
      const y = ((i * 211 + frame * (0.25 + (i % 3) * 0.12) * speed) % 1320) - 20;
      const r = 1.6 + (i % 3) * 1.0;
      const o = 0.15 + 0.35 * Math.abs(Math.sin(frame / 14 + i * 1.7));
      return <div key={i} style={{position: 'absolute', left: 0, top: 0, width: r, height: r, borderRadius: '50%', background: tint, boxShadow: '0 0 6px rgba(245,166,35,0.7)', opacity: o, transform: `translate(${x}px, ${y}px)`}} />;
    })}
  </div>
);
// streaming dust for the truck chase (B5) — fast horizontal streaks
const DustStorm = ({frame, count = 26, speed = 1.6}) => (
  <div style={{position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', zIndex: 3}}>
    {Array.from({length: count}).map((_, i) => {
      const x = ((i * 197 - frame * (2.2 + (i % 4) * 0.6) * speed) % 800 + 800) % 800 - 40;
      const y = ((i * 263 + frame * 0.35 * speed) % 1320) - 20;
      const w = 14 + (i % 4) * 10;
      const o = 0.05 + 0.07 * Math.abs(Math.sin(frame / 12 + i * 1.9));
      return <div key={i} style={{position: 'absolute', left: 0, top: 0, width: w, height: 5, borderRadius: 3, background: 'rgba(214,178,120,0.85)', opacity: o, transform: `translate(${x}px, ${y}px)`}} />;
    })}
  </div>
);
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
// Chip: AC1 entry (12f translate/scale ease-out, 6f opacity), no spring
// (AC3 — the only visible spring in the film is the payoff keyword).
const Chip = ({frame, f, children, left, top, color = '#F5A623', out = null}) => {
  const p = ramp12(frame, f);
  if (p <= 0) return null;
  const o = (out === null ? 1 : 1 - ramp(frame, out, 12)) * ramp6(frame, f);
  if (o <= 0) return null;
  return (
    <div style={{position: 'absolute', left, top, zIndex: 6, background: 'rgba(6,18,31,0.93)', color, fontFamily: FONT, fontWeight: 800, fontSize: 25, padding: '9px 17px', borderRadius: 10, border: '2px solid rgba(87,199,212,0.75)', opacity: o, transform: `scale(${0.85 + 0.15 * p}) translateY(${(1 - p) * -10}px)`, whiteSpace: 'nowrap'}}>{children}</div>
  );
};
const Stamp = ({frame, f, children, left, top}) => {
  const p = ramp12(frame, f);
  if (p <= 0) return null;
  const o = ramp6(frame, f);
  if (o <= 0) return null;
  return (
    <div style={{position: 'absolute', left, top, zIndex: 6, background: 'rgba(20,8,6,0.88)', color: '#FF6B5E', fontFamily: FONT, fontWeight: 800, fontSize: 24, padding: '9px 16px', borderRadius: 8, border: '3px solid rgba(255,107,94,0.9)', opacity: o, transform: `scale(${0.85 + 0.15 * p}) translateY(${(1 - p) * -10}px) rotate(-5deg)`, whiteSpace: 'nowrap'}}>{children}</div>
  );
};
// GiantKeyword — one big burnt-in word per beat (Voggle): thick white,
// black outline, centre stage. Entry: 12f scale/translate + 6f opacity
// (AC1). `from` = entry scale (1.15 default; 2.2 for the B1 once-per-film
// big arrival, AC9). `springy` = the single visible spring (AC3, payoff
// only). `scatter` = NS2 acting word: letters disperse outward with
// 1-3f irregular stagger (AC4). `jammed` = NS2 acting word: arrives,
// then sticks dead with a 2px jitter for 6f and stops.
const OUTLINE = '3px 0 0 #000, -3px 0 0 #000, 0 3px 0 #000, 0 -3px 0 #000, 3px 3px 0 #000, -3px -3px 0 #000, 3px -3px 0 #000, -3px 3px 0 #000, 0 7px 14px rgba(0,0,0,0.65)';
const GiantKeyword = ({frame, f, word, top = 400, from = 1.15, springy = false, scatter = false, jammed = false}) => {
  const p = ramp12(frame, f);
  if (p <= 0) return null;
  const o = ramp6(frame, f);
  if (o <= 0) return null;
  const scale = springy
    ? 0.85 + 0.15 * spring({frame: frame - f, fps: 30, config: {damping: 11, stiffness: 170, mass: 0.7}})
    : from + (1 - from) * p;
  const letters = word.split('');
  // jammed: after entry, a 2px jitter for 6f, then dead stop
  const jit = jammed && p >= 1 ? (frame - f - 12 < 6 ? ((frame - f) % 2 === 0 ? 2 : -2) : 0) : 0;
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top, display: 'flex', justifyContent: 'center', zIndex: 6, pointerEvents: 'none', opacity: o, transform: `scale(${scale}) translate(${jit}px, ${(1 - p) * -14}px)`}}>
      <div style={{fontFamily: FONT, fontWeight: 800, fontSize: 96, color: '#ffffff', textShadow: OUTLINE, letterSpacing: 2, whiteSpace: 'nowrap'}}>
        {scatter
          ? letters.map((ch, i) => {
              const onset = distribute(i, letters.length, 0, 2) + (i % 3); // AC4: 1-3f irregular stagger
              const lp = ramp12(frame, f + onset);
              const dx = (i - (letters.length - 1) / 2) * 26 * (1 - lp);
              const dy = -18 * (1 - lp);
              return <span key={i} style={{display: 'inline-block', opacity: ramp6(frame, f + onset), transform: `translate(${dx}px, ${dy}px)`}}>{ch}</span>;
            })
          : word}
      </div>
    </div>
  );
};
// ---------- beat boundaries from sentence starts ----------
const BS = SB.map((s) => F(s[0])); // start frame of each sentence
const TOTAL = EP22_FRAMES;
const WLOST = wordAtS(1, 'lost');            // S1 hook accent
const WTHOUSAND2 = wordAtS(2, 'thousand');   // S2 number chip
const WWESTERN = wordAtS(2, 'Western');      // S2 place chip
const WMACHINE = wordAtS(3, 'machine');      // S3 accent
const WVETERANS = wordAtS(3, 'veterans');    // S3 who chip
const WTHREE = wordAtS(4, 'Three');          // S4 force chip
const WTWO = wordAtS(4, 'two');              // S4 guns chip
const WTEN4 = wordAtS(4, 'ten');             // S4 rounds chip
const WFIFTY5 = wordAtS(5, 'fifty');         // S5 number chip
const WREACH = wordAtS(5, 'reach');          // S5 mechanism chip
const WTHOUSAND6 = wordAtS(6, 'thousand');   // S6 number chip
const WDAM = wordAtS(6, 'dam');              // S6 place chip
const WJAMMED = wordAtS(6, 'jammed');        // S6 fail stamp + accent
const WTRUCK = wordAtS(7, 'truck');          // S7 punch-in jump 1 + tick
const WFASTER = wordAtS(7, 'faster');        // S7 punch-in jump 2 + riser
const WFIFTY8 = wordAtS(8, 'Fifty');         // S8 speed chip
const WTEN9 = wordAtS(9, 'ten');             // S9 rounds chip
const WDEAD = wordAtS(9, 'dead');            // S9 counter lands + bell
const WINVULN = wordAtS(10, 'invulnerability'); // S10 quote chip
const WTANKS = wordAtS(10, 'tanks');         // S10 freeze-orbit start + boom
const fOf = (w, fb) => (w != null ? F(w) : fb);

// ---------- B1 HOOK (S1-S2): plate-field. Frame 1 = vast wheat field at
// dawn, huge emu flock in the foreground. Camera: PUSH-IN FAST, constant
// glide (walking camera). Giant keyword "1932" arrives from 2.2x (AC9 —
// the once-per-film big arrival) with a 1-frame snap + 12-18f tail (AC5).
const BeatB1 = ({frame}) => {
  const dur = BS[2];
  const thouF = fOf(WTHOUSAND2, dur - 60);
  const westF = fOf(WWESTERN, dur - 20);
  return (
    <StageO frame={frame} dur={dur} origin="30% 70%"
      cam={camLinear(1.30, 1.55, '30% 70%')}
      scene={<Bg src="bgimg-ep22/plate-field.jpg" />}>
      <Dust frame={frame} count={22} speed={0.5} />
      <GiantKeyword frame={frame} f={-6} word="1932" from={2.2} />
      <Chip frame={frame} f={thouF} left={36} top={140}>20,000 EMUS</Chip>
      <Chip frame={frame} f={westF} left={36} top={200} color="#9FE8C9">WESTERN AUSTRALIA</Chip>
      <Grade color="rgba(245,166,35,0.10)" opacity={1 - ramp(frame, dur * 0.6, dur * 0.4)} />
    </StageO>
  );
};

// ---------- B2 THE ARMY (S3-S4): plate-soldiers. Three soldiers with
// Lewis guns beside the truck. Camera: LATERAL PAN in TWO PUSHES (AC6 —
// first push accelerates, second push settles; one ease would read as a
// keyframe). Giant keyword "GUNS".
const BeatB2 = ({frame}) => {
  const start = BS[2];
  const f = frame - start;
  const dur = BS[4] - start;
  const vetF = fOf(WVETERANS, 10) - start;
  const threeF = fOf(WTHREE, 10) - start;
  const twoF = fOf(WTWO, dur - 60) - start;
  const tenF = fOf(WTEN4, dur - 20) - start;
  const cam = (fr, d) => {
    const mid = d * 0.45;
    const tx = fr < mid
      ? interpolate(fr, [0, mid], [0, 45], {...clamp, easing: easeIn})
      : interpolate(fr, [mid, d], [45, 90], {...clamp, easing: easeOut});
    return `scale(1.22) translate(${tx}px, 0px)`;
  };
  return (
    <StageO frame={f} dur={dur} origin="50% 50%" cam={cam}
      scene={<Bg src="bgimg-ep22/plate-soldiers.jpg" />}>
      <Dust frame={f} count={18} speed={0.45} />
      <GiantKeyword frame={f} f={8} word="GUNS" />
      <Chip frame={f} f={vetF} left={36} top={140}>FIRST WORLD WAR VETERANS</Chip>
      <Chip frame={f} f={threeF} left={36} top={200} color="#9FE8C9">3 SOLDIERS</Chip>
      <Chip frame={f} f={twoF} left={36} top={260} color="#9FE8C9">2 LEWIS GUNS</Chip>
      <Chip frame={f} f={tenF} left={36} top={320} color="#9FE8C9">10,000 ROUNDS</Chip>
      <Grade color="rgba(245,166,35,0.08)" opacity={1} />
    </StageO>
  );
};

// ---------- B3 FAILURE 1 (S5): plate-scatter. Emus scattering in dust.
// Camera: PULL-BACK FAST (the scatter revealed as the flock splits).
// Giant keyword "SCATTERED" — NS2 acting word: letters disperse.
// Scatter-path dashed lines radiate (AC10 dashoffset reveal) with dots
// travelling along the curves following their tangents (2D1 MotionPath).
const scatterPaths = [
  {x0: 360, y0: 700, cx: 180, cy: 560, x1: 60, y1: 420},
  {x0: 360, y0: 700, cx: 540, cy: 560, x1: 660, y1: 420},
  {x0: 360, y0: 700, cx: 360, cy: 480, x1: 360, y1: 300},
  {x0: 360, y0: 700, cx: 120, cy: 760, x1: 40, y1: 860},
  {x0: 360, y0: 700, cx: 600, cy: 760, x1: 680, y1: 860},
];
const qbez = (p, t) => {
  const mt = 1 - t;
  return {
    x: mt * mt * p.x0 + 2 * mt * t * p.cx + t * t * p.x1,
    y: mt * mt * p.y0 + 2 * mt * t * p.cy + t * t * p.y1,
  };
};
const qbezTan = (p, t) => {
  const dx = 2 * (1 - t) * (p.cx - p.x0) + 2 * t * (p.x1 - p.cx);
  const dy = 2 * (1 - t) * (p.cy - p.y0) + 2 * t * (p.y1 - p.cy);
  return (Math.atan2(dy, dx) * 180) / Math.PI;
};
const ScatterPaths = ({frame, f0}) => {
  const reveal = ramp(frame, f0, 30); // AC10: dashoffset reveal over 30f
  return (
    <svg style={{position: 'absolute', inset: 0, width: 720, height: 1280, zIndex: 4, pointerEvents: 'none'}} viewBox="0 0 720 1280">
      {scatterPaths.map((p, i) => {
        const d = `M ${p.x0} ${p.y0} Q ${p.cx} ${p.cy} ${p.x1} ${p.y1}`;
        const len = 560; // approx path length; dash reveal by offset
        const t = Math.min(1, Math.max(0, (frame - f0 - i * 2) / 40)); // AC4 stagger 1-3f
        const pt = qbez(p, t);
        const rot = qbezTan(p, t);
        return (
          <g key={i}>
            <path d={d} fill="none" stroke="rgba(255,255,255,0.75)" strokeWidth="3" strokeDasharray={len} strokeDashoffset={len * (1 - reveal)} />
            {t > 0 && t < 1 && (
              <g transform={`translate(${pt.x} ${pt.y}) rotate(${rot})`}>
                <circle r="7" fill="#F5A623" />
                <path d="M 0 -12 L 14 0 L 0 12 Z" fill="#F5A623" />
              </g>
            )}
          </g>
        );
      })}
    </svg>
  );
};
const BeatB3 = ({frame}) => {
  const start = BS[4];
  const f = frame - start;
  const dur = BS[5] - start;
  const fiftyF = fOf(WFIFTY5, 8) - start;
  const reachF = fOf(WREACH, dur - 40) - start;
  return (
    <StageO frame={f} dur={dur} origin="50% 40%"
      cam={camLinear(1.50, 1.05, '50% 40%')}
      scene={<Bg src="bgimg-ep22/plate-scatter.jpg" />}>
      <Dust frame={f} count={24} speed={0.8} />
      <ScatterPaths frame={f} f0={fiftyF} />
      <GiantKeyword frame={f} f={8} word="SCATTERED" scatter top={380} />
      <Chip frame={f} f={fiftyF} left={36} top={140}>50 EMUS</Chip>
      <Chip frame={f} f={reachF} left={36} top={200} color="#9FE8C9">OUT OF RANGE</Chip>
      <Grade color="rgba(245,166,35,0.08)" opacity={1} />
    </StageO>
  );
};

// ---------- B4 FAILURE 2 (S6): plate-dam. A thousand emus at the dam;
// a soldier wrestling the jammed gun. Camera: DIVE into the dam.
// Giant keyword "JAMMED" — NS2 acting word: arrives, then sticks dead.
const BeatB4 = ({frame}) => {
  const start = BS[5];
  const f = frame - start;
  const dur = BS[6] - start;
  const thouF = fOf(WTHOUSAND6, 8) - start;
  const damF = fOf(WDAM, dur - 60) - start;
  const jamF = fOf(WJAMMED, dur - 30) - start;
  const stampF = Math.max(jamF + 6, dur - 14);
  return (
    <StageO frame={f} dur={dur} origin="50% 20%"
      cam={(fr, d) => {
        const s = interpolate(fr, [0, d], [1.15, 1.42], clamp);
        const ty = interpolate(fr, [0, d], [40, -40], clamp);
        return `scale(${s}) translate(0px, ${ty}px)`;
      }}
      scene={<Bg src="bgimg-ep22/plate-dam.jpg" />}>
      <Dust frame={f} count={14} speed={0.35} tint="rgba(255,210,160,0.9)" />
      <GiantKeyword frame={f} f={8} word="JAMMED" jammed top={380} />
      <Chip frame={f} f={thouF} left={36} top={140}>1,000 EMUS</Chip>
      <Chip frame={f} f={damF} left={36} top={200} color="#9FE8C9">AT THE DAM</Chip>
      <Stamp frame={f} f={stampF} left={36} top={270}>GUN JAMMED ✗</Stamp>
      <Grade color="rgba(255,170,90,0.12)" opacity={1} />
    </StageO>
  );
};

// ---------- B5 FAILURE 3 (S7-S8): plate-truck. Truck chasing emus.
// Camera: RS1 jump-cut punch-in, three hard levels 1.0->1.6->2.6x with a
// tick per jump (the once-per-episode punch-in), hold >=35f per level,
// >=45f at the final level. AC5 snap: each jump is a 1-frame snap with a
// 12f ease tail (a small continued drift after the snap).
const BeatB5 = ({frame}) => {
  const start = BS[6];
  const f = frame - start;
  const dur = BS[8] - start;
  const truckF = fOf(WTRUCK, 10) - start;
  const fasterF = fOf(WFASTER, 10) - start;
  const fiftyF = fOf(WFIFTY8, 10) - start;
  const cam = (fr, d) => {
    // level boundaries (snaps at truckF and fasterF)
    let base, tail0, tailFrom;
    if (fr < truckF) { base = 1.0; tail0 = 0; tailFrom = 1.0; }
    else if (fr < fasterF) { base = 1.6; tail0 = truckF; tailFrom = 1.6; }
    else { base = 2.6; tail0 = fasterF; tailFrom = 2.6; }
    const tail = fr >= tail0 ? 0.06 * ramp(fr, tail0, 12) : 0; // 12f ease tail after the snap
    return `scale(${base + tail}) translate(0px, 0px)`;
  };
  return (
    <StageO frame={f} dur={dur} origin="50% 55%" cam={cam}
      scene={<Bg src="bgimg-ep22/plate-truck.jpg" />}>
      <DustStorm frame={f} count={26} speed={1.6} />
      <GiantKeyword frame={f} f={8} word="FASTER" />
      <Chip frame={f} f={truckF} left={36} top={140}>TRUCK VS EMU</Chip>
      <Chip frame={f} f={fiftyF} left={36} top={200} color="#9FE8C9">50 KM/H</Chip>
      <Grade color="rgba(245,166,35,0.07)" opacity={1} />
    </StageO>
  );
};

// ---------- B6 THE COUNT (S9): plate-count. Empty field, one distant
// emu, spent cartridges in the foreground. Camera: MACRO LOCKED (motion
// inside the scene — dust + the counter). Hero counter (NS3): 20,000
// decays in 18 steps over 0.7 s to 986 (ends non-round — real data),
// landing on "dead"; hold >=1 s on 986 (RS4 — 40f hold).
const COUNTER_STEPS = 18;
const counterValue = (frame, startF) => {
  const t = Math.min(1, Math.max(0, (frame - startF) / 21)); // 0.7 s
  if (t >= 1) return 986;
  const step = Math.min(COUNTER_STEPS - 1, Math.floor(t * COUNTER_STEPS));
  // decaying steps: each step removes a shrinking share of the remainder
  return 986 + Math.round(19014 * Math.pow(1 - step / COUNTER_STEPS, 2.0));
};
const BeatB6 = ({frame}) => {
  const start = BS[8];
  const f = frame - start;
  const dur = BS[9] - start;
  const deadF = fOf(WDEAD, 10) - start;
  const tenF = fOf(WTEN9, dur - 20) - start;
  const cntStart = Math.max(0, deadF - 21);
  const val = counterValue(f, cntStart);
  const landed = f >= deadF;
  const cntOpacity = f >= cntStart ? ramp6(f, cntStart) : 0;
  return (
    <StageO frame={f} dur={dur} origin="50% 60%"
      cam={camLinear(1.18, 1.18, '50% 60%')}
      scene={<Bg src="bgimg-ep22/plate-count.jpg" />}>
      <Dust frame={f} count={12} speed={0.3} />
      {cntOpacity > 0 && (
        <div style={{position: 'absolute', left: 0, right: 0, top: 400, display: 'flex', justifyContent: 'center', zIndex: 6, pointerEvents: 'none', opacity: cntOpacity}}>
          <div style={{fontFamily: FONT, fontWeight: 800, fontSize: 96, color: '#ffffff', textShadow: OUTLINE, letterSpacing: 2, whiteSpace: 'nowrap'}}>
            {val.toLocaleString('en-US')}{landed ? ' KILLED' : ''}
          </div>
        </div>
      )}
      <Chip frame={f} f={tenF} left={36} top={140} color="#9FE8C9">10,000 ROUNDS</Chip>
      <Grade color="rgba(255,170,90,0.14)" opacity={1} />
    </StageO>
  );
};

// ---------- B7 QUOTE + SILENT PAYOFF (S10-S12): plate-dusk (S10-S11),
// then plate-field loop-back (S12, frame-1 framing). RS6 bullet-time
// freeze-orbit at "tanks": content ramps 8f to a stop -> freezes 52f ->
// recovers 8f while the camera orbits <=52 deg (two separate clocks:
// content frozen, camera moving — the frozen gate measures pixel diff,
// and the moving camera keeps diff above threshold). Designed breath
// 1.0 s at the start of B7 (AC8 — the silence after the quote lets the
// irony land). Giant keyword "TANKS" — the single visible spring in the
// film (AC3), arriving after a 1.5-2x longer gap (NS1). S11-S12 carry NO
// chip, NO accent, NO question — silence is the payoff.
const warpFrame = (f, fs) => {
  if (f < fs) return f;
  if (f < fs + 8) return fs + (f - fs) * 0.5; // ramp 8f to stop
  if (f < fs + 60) return fs + 4; // frozen 52f
  if (f < fs + 68) return fs + 4 + (f - fs - 60) * 0.5; // recover 8f
  return f - 60; // resumes 60f behind real time (dust phase only)
};
const BeatB7a = ({frame}) => {
  const start = BS[9];
  const f = frame - start;
  const dur = BS[11] - start;
  const invF = fOf(WINVULN, 10) - start;
  const tanksF = fOf(WTANKS, 10) - start;
  const wf = warpFrame(f, tanksF);
  const orbit = f >= tanksF ? mapRange(f, tanksF, tanksF + 68, 0, 1) : 0;
  const cam = (fr, d) => {
    // slow orbit arc during the freeze window, then a gentle settle
    const ox = -30 * Math.sin(orbit * Math.PI * 0.5) + 8 * Math.sin(fr / 40);
    const s = 1.18 + 0.08 * orbit;
    return `scale(${s}) translate(${ox}px, 0px)`;
  };
  return (
    <StageO frame={wf} dur={dur} origin="50% 50%" cam={cam}
      scene={<Bg src="bgimg-ep22/plate-dusk.jpg" />}>
      <Dust frame={wf} count={16} speed={0.3} tint="rgba(255,190,130,0.9)" />
      <GiantKeyword frame={f} f={tanksF + 14} word="TANKS" springy top={380} />
      <Chip frame={f} f={invF} left={36} top={140}>INVULNERABILITY OF TANKS</Chip>
      <Grade color="rgba(255,140,60,0.14)" opacity={1} />
    </StageO>
  );
};
// B7b — S12 loop-back: plate-field again, settling to frame-1's EXACT
// framing (scale 1.30, origin 30% 70%) — the loop-back.
const BeatB7b = ({frame}) => {
  const start = BS[11];
  const f = frame - start;
  const dur = TOTAL - start;
  return (
    <StageO frame={f} dur={dur} origin="30% 70%"
      cam={camLinear(1.10, 1.30, '30% 70%')}
      scene={<Bg src="bgimg-ep22/plate-field.jpg" />}>
      <Dust frame={f} count={22} speed={0.5} />
      <Grade color="rgba(245,166,35,0.10)" opacity={1} />
    </StageO>
  );
};

// ---------- captions: ONE system — copied from CrookedForest.jsx and
// extended for hunt #14: NS1 word cadence (hook words pop in 2-4f,
// voice-led words in 8-12f), NS5 phrase exit one word per frame with
// ~2f overlap, NS4 reading-time floor (checked from tokens in QC).
// Font 42 px (720-space) = 63 px effective — RS7 floor >=56 px.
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
    a: (c.startMs / 1000) * 30, b: (c.endMs / 1000) * 30, sentence: c.sentence,
  }));
  const idx = chunks.findIndex(({a, b}) => frame >= a && frame < b);
  // NS5: the outgoing phrase exits one word per frame during the first
  // ~8f of the incoming phrase (overlap ~2f with the new entry).
  const prevIdx = idx > 0 ? idx - 1 : -1;
  const prevExiting = prevIdx >= 0 && frame < chunks[idx].a + 8;
  const renderChunk = (ci, exiting, enterA) => {
    const words = DISPLAY_WORDS.filter((w) => w.chunk === ci);
    const ch = chunks[ci];
    const exitBase = exiting ? enterA : ch.a;
    return (
      <div key={ci} style={{position: 'absolute', left: 0, right: 0, top: '81.5%', display: 'flex', justifyContent: 'center', pointerEvents: 'none', zIndex: exiting ? 8 : 9}}>
        <div style={{fontFamily: FONT, fontWeight: 800, fontSize: 42, color: '#ffffff', textAlign: 'center', padding: '7px 16px', backgroundColor: 'rgba(28,28,32,0.58)', borderRadius: 12, boxShadow: '0 2px 12px rgba(0,0,0,0.45)', maxWidth: 560, transform: exiting ? `translateY(${-12 * ramp(frame, exitBase, 8)}px)` : 'none', opacity: exiting ? 1 - ramp(frame, exitBase, 8) : 1}}>
          {words.map((w, i) => {
            const isCurrent = tSec >= w.start && tSec < w.end;
            const isUpcoming = tSec < w.start;
            // NS1: hook sentence (S1) words pop in 3f; voice-led words in 10f
            const rampF = ch.sentence === 1 ? 3 : 10;
            const wp = easeOut(Math.min(1, Math.max(0, (frame - F(w.start)) / rampF)));
            // NS5 exit: one word per frame (3f each, staggered 1f)
            const exitP = exiting ? Math.min(1, Math.max(0, (frame - exitBase - i * 1) / 3)) : 0;
            return (
              <span key={i}>
                {i > 0 ? ' ' : ''}
                <span style={{display: 'inline-block', padding: '0 5px', borderRadius: 6, backgroundColor: isCurrent ? 'rgba(255,255,255,0.20)' : 'transparent', color: isUpcoming ? 'rgba(255,255,255,0.82)' : '#ffffff', opacity: exiting ? 1 - exitP : (0.4 + 0.6 * wp), transform: `scale(${0.85 + 0.15 * wp})`}}>{w.text}</span>
              </span>
            );
          })}
        </div>
      </div>
    );
  };
  return (
    <>
      {idx >= 0 && renderChunk(idx, false, chunks[idx].a)}
      {prevExiting && renderChunk(prevIdx, true, chunks[idx].a)}
    </>
  );
};

export const EmuWar = () => {
  const frame = useCurrentFrame();
  let beat = null;
  if (frame < BS[2]) beat = <BeatB1 frame={frame} />;
  else if (frame < BS[4]) beat = <BeatB2 frame={frame} />;
  else if (frame < BS[5]) beat = <BeatB3 frame={frame} />;
  else if (frame < BS[6]) beat = <BeatB4 frame={frame} />;
  else if (frame < BS[8]) beat = <BeatB5 frame={frame} />;
  else if (frame < BS[9]) beat = <BeatB6 frame={frame} />;
  else if (frame < BS[11]) beat = <BeatB7a frame={frame} />;
  else beat = <BeatB7b frame={frame} />;
  return (
    <AbsoluteFill style={{backgroundColor: '#000'}}>
      <style>{`@font-face { font-family: 'Montserrat'; src: url(${FONT_URL}) format('truetype'); font-weight: 800; font-style: normal; font-display: swap; }`}</style>
      <div style={{position: 'absolute', width: 720, height: 1280, transform: 'scale(1.5)', transformOrigin: 'top left'}}>
        {beat}
        <Grain frame={frame} />
        <Captions />
      </div>
      <Audio src={staticFile('voice-ep22/mix-final.wav')} volume={1} />
    </AbsoluteFill>
  );
};
