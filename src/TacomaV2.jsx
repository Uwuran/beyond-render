import React from 'react';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame, interpolate, spring} from 'remotion';
import TOKENS from './tokens-ep30.json';

// EP30 v2 — TACOMA NARROWS rebuild (Ricky 2026-12-12: v1 visuals failed
// mid-episode — B5 flutter was one empty cream diagram ~6 s, the theories
// plate read as a wooden rope bridge, captions static, camera holding).
// WHAT CHANGES vs v1 (brief: hidden_files/ep30-fix-brief.md):
//  - B5 flutter -> 4-STEP SEQUENCE (wind pushes -> deck twists -> tilted
//    deck catches more wind -> cables snap), each step its own plate +
//    camera move + step chip. The 2.6x RS1 hold is DELETED.
//  - B4 theories -> 2 REAL SCENES: cracked concrete close-up (suspect 1)
//    then a steel bridge standing steady in the wind (suspect 2 fails).
//  - B6 Tubby -> 2 SHOTS: wreckage wide, then close-up of the car with
//    the driver crawling away and the dog in the window.
//  - CAPTIONS KINETIC: word-by-word spring pop on each word's start,
//    hero words scale up + amber + glow while spoken, pill lifts on hero.
//  - CAMERA CINEMATIC: one planned continuous move per beat/sub-step,
//    never static; no hold longer than 1 s anywhere.
// WHAT STAYS from v1 (verified strong): B1 hook, B2 opening day, B3
// breaking-second freeze, B7 reframe, B8 loop-back; script v3 verbatim;
// ElevenLabs Jay VO take 1; "Aphelion" music; mix-final.wav (already
// atempo-1.00887-compensated — the composition audio, do NOT re-apply).
// LOOK: gaya-3D grammar, teal-navy + amber, storm grey signal colour.
// FACT NOTE: the deck never looped — torsional twist is a wave (one edge
// up, other down, travelling along the deck). The v1 corkscrew plates
// stay on disk as record (plate-twist-v1-corkscrew.jpg); the new
// flutter-2 plate was verified to show a wave, not a loop.
const SB = TOKENS.sentenceBounds; // [[start,end] x13] seconds
const F = (sec) => Math.round(sec * 30);
export const EP30_FRAMES = 1624; // patched from tokens: round((52.32+1.8)*30)
const TOTAL = EP30_FRAMES;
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
// word lookups use alignedWords (ElevenLabs word timings):
const WORDS = TOKENS.alignedWords || TOKENS.words;
const wordAtS = (sent, w) => {
  const [s0, s1] = SB[sent - 1];
  const hit = WORDS.find((x) => normW(x.word) === normW(w) && x.start >= s0 - 0.05 && x.start <= s1 + 0.05);
  return hit ? hit.start : null;
};
// LIVING CAMERA: decisive scale jump at a keyword frame — 1.0 -> 1.12x
// over `len` frames, then holds (a punch-in, not a glide).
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
// drifting dust motes (transform-only, AC13) — the motion carrier.
// Warm gold in sunlit beats, pale blue-grey in the storm.
// frozenFrame pins the drift (RS6).
const Dust = ({frame, count = 20, speed = 0.5, frozenFrame = null, tint = 'gold'}) => {
  const fr = frozenFrame !== null ? frozenFrame : frame;
  const col = tint === 'pale' ? 'rgba(200,215,235,0.9)' : 'rgba(245,198,107,0.9)';
  const glow = tint === 'pale' ? 'rgba(160,190,230,0.6)' : 'rgba(245,180,80,0.7)';
  return (
    <div style={{position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', zIndex: 3}}>
      {Array.from({length: count}).map((_, i) => {
        const x = ((i * 173 + fr * 0.35 * speed) % 760) - 20;
        const y = ((i * 211 + fr * (0.25 + (i % 3) * 0.12) * speed) % 1320) - 20;
        const r = 1.6 + (i % 3) * 1.0;
        const o = 0.15 + 0.35 * Math.abs(Math.sin(fr / 14 + i * 1.7));
        return <div key={i} style={{position: 'absolute', left: 0, top: 0, width: r, height: r, borderRadius: '50%', background: col, boxShadow: `0 0 6px ${glow}`, opacity: o, transform: `translate(${x}px, ${y}px)`}} />;
      })}
    </div>
  );
};
// rising bubbles (B6 wreckage only): small circles climbing from the
// sunken deck, transform-only (AC13). frozenFrame pins them (RS6).
const Bubbles = ({frame, count = 12, frozenFrame = null, left = 0, top = 0, size = 720, height = 1280}) => {
  const fr = frozenFrame !== null ? frozenFrame : frame;
  return (
    <div style={{position: 'absolute', left, top, width: size, height, overflow: 'hidden', pointerEvents: 'none', zIndex: 3}}>
      {Array.from({length: count}).map((_, i) => {
        const rise = ((i * 97 + fr * (0.9 + (i % 4) * 0.35)) % (height + 60)) - 30;
        const x = ((i * 151) % (size - 40)) + 20 + Math.sin(fr / 12 + i * 2.1) * 8;
        const r = 2.5 + (i % 3) * 1.8;
        const o = 0.18 + 0.3 * Math.abs(Math.sin(fr / 16 + i));
        return <div key={i} style={{position: 'absolute', left: 0, top: 0, width: r * 2, height: r * 2, borderRadius: '50%', border: '1.5px solid rgba(200,225,245,0.85)', background: 'rgba(180,215,240,0.12)', opacity: o, transform: `translate(${x}px, ${height - rise}px)`}} />;
      })}
    </div>
  );
};
// diagonal wind streaks (NS2: the wind itself, the episode's carrier).
// Thin pale streaks racing diagonally, transform-only (AC13).
// frozenFrame pins them (RS6 / B3 freeze).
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
// breaking-second marker (B3 freeze): a pulsing amber ring + dot at
// the twist's failure point, visible from the freeze frame on. The
// pulse is the one living thing during the freeze (AC8).
const Marker = ({frame, atF, left = 360, top = 620}) => {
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
// pulsing glow over the twisting deck (B1/B8) — the impossible detail
// literally glowing in the storm. Opacity breathes (NS2: hook chip glow).
const SourceGlow = ({frame, frozenFrame = null, left = 160, top = 560, size = 420}) => {
  const fr = frozenFrame !== null ? frozenFrame : frame;
  const pulse = 0.5 + 0.5 * Math.sin(fr / 11);
  return (
    <div style={{position: 'absolute', left, top, width: size, height: size * 1.3, zIndex: 3, pointerEvents: 'none',
      background: 'radial-gradient(ellipse at center, rgba(245,198,107,0.28) 0%, rgba(245,198,107,0.10) 45%, rgba(245,198,107,0) 70%)',
      opacity: 0.55 + 0.45 * pulse}} />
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
// NS3 counter — hero number arrives in decaying steps, ends exactly on
// the target; arrives at 1.4x shrinking to rest, once per film.
const Counter = ({frame, atF, target, label}) => {
  const t = Math.max(0, frame - atF);
  const val = t === 0 ? 0 : Math.round(target * (1 - Math.exp(-t / 8)));
  const sc = 1 + 0.4 * (1 - ramp(frame, atF, 12));
  const op = ramp(frame, atF, 6);
  if (op <= 0) return null;
  return (
    <div style={{position: 'absolute', left: 36, top: 140, zIndex: 6, background: 'rgba(6,18,31,0.93)', color: '#F5C66B', fontFamily: FONT, fontWeight: 800, fontSize: 25, padding: '9px 17px', borderRadius: 10, border: '2px solid rgba(245,198,107,0.75)', opacity: op, transform: `scale(${sc})`, whiteSpace: 'nowrap'}}>
      {val.toLocaleString('en-US')} {label}
    </div>
  );
};

// ---------- beat boundaries from sentence starts + J-CUT (+15f) ----------
const BS = SB.map((s) => F(s[0])); // start frame of each sentence
// J-CUT: picture cut = sentence start + 15f (0.5 s); audio leads picture.
const C2 = BS[2] + 15;  // S3  — B1 -> B2 (S1-S2 -> S3-S4)
const C3 = BS[4] + 15;  // S5  — B2 -> B3 (S3-S4 -> S5-S6)
const C4 = BS[6] + 15;  // S7  — B3 -> B4 (S5-S6 -> S7-S8)
const C5 = BS[8] + 15;  // S9  — B4 -> B5 (S7-S8 -> S9-S10)
const C6 = BS[10] + 15; // S11 — B5 -> B6 (S9-S10 -> S11)
const C7 = BS[11] + 15; // S12 — B6 -> B7 (S11 -> S12)
const C8 = BS[12] + 15; // S13 — B7 -> B8 (S12 -> S13)
const WRIBBON = wordAtS(1, 'ribbon');
const WSWAYED = wordAtS(4, 'swayed');
const WTWIST = wordAtS(6, 'twisting');
const WVIOLENT = wordAtS(6, 'violently');
const W40 = wordAtS(6, '40');
const WCONSTR = wordAtS(7, 'construction');
const WEXPL7 = wordAtS(7, 'explain');
const WEXPL8 = wordAtS(8, 'explain');
const WGROW = wordAtS(8, 'growing');
const WFLUTTER = wordAtS(9, 'flutter');
const WFED = wordAtS(10, 'fed');
const WTORE = wordAtS(10, 'tore');
const WTUBBY = wordAtS(11, 'Tubby');
const WMAGIC = wordAtS(12, 'magic');
const WPHYS = wordAtS(12, 'physics');
const fOf = (w, fb) => (w != null ? F(w) : fb);
// v2 sub-boundaries (global frames, verified against tokens):
const B4B = BS[7] + 15;              // 908 — B4a -> B4b (S8 picture cut)
const B5S2 = fOf(WFLUTTER, 1142);    // 1142 — step 1 -> step 2 ("flutter")
const B5S3 = fOf(WFED, 1202);        // 1202 — step 2 -> step 3 ("fed")
const B5S4 = fOf(WTORE, 1267);       // 1267 — step 3 -> step 4 ("tore")
const B6B = fOf(WTUBBY, 1380);       // 1380 — B6a -> B6b ("Tubby")

// ---------- B1 HOOK (S1-S2): plate-twist. UNCHANGED from v1 (verified
// strong). Camera: PUSH-IN FAST. Punch on "ribbon".
const BeatB1 = ({frame}) => {
  const dur = C2;
  const ribbonF = fOf(WRIBBON, 52);
  const gallopF = fOf(wordAtS(2, 'Galloping'), 199);
  const pulse = 0.5 + 0.5 * Math.sin(frame / 9);
  return (
    <Stage frame={frame} dur={dur} from={1.30} to={1.55} origin="50% 45%"
      scaleFn={(fr) => punch(fr, ribbonF, 8)}
      scene={<Bg src="bgimg-ep30/plate-twist.jpg" />}>
      <SourceGlow frame={frame} />
      <WindStreaks frame={frame} count={16} speed={1.2} />
      <Dust frame={frame} count={20} speed={0.5} />
      <Chip frame={frame} f={-6} left={36} top={140} size={23} glow={`0 0 ${12 + 16 * pulse}px rgba(245,198,107,0.65)`}>A BRIDGE TWISTED LIKE A RIBBON</Chip>
      <Chip frame={frame} f={BS[1]} left={36} top={200} color="#8FD8C9">NOVEMBER 7, 1940</Chip>
      <Chip frame={frame} f={gallopF} left={36} top={260} color="#8FD8C9">NICKNAMED "GALLOPING GERTIE"</Chip>
      <Grade color="rgba(245,166,35,0.08)" opacity={1} />
    </Stage>
  );
};

// ---------- B2 OPENING DAY (S3-S4): plate-opening. UNCHANGED from v1.
// Camera: LATERAL PAN SLOW in two pushes (AC6). Punch on "swayed".
const BeatB2 = ({frame}) => {
  const start = C2;
  const f = frame - start;
  const dur = C3 - start;
  const swayedF = fOf(WSWAYED, 189) - start;
  const panX = f < dur * 0.55
    ? interpolate(f, [0, dur * 0.55], [0, -35], clamp)
    : interpolate(f, [dur * 0.55, dur], [-35, -60], clamp);
  return (
    <Stage frame={f} dur={dur} from={1.25} to={1.25} origin="50% 50%" panX={0}
      panFn={() => panX}
      scaleFn={(fr) => punch(fr, swayedF, 8)}
      scene={<Bg src="bgimg-ep30/plate-opening.jpg" />}>
      <Dust frame={f} count={22} speed={0.55} />
      <WindStreaks frame={f} count={6} speed={0.4} opacity={0.16} />
      <Chip frame={f} f={-15} left={36} top={140}>OPENED JULY 1940</Chip>
      <Chip frame={f} f={swayedF} left={36} top={200} color="#8FD8C9">IT ALREADY SWAYED</Chip>
      <Grade color="rgba(245,200,120,0.06)" opacity={1} />
    </Stage>
  );
};

// ---------- B3 WARNING + BREAKING SECOND (S5-S6): plate-twist-macro.
// UNCHANGED from v1 (verified strong). TEMUKAN DETIK RUSAKNYA freeze
// 30f at "twisting" + slow replay, "THE BREAKING SECOND" chip, pulsing
// marker, "40 MPH" counter.
const BeatB3 = ({frame}) => {
  const start = C3;
  const f = frame - start;
  const dur = C4 - start;
  const twistF = fOf(WTWIST, 131) - start;
  const freezeEnd = twistF + 30;
  const frozen = f >= twistF;
  const scaleAt = (fr) => {
    if (fr < twistF) return 1.15 + 0.15 * ramp(fr, 0, twistF);
    if (fr < freezeEnd) return 1.30;
    return 1.30 + 0.15 * ramp(fr, freezeEnd, dur - freezeEnd);
  };
  return (
    <Stage frame={f} dur={dur} from={1.0} to={1.0} origin="50% 45%"
      scaleFn={scaleAt}
      scene={<Bg src="bgimg-ep30/plate-twist-macro.jpg" />}>
      <WindStreaks frame={f} count={16} speed={1.3} frozenFrame={frozen ? twistF : null} />
      <Dust frame={f} count={16} speed={0.4} frozenFrame={frozen ? twistF : null} />
      <Marker frame={f} atF={twistF} left={360} top={620} />
      <Counter frame={f} atF={fOf(W40, 62) - start} target={40} label="MPH" />
      <Chip frame={f} f={twistF} left={36} top={200} color="#FF6B5E">THE BREAKING SECOND</Chip>
      <Grade color="rgba(20,40,90,0.12)" opacity={1} />
    </Stage>
  );
};

// ---------- B4 TWO FAILED THEORIES — v2: TWO REAL SCENES, not one
// split plate. (a) S7: cracked concrete pier close-up — the "weak
// construction" suspect, camera DOLLY-IN on the crack. (b) S8: a steel
// bridge standing perfectly level in a howling storm — the "wind alone"
// suspect fails as visual proof, camera TRACKING along the steady deck.
// Each theory chip is struck through the moment the VO says it "didn't /
// couldn't explain". THREAD: wind streaks + dust carry over from B3.
const BeatB4a = ({frame}) => {
  const start = C4;
  const f = frame - start;
  const dur = B4B - start;
  const constrF = fOf(WCONSTR, 16) - start;
  const expl7F = fOf(WEXPL7, 60) - start;
  return (
    <Stage frame={f} dur={dur} from={1.25} to={1.50} origin="50% 50%"
      scaleFn={(fr) => punch(fr, constrF, 8)}
      scene={<Bg src="bgimg-ep30/plate-theories-concrete.jpg" />}>
      <Dust frame={f} count={18} speed={0.45} tint="pale" />
      <WindStreaks frame={f} count={14} speed={1.1} />
      <Chip frame={f} f={-15} left={36} top={140} out={expl7F}>SUSPECT 1 — WEAK CONSTRUCTION?</Chip>
      <Chip frame={f} f={expl7F} left={36} top={140} color="#FF6B5E" strike>SUSPECT 1 — WEAK CONSTRUCTION?</Chip>
      <Grade color="rgba(20,40,90,0.15)" opacity={1} />
    </Stage>
  );
};
const BeatB4b = ({frame}) => {
  const start = B4B;
  const f = frame - start;
  const dur = C5 - start;
  const expl8F = fOf(WEXPL8, 215) - start;
  const growF = fOf(WGROW, 258) - start;
  const panX = mapRange(f, 0, dur, -20, -55);
  return (
    <Stage frame={f} dur={dur} from={1.20} to={1.35} origin="50% 50%" panX={0}
      panFn={() => panX}
      scaleFn={(fr) => punch(fr, growF, 8)}
      scene={<Bg src="bgimg-ep30/plate-theories-wind.jpg" />}>
      <Dust frame={f} count={18} speed={0.45} tint="pale" />
      <WindStreaks frame={f} count={14} speed={1.1} />
      <Chip frame={f} f={-15} left={36} top={140} out={expl8F}>SUSPECT 2 — JUST THE WIND?</Chip>
      <Chip frame={f} f={expl8F} left={36} top={140} color="#FF6B5E" strike>SUSPECT 2 — JUST THE WIND?</Chip>
      <Chip frame={f} f={growF} left={36} top={200} color="#8FD8C9">BUT THE BRIDGE STANDS STILL</Chip>
      <Grade color="rgba(20,40,90,0.15)" opacity={1} />
    </Stage>
  );
};
const BeatB4 = ({frame}) => (frame < B4B ? <BeatB4a frame={frame} /> : <BeatB4b frame={frame} />);

// ---------- B5 MECHANISM — v2: 4-STEP SEQUENCE, one plate + one camera
// move + one step chip per step. No hold anywhere; every step moves
// continuously. Steps (global frames): 1 wind pushes 1083-1142,
// 2 deck twists 1142-1202, 3 tilt catches more wind 1202-1267,
// 4 tears apart 1267-1341. THREAD: wind streaks + dust carry across
// all four steps (same params, so the wind never stops).
const B5_STEPS = [
  {plate: 'bgimg-ep30/plate-flutter-1.jpg', from: 1.15, to: 1.35, origin: '50% 50%', label: 'STEP 1 · THE WIND PUSHES', chip: null, chipColor: '#8FD8C9', panX: -15, panY: 0, panYFrom: 0, shake: false},
  {plate: 'bgimg-ep30/plate-flutter-2.jpg', from: 1.20, to: 1.45, origin: '50% 45%', label: 'STEP 2 · THE DECK TWISTS', chip: 'AEROELASTIC FLUTTER', chipColor: '#F5C66B', panX: 15, panY: 0, panYFrom: 0, shake: false},
  {plate: 'bgimg-ep30/plate-flutter-3.jpg', from: 1.15, to: 1.40, origin: '50% 60%', label: 'STEP 3 · THE TILT CATCHES MORE WIND', chip: 'WIND + BRIDGE FED EACH OTHER', chipColor: '#8FD8C9', panX: 0, panY: 25, panYFrom: -25, shake: false},
  {plate: 'bgimg-ep30/plate-flutter-4.jpg', from: 1.18, to: 1.38, origin: '50% 55%', label: 'STEP 4 · IT TEARS APART', chip: null, chipColor: '#FF6B5E', panX: 0, panY: 0, panYFrom: 0, shake: true},
];
const B5_BOUNDS = [0, 59, 119, 184, 258]; // beat-local step boundaries
const BeatB5 = ({frame}) => {
  const start = C5;
  const f = frame - start;
  const dur = C6 - start;
  let si = 0;
  if (f >= 184) si = 3; else if (f >= 119) si = 2; else if (f >= 59) si = 1;
  const st = B5_STEPS[si];
  const lf = f - B5_BOUNDS[si];
  const sdur = B5_BOUNDS[si + 1] - B5_BOUNDS[si];
  const arc = st.panX !== 0 ? mapRange(lf, 0, sdur, si === 1 ? -15 : 0, st.panX) : 0;
  return (
    <Stage frame={lf} dur={sdur} from={st.from} to={st.to} origin={st.origin}
      panX={0} panY={st.panY} panYFrom={st.panYFrom}
      panFn={st.panX !== 0 ? () => arc : null}
      scaleFn={st.shake ? (fr) => punch(fr, 0, 6, 0.10) : null}
      scene={<Bg src={st.plate} />}>
      <WindStreaks frame={f} count={12} speed={0.9} />
      <Dust frame={f} count={16} speed={0.4} />
      <Chip frame={lf} f={0} left={36} top={140} size={21} color={st.chipColor}>{st.label}</Chip>
      {st.chip && <Chip frame={lf} f={0} left={36} top={200} color={st.chipColor}>{st.chip}</Chip>}
      <Grade color="rgba(245,166,35,0.08)" opacity={1} />
    </Stage>
  );
};

// ---------- B6 SCALE REVEAL — v2: TWO SHOTS. (a) S11 first half:
// wreckage wide, pull-back, "NOBODY DIED". (b) At "Tubby": cut to the
// close-up — the driver crawling away, the dog waiting in the car —
// push-in, the emotional beat. THREAD: bubbles rise in (a); dust
// carries into (b).
const BeatB6a = ({frame}) => {
  const start = C6;
  const f = frame - start;
  const dur = B6B - start;
  return (
    <Stage frame={f} dur={dur} from={1.35} to={1.10} origin="50% 50%"
      scene={<Bg src="bgimg-ep30/plate-wreckage.jpg" />}>
      <Bubbles frame={f} count={10} />
      <Dust frame={f} count={18} speed={0.5} tint="pale" />
      <Chip frame={f} f={-15} left={36} top={140}>NOBODY DIED</Chip>
      <Grade color="rgba(60,120,220,0.08)" opacity={1} />
    </Stage>
  );
};
const BeatB6b = ({frame}) => {
  const start = B6B;
  const f = frame - start;
  const dur = C7 - start;
  return (
    <Stage frame={f} dur={dur} from={1.15} to={1.45} origin="50% 60%"
      scaleFn={(fr) => punch(fr, 0, 8, 0.08)}
      scene={<Bg src="bgimg-ep30/plate-tubby.jpg" />}>
      <Dust frame={f} count={18} speed={0.5} tint="pale" />
      <Chip frame={f} f={0} left={36} top={200} color="#8FD8C9">BUT A DOG NAMED TUBBY DID</Chip>
      <Grade color="rgba(60,120,220,0.08)" opacity={1} />
    </Stage>
  );
};
const BeatB6 = ({frame}) => (frame < B6B ? <BeatB6a frame={frame} /> : <BeatB6b frame={frame} />);

// ---------- B7 REFRAME (S12): plate-physics. UNCHANGED from v1.
// Camera: PUSH-IN SLOW + gentle arc. Punch on "physics".
const BeatB7 = ({frame}) => {
  const start = C7;
  const f = frame - start;
  const dur = C8 - start;
  const magicF = fOf(WMAGIC, 48) - start;
  const physF = fOf(WPHYS, 72) - start;
  const arc = mapRange(f, 0, dur, -20, 20);
  return (
    <Stage frame={f} dur={dur} from={1.08} to={1.30} origin="50% 50%" panX={0}
      panFn={() => arc}
      scaleFn={(fr) => punch(fr, physF, 8)}
      scene={<Bg src="bgimg-ep30/plate-physics.jpg" />}>
      <WindStreaks frame={f} count={12} speed={1.0} />
      <Dust frame={f} count={18} speed={0.5} />
      <Chip frame={f} f={magicF} left={36} top={140}>IT WASN'T MAGIC</Chip>
      <Chip frame={f} f={physF} left={36} top={200} color="#8FD8C9">IT WAS PHYSICS</Chip>
      <Grade color="rgba(245,166,35,0.08)" opacity={1} />
    </Stage>
  );
};

// ---------- B8 PAYOFF (S13): plate-twist again, settling to frame-1's
// EXACT framing. UNCHANGED from v1. AC5 snap+settle, RS6 freeze-orbit.
const BeatB8 = ({frame}) => {
  const start = C8;
  const f = frame - start;
  const dur = TOTAL - start;
  const s13F = BS[12] - start;
  const frozen = f >= s13F;
  const trailScale = (() => {
    if (f < 1) return 1.30;
    return 1.34 - 0.04 * ramp(f, 1, 12);
  })();
  const arc = mapRange(f, 0, dur, -40, 40);
  return (
    <AbsoluteFill style={{overflow: 'hidden', backgroundColor: '#0A1E2A'}}>
      <div style={{position: 'absolute', inset: 0, transform: `scale(${trailScale}) translate(${arc}px, 0px)`, transformOrigin: '50% 45%'}}>
        <Bg src="bgimg-ep30/plate-twist.jpg" />
      </div>
      <SourceGlow frame={f} frozenFrame={frozen ? s13F : null} />
      <WindStreaks frame={f} count={16} speed={1.2} frozenFrame={frozen ? s13F : null} />
      <Dust frame={f} count={20} speed={0.5} frozenFrame={frozen ? s13F : null} />
      <Chip frame={f} f={-15} left={36} top={140} size={21}>WHAT DO YOU THINK HAPPENED?</Chip>
      <Grade color="rgba(245,166,35,0.08)" opacity={1} />
    </AbsoluteFill>
  );
};

// ---------- captions KINETIC (v2 — Ricky: "jangan statik, lebih
// mutakhir"): every word pops in with its own spring on its own start
// time (scale 0.4 -> 1 with overshoot + 8px rise); the spoken word
// keeps the luminance pill; HERO words scale to 1.28x + amber + glow
// while spoken; the pill lifts 6px on a hero word. One system, RS7:
// base fontSize 38 in the 720-stage = 57px at 1080p (>=56px).
const normWord = (s) => s.toLowerCase().replace(/[^a-z0-9']/g, '');
const HERO_STYLE = {
  ribbon: {color: '#F5C66B', textShadow: '0 0 12px rgba(245,198,107,0.8)'},
  flutter: {color: '#F5C66B', textShadow: '0 0 12px rgba(245,198,107,0.8)'},
  twisting: {color: '#F5C66B', textShadow: '0 0 12px rgba(245,198,107,0.8)'},
  violently: {color: '#F5C66B', textShadow: '0 0 12px rgba(245,198,107,0.8)'},
  growing: {color: '#F5C66B', textShadow: '0 0 12px rgba(245,198,107,0.8)'},
  apart: {color: '#F5C66B', textShadow: '0 0 12px rgba(245,198,107,0.8)'},
  Tubby: {color: '#F5C66B', textShadow: '0 0 12px rgba(245,198,107,0.8)'},
  magic: {color: '#F5C66B', textShadow: '0 0 12px rgba(245,198,107,0.8)'},
  physics: {color: '#F5C66B', textShadow: '0 0 12px rgba(245,198,107,0.8)'},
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

export const TacomaV2 = () => {
  const frame = useCurrentFrame();
  let beat = null;
  if (frame < C2) beat = <BeatB1 frame={frame} />;
  else if (frame < C3) beat = <BeatB2 frame={frame} />;
  else if (frame < C4) beat = <BeatB3 frame={frame} />;
  else if (frame < C5) beat = <BeatB4 frame={frame} />;
  else if (frame < C6) beat = <BeatB5 frame={frame} />;
  else if (frame < C7) beat = <BeatB6 frame={frame} />;
  else if (frame < C8) beat = <BeatB7 frame={frame} />;
  else beat = <BeatB8 frame={frame} />;
  return (
    <AbsoluteFill style={{backgroundColor: '#000'}}>
      <style>{`@font-face { font-family: 'Montserrat'; src: url(${FONT_URL}) format('truetype'); font-weight: 800; font-style: normal; font-display: swap; }`}</style>
      <div style={{position: 'absolute', width: 720, height: 1280, transform: 'scale(1.5)', transformOrigin: 'top left'}}>
        {beat}
        <Grain frame={frame} />
        <Captions />
      </div>
      <Audio src={staticFile('voice-ep30/mix-final.wav')} volume={1} />
    </AbsoluteFill>
  );
};
