import React from 'react';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame, interpolate, spring} from 'remotion';
import TOKENS from './tokens-ep30.json';

// EP30 — TACOMA NARROWS (Galloping Gertie), 7 Nov 1940. Grammar
// (signal-hunt skeleton): hook on the twisting deck -> opening day
// (July 1940, brand-new bridge) -> the warning (40 mph wind, the deck
// starts twisting) -> TEMUKAN DETIK RUSAKNYA: the breaking second
// frozen + slow replay on the twist macro -> two failed theories
// (weak construction / wind alone, both struck through) -> mechanism
// (aeroelastic flutter, wind + bridge feeding each other) -> scale
// reveal (nobody died — but a dog named Tubby did) -> reframe (it
// wasn't magic, it was physics) -> open-question payoff over the
// loop-back frame (frame 1 framing: plate-twist at B1's exact frame-0
// scale/origin, reached by a one-frame snap + settle tail, AC5).
// LOOK: gaya-3D grammar standard look (teal-navy + amber, storm grey
// as the episode's signal colour).
// HERO EXPLAINER PLATES: the twisting deck (plate-twist, frame 1) +
// the twist macro (plate-twist-macro, breaking-second freeze) + the
// flutter mechanism diagram (plate-mechanism). Beat boundaries derive
// from the shipped ElevenLabs tokens (TOKENS.sentenceBounds) with a
// J-CUT (+15f): every beat's picture cut happens 0.5 s (15f) AFTER its
// opening sentence starts, so the next sentence's audio leads the
// picture. Captions stay on token timing (never shifted).
// ONE-THREAD-CONTINUES: at every beat cut at least one thread
// continues — the wind streaks / dust drift / chip zone carries
// across; the thread is stated per cut in a comment.
// Camera modes per beat: B1 push-in fast | B2 lateral pan slow (two
// pushes) | B3 macro locked + FREEZE + slow replay | B4 dive/selam |
// B5 macro locked (RS1 punch-in 1.0->1.6->2.6x inside) | B6 pull-back
// slow | B7 push-in slow + arc | B8 snap-settle + freeze-orbit.
// No two consecutive beats share mode + speed class.
// LIVING CAMERA (Ricky 2026-12-09 19:49 — hard rule): EVERY landing
// word/keyword triggers ONE decisive camera action — implemented as a
// small scale jump (1.0->1.12x over 6-10f) at the keyword frame on top
// of the beat's base move: ribbon (B1), swayed (B2), FREEZE on
// "twisting" (B3, the breaking second — the freeze IS the action),
// construction + growing (B4), RS1 punch-in + flutter (B5), Tubby
// (B6), physics (B7), freeze-orbit on "happened" (B8). A beat whose
// camera only glides constantly = KAKU = FAIL.
// Lighting passport: cold storm amber in B1/B3/B8; warm sunny amber
// in B2 (opening day); dark storm grey in B4; cold steel blue + amber
// rim in B5/B6; warm amber again in B7/B8. Painted figures carry the
// people (the opening-day crowds in plate-opening; the 1940s car on
// the macro plate; no flat vector human duplicates next to painted
// plates). The acting layer is the wind itself: streaks, the twisting
// deck, flying debris (painted), the abandoned car.
// HUNT #14: AC1 entry 12f/opacity 6f, AC4 stagger 1-3f, NO visible
// spring anywhere (no CenterChip this episode — the payoff is one
// plain chip + loop-back; AC3 satisfied by absence), AC5 snap+tail
// on loop-back, AC6 two-push pan, AC7 crisp steps no blur, AC8 every
// hold keeps one living thing (wind streaks, dust drift, marker
// pulse), RS1 once in B5, RS4 hold >=1s on the "40 MPH" counter and
// on the "THE BREAKING SECOND" chip, RS5 hero mechanism beat >=3s
// (B5 = ~8.6 s), RS6 freeze-orbit on S13, RS7 caption 38px in the
// 720-stage = 57px at 1080p, NS2 keywords act their meaning
// ("ribbon" glows amber in S1; "NO ANIMAL" replaced by struck-through
// theories), NS3 counter "40" in decaying steps, NS5 phrase exit one
// word/frame overlapping next entry ~2f.
// EDGE-GAP LESSON (Ep23 B2 run-4): max on-screen shift < scale
// overflow — pan values below keep shift <= 75px at scale 1.25
// (overflow 90px/side); pans run negative or zero, never positive past
// the margin.
// FACT NOTE (script): the cable-failure sequence was more complex than
// a single cable snap (a cable band slipped; suspender cables failed)
// — the script never presents the simplified snap as fact. The two
// v1 plates that rendered the deck as a full corkscrew loop were
// replaced (plate-twist-v1-corkscrew.jpg, plate-twist-macro-v1-
// corkscrew.jpg kept on disk as record): the real failure was a
// torsional twist — one edge up, the other down, travelling as a wave
// — never a loop.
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
// diagonal wind streaks (NS2: the wind itself, the episode's carrier —
// replaces Ep29's sound rings). Thin pale streaks racing diagonally,
// transform-only (AC13). frozenFrame pins them (RS6 / B3 freeze).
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
const WTUBBY = wordAtS(11, 'Tubby');
const WMAGIC = wordAtS(12, 'magic');
const WPHYS = wordAtS(12, 'physics');
const fOf = (w, fb) => (w != null ? F(w) : fb);

// ---------- B1 HOOK (S1-S2): plate-twist. Frame 1 = the deck rippling
// and tilting like a wave in the storm, amber light shaft through the
// clouds, choppy water below. Camera: PUSH-IN FAST. LIVING CAMERA:
// punch on "ribbon".
// THREAD IN: frame 1 (the twist + wind streaks + glow are born here).
const BeatB1 = ({frame}) => {
  const dur = C2;
  const ribbonF = fOf(WRIBBON, 52);
  const gallopF = fOf(wordAtS(2, 'Galloping'), 199);
  const pulse = 0.5 + 0.5 * Math.sin(frame / 9); // NS2: source glow breathes
  return (
    <Stage frame={frame} dur={dur} from={1.30} to={1.55} origin="50% 45%"
      scaleFn={(fr) => punch(fr, ribbonF, 8)}
      scene={<Bg src="bgimg-ep30/plate-twist.jpg" />}>
      <SourceGlow frame={frame} />
      <WindStreaks frame={frame} count={16} speed={1.2} />
      <Dust frame={frame} count={20} speed={0.5} />
      {/* hook chip f=-6: already partway at frame 0, visible in frame 1 */}
      <Chip frame={frame} f={-6} left={36} top={140} size={23} glow={`0 0 ${12 + 16 * pulse}px rgba(245,198,107,0.65)`}>A BRIDGE TWISTED LIKE A RIBBON</Chip>
      <Chip frame={frame} f={BS[1]} left={36} top={200} color="#8FD8C9">NOVEMBER 7, 1940</Chip>
      <Chip frame={frame} f={gallopF} left={36} top={260} color="#8FD8C9">NICKNAMED "GALLOPING GERTIE"</Chip>
      <Grade color="rgba(245,166,35,0.08)" opacity={1} />
    </Stage>
  );
};

// ---------- B2 OPENING DAY (S3-S4): plate-opening. The brand-new
// bridge on a sunny day: 1940s cars crossing, crowds waving on both
// shores, calm water. Camera: LATERAL PAN SLOW in two pushes (AC6).
// THREAD: the wind streaks + dust carry over from B1 (the same bridge,
// now calm); chip zone (top 140) carries the sentence.
// EDGE: pan runs NEGATIVE (0 -> -35 -> -60) at scale 1.25 — max
// on-screen shift 60*1.25 = 75px < 90px overflow (Ep23 B2 lesson).
// LIVING CAMERA: punch on "swayed".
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
// The deck close-up: an abandoned 1940s car on the tilting roadway,
// cables straining. TEMUKAN DETIK RUSAKNYA: at "twisting" the picture
// FREEZES for 30f (1.0 s) — camera holds, overlays pin, the amber
// marker pulses on the failure point and the "THE BREAKING SECOND"
// chip lands (the mix tick at "violently" fires inside the freeze) —
// then a slow push-in re-scan to the beat end. Camera: MACRO LOCKED +
// FREEZE + slow replay. LIVING CAMERA: the freeze IS the decisive
// action on "twisting"/"violently" (no punch — a punch would break
// the freeze).
// THREAD: wind streaks + dust carry over from B2 (the calm is over —
// the same wind, now violent); chip zone carries the sentence.
// RS4: the "40 MPH" counter holds from the "40" word to the beat end.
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

// ---------- B4 TWO FAILED THEORIES (S7-S8): plate-theories. Split
// plate: cracked concrete pier (left) vs wind arrows battering a
// bridge (right). Camera: DIVE/selam down into the storm, settling
// on the split. LIVING CAMERA: punch on "construction" + punch on
// "growing" (each theory's fail stamp lands with the punch).
// THREAD: wind streaks carry over from B3 (the same storm, now
// interrogated); the twist macro's amber marker echoes in the chip
// zone. Each theory chip is struck through the moment the VO says it
// "didn't / couldn't explain" — plain chip out, struck chip in.
const BeatB4 = ({frame}) => {
  const start = C4;
  const f = frame - start;
  const dur = C5 - start;
  const constrF = fOf(WCONSTR, 16) - start;
  const expl7F = fOf(WEXPL7, 60) - start;
  const expl8F = fOf(WEXPL8, 215) - start;
  const growF = fOf(WGROW, 258) - start;
  return (
    <Stage frame={f} dur={dur} from={1.15} to={1.42} origin="50% 55%" panYFrom={40} panY={-40}
      scaleFn={(fr) => punch(fr, constrF, 8) * punch(fr, growF, 8)}
      scene={<Bg src="bgimg-ep30/plate-theories.jpg" />}>
      <Dust frame={f} count={18} speed={0.45} tint="pale" />
      <WindStreaks frame={f} count={14} speed={1.1} />
      <Chip frame={f} f={-15} left={36} top={140} out={expl7F}>SUSPECT 1 — WEAK CONSTRUCTION?</Chip>
      <Chip frame={f} f={expl7F} left={36} top={140} color="#FF6B5E" strike>SUSPECT 1 — WEAK CONSTRUCTION?</Chip>
      <Chip frame={f} f={BS[7] - start} left={36} top={200} color="#8FD8C9" out={expl8F}>SUSPECT 2 — JUST THE WIND?</Chip>
      <Chip frame={f} f={expl8F} left={36} top={200} color="#FF6B5E" strike>SUSPECT 2 — JUST THE WIND?</Chip>
      <Grade color="rgba(20,40,90,0.15)" opacity={1} />
    </Stage>
  );
};

// ---------- B5 MECHANISM (S9-S10): plate-mechanism. The flutter
// mechanism diagram: a wing-like deck cross-section with amber
// wind-flow arrows, the feedback loop drawn as a cycle. Camera:
// MACRO LOCKED + RS1 jump-cut punch-in 1.0->1.6->2.6x (hard steps at
// S9 start +40f/+85f, ticks in the mix at the same times), once per
// episode. THREAD: the wind streaks carry over from B4 (the wind's
// arrows -> the diagram's arrows); dust keeps drifting.
// LIVING CAMERA: RS1 punch-in jumps + punch on "flutter".
const BeatB5 = ({frame}) => {
  const start = C5;
  const f = frame - start;
  const dur = C6 - start;
  const flutF = fOf(WFLUTTER, 59) - start;
  const fedF = fOf(WFED, 119) - start;
  // RS1 steps at S9 start +40f/+85f (beat-local 25/70). Origin 55% 50%
  // centres the 2.6x hold on the deck + the converging wind arrows
  // (the diagram's densest point) — origin 50% 60% left the hold on
  // mostly blank cream (local QC 2026-12-12, frame 43s).
  const punchStep = f < 25 ? 1.0 : f < 70 ? 1.6 : 2.6;
  return (
    <Stage frame={f} dur={dur} from={1.18} to={1.18} origin="55% 50%"
      scaleFn={() => punchStep * punch(f, flutF, 8)}
      scene={<Bg src="bgimg-ep30/plate-mechanism.jpg" />}>
      <WindStreaks frame={f} count={12} speed={0.9} />
      <Dust frame={f} count={16} speed={0.4} />
      <Chip frame={f} f={flutF} left={36} top={140}>AEROELASTIC FLUTTER</Chip>
      <Chip frame={f} f={fedF} left={36} top={200} color="#8FD8C9">WIND + BRIDGE FED EACH OTHER</Chip>
      <Grade color="rgba(245,166,35,0.08)" opacity={1} />
    </Stage>
  );
};

// ---------- B6 SCALE REVEAL (S11): plate-wreckage. The broken deck
// in the water, the standing tower, a tiny red boat for scale — the
// human cost is one dog. Camera: PULL-BACK SLOW. THREAD: bubbles rise
// from the sunken deck (the wreck's breath); dust carries over from
// B5. LIVING CAMERA: punch on "Tubby".
const BeatB6 = ({frame}) => {
  const start = C6;
  const f = frame - start;
  const dur = C7 - start;
  const tubbyF = fOf(WTUBBY, 39) - start;
  return (
    <Stage frame={f} dur={dur} from={1.35} to={1.10} origin="50% 50%"
      scaleFn={(fr) => punch(fr, tubbyF, 8)}
      scene={<Bg src="bgimg-ep30/plate-wreckage.jpg" />}>
      <Bubbles frame={f} count={10} />
      <Dust frame={f} count={18} speed={0.5} tint="pale" />
      <Chip frame={f} f={-15} left={36} top={140}>NOBODY DIED</Chip>
      <Chip frame={f} f={tubbyF} left={36} top={200} color="#8FD8C9">BUT A DOG NAMED TUBBY DID</Chip>
      <Grade color="rgba(60,120,220,0.08)" opacity={1} />
    </Stage>
  );
};

// ---------- B7 REFRAME (S12): plate-physics. The deck mid-twist in
// a wind tunnel, airflow lines showing the force. Camera: PUSH-IN
// SLOW + gentle arc. THREAD: wind streaks carry over from B6 (the
// wreck's water -> the tunnel's wind); dust drift continues.
// LIVING CAMERA: punch on "physics".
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
// EXACT framing (scale 1.30, origin 50% 45% — B1 frame-0 scale/origin).
// AC5: one-frame snap (B7 end 1.30 -> twist 1.34) + 0.4 s settle tail
// to 1.30. RS6: during S13 the streaks/dust freeze while the camera
// arcs (bullet-time freeze-orbit, arc -40..40px). LIVING CAMERA:
// freeze-orbit on "happened" (S13).
// THREAD: wind streaks + dust + glow carry over from B7; the twist
// returns — the same deck as frame 1, now with the question
// unanswered in a new way.
// TEXT-COLLISION FIX (Ep23 B8 lesson): the payoff chip lands at top
// 140 alone — no other chips are on screen in B8.
const BeatB8 = ({frame}) => {
  const start = C8;
  const f = frame - start;
  const dur = TOTAL - start;
  const s13F = BS[12] - start; // S13 starts — freeze begins (beat-local -15: already frozen)
  const frozen = f >= s13F;
  // loop-back: frame 0 holds B7's end framing (1.30), frame 1 snaps to
  // 1.34, then settles to 1.30 over 12f (0.4 s)
  const trailScale = (() => {
    if (f < 1) return 1.30;
    return 1.34 - 0.04 * ramp(f, 1, 12);
  })();
  // freeze-orbit arc: -40..40px across the loop-back, on-screen 52px
  // at scale 1.30 < 108px overflow — full-bleed safe.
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

// ---------- captions: ONE system (Ricky 2026-12-05 final spec) —
// Montserrat ExtraBold, dark smoked pill rgba(28,28,32,0.58), luminance
// frost on the spoken word, upcoming words 82% white, pop spring, no
// outline. RS7: fontSize 38 in the 720-stage = 57px at 1080p (>=56px).
// NS2: hero word "ribbon" glows amber-gold. NS5: the outgoing phrase
// fades over 4f overlapping the next entry.
const normWord = (s) => s.toLowerCase().replace(/[^a-z0-9']/g, '');
const HERO_STYLE = {
  ribbon: {color: '#F5C66B', textShadow: '0 0 12px rgba(245,198,107,0.8)'},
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

export const Tacoma = () => {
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
