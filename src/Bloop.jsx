import React from 'react';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame, interpolate, spring} from 'remotion';
import TOKENS from './tokens-ep29.json';

// EP29 — THE BLOOP (the sound louder than a blue whale). Grammar
// (signal-hunt skeleton): hook on the ocean cross-section -> detection
// (Navy hydrophones, 1997) -> triangulation to empty water -> suspect 1
// (a giant unknown animal) eliminated -> suspect 2 (no known animal can
// be that loud) eliminated -> listen closer (the sound rises, like
// tearing) -> pattern match (ice, not animal) -> icequake mechanism
// (glaciers calve, the sea rings) -> scale reveal (5,000 km) ->
// open-question payoff over the loop-back frame (frame 1 framing:
// plate-ocean at B1's exact frame-0 scale/origin, reached by a
// one-frame snap + settle tail, AC5). LOOK: gaya-3D grammar standard
// look (teal-navy + amber, deep-ocean blue as the episode's signal
// colour).
// HERO EXPLAINER PLATES: the ocean CROSS-SECTION (surface + water
// column + seabed + travelling sound rings in one painted plate, >=3
// depth layers) + the cracking-glacier hero macro (plate-icequake) +
// the icequake mechanism diagram (plate-mechanism). Scale reveal: a
// blue whale shrinking against the 5,000 km sound range (plate-scale).
// Beat boundaries derive from the shipped whisper tokens
// (TOKENS.sentenceBounds) with a J-CUT (§2d): every beat's picture cut
// happens 0.5 s (15f) AFTER its opening sentence starts, so the next
// sentence's audio leads the picture. Captions stay on token timing
// (never shifted). ONE-THREAD-CONTINUES (§2c): at every beat cut at
// least one thread continues — the sound rings / bubbles / dust drift
// / chip zone carries across; the thread is stated per cut in a comment.
// Camera modes per beat: B1 push-in fast | B2 lateral pan slow (two
// pushes) | B3 orbit-arc slow | B4 dive/selam | B5 macro locked (RS1
// punch-in 1.0->1.6->2.6x inside) | B6 pull-back slow | B7 push-in slow
// + arc | B8 snap-settle + freeze-orbit. 8 distinct modes, no two
// consecutive beats share mode + speed class. LIVING CAMERA (Ricky
// 2026-12-09 19:49 — hard rule): EVERY landing word/keyword triggers
// ONE decisive camera action (punch-in/snap) — implemented as a small
// scale jump (1.0->1.12x over 6-10f) at the keyword frame on top of
// the beat's base move: whale (B1), away (B2), America (B3), loud
// (B4), RS1 punch-in + rising (B5), kilometres (B6), continent (B7),
// heard (B8 freeze-orbit). A beat whose camera only glides constantly
// = KAKU = FAIL.
// Lighting passport: warm sunlit amber at the surface in B1/B8; cold
// deep blue in B2/B3/B4; cold ice blue + amber rim in B5/B6; warm
// amber again in B7/B8. Painted figures carry the people (none — no
// beat's VO mentions a person; Ep25/Ep27 lesson: no flat vector human
// duplicates next to painted plates). The acting layer is the sound
// itself: expanding wave rings, the cracking glacier, drifting
// plankton/bubbles, swaying hydrophone cables (painted).
// HUNT #14: AC1 entry 12f/opacity 6f, AC4 stagger 1-3f, NO visible
// spring anywhere (no CenterChip this episode — the payoff is one
// plain chip + loop-back; AC3 satisfied by absence), AC5 snap+tail
// on loop-back, AC6 two-push pan, AC7 crisp steps no blur, AC8 every
// hold keeps one living thing (ring pulse, bubble drift, ice-crack
// shimmer), RS1 once in B5, RS4 hold >=1s on the "50°S 100°W" chip
// and on the "5,000 KM" counter, RS5 hero mechanism beat >=3s
// (B5 = ~8 s, B6 = ~7 s), RS6 freeze-orbit on S12, RS7 caption 38px
// in the 720-stage = 57px at 1080p, NS2 keywords act their meaning
// ("LOUDER THAN A BLUE WHALE" ring pulse; caption word "whale" amber
// in S1; "NO ANIMAL THIS LOUD ✗" stamp strikes through), NS3 counter
// "5,000" in decaying steps, NS5 phrase exit one word/frame
// overlapping next entry ~2f.
// EDGE-GAP LESSON (Ep23 B2 run-4): max on-screen shift < scale
// overflow — pan values below keep shift <= 75px at scale 1.25
// (overflow 90px/side); pans run negative or zero, never positive past
// the margin.
const SB = TOKENS.sentenceBounds; // [[start,end] x12] seconds
const F = (sec) => Math.round(sec * 30);
export const EP29_FRAMES = 1828; // patched from tokens: round((60.02+0.9)*30)
const TOTAL = EP29_FRAMES;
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
// word lookups use alignedWords (script words with whisper timings):
// raw whisper words normalise numbers to digits ("thirty-eight" -> "38").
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
// drifting plankton motes + rising bubbles (transform-only, AC13) —
// the motion carrier. Warm gold in sunlit beats, pale blue in the deep.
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
// rising bubbles (B1/B5/B8): small circles climbing with a wobble,
// transform-only (AC13). frozenFrame pins them (RS6).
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
// expanding sound-wave rings (NS2: the impossible detail literally
// travelling through the water). Three rings, staggered, looping —
// transform scale + opacity fade only. frozenFrame pins them (RS6).
const SoundRings = ({frame, frozenFrame = null, left = 360, top = 700, maxR = 300}) => {
  const fr = frozenFrame !== null ? frozenFrame : frame;
  const period = 90; // frames per ring cycle
  return (
    <div style={{position: 'absolute', left, top, width: 0, height: 0, zIndex: 3, pointerEvents: 'none'}}>
      {[0, 1, 2].map((i) => {
        const ph = (fr + i * (period / 3)) % period;
        const t = ph / period;
        const r = 20 + t * maxR;
        return <div key={i} style={{position: 'absolute', left: -r, top: -r, width: r * 2, height: r * 2, borderRadius: '50%', border: `${3 - t * 1.5}px solid rgba(245,198,107,${0.75 * (1 - t)})`, opacity: 0.9 * (1 - t)}} />;
      })}
    </div>
  );
};
// pulsing glow over the sound source (B1/B8) — the impossible detail
// literally glowing in the deep. Opacity breathes (NS2: hook chip glow).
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
const C2 = BS[2] + 15; // S3  — B1 -> B2
const C3 = BS[3] + 15; // S4  — B2 -> B3
const C4 = BS[4] + 15; // S5  — B3 -> B4
const C5 = BS[6] + 15; // S7  — B4 -> B5
const C6 = BS[8] + 15; // S9  — B5 -> B6
const C7 = BS[10] + 15; // S11 — B6 -> B7
const C8 = BS[11] + 15; // S12 — B7 -> B8
const WWHALE = wordAtS(1, 'whale');
const WAWAY = wordAtS(3, 'away');
const WAMER = wordAtS(4, 'America');
const WLOUD = wordAtS(6, 'loud');
const WRISE = wordAtS(7, 'rising');
const WKM = wordAtS(10, 'kilometres');
const WCONT = wordAtS(11, 'continent');
const fOf = (w, fb) => (w != null ? F(w) : fb);

// ---------- B1 HOOK (S1-S2): plate-ocean. Frame 1 = the ocean
// cross-section: sunlit surface waves at top, the deep blue water
// column, the seabed below, glowing amber sound-wave rings expanding
// from a point in the deep. Camera: PUSH-IN FAST. LIVING CAMERA:
// punch on "whale".
// THREAD IN: frame 1 (the ocean + rings + bubbles are born here).
const BeatB1 = ({frame}) => {
  const dur = C2;
  const whaleF = fOf(WWHALE, 150);
  const pulse = 0.5 + 0.5 * Math.sin(frame / 9); // NS2: source glow breathes
  return (
    <Stage frame={frame} dur={dur} from={1.30} to={1.55} origin="50% 45%"
      scaleFn={(fr) => punch(fr, whaleF, 8)}
      scene={<Bg src="bgimg-ep29/plate-ocean.jpg" />}>
      <SourceGlow frame={frame} />
      <SoundRings frame={frame} left={360} top={700} />
      <Bubbles frame={frame} count={12} />
      <Dust frame={frame} count={20} speed={0.5} />
      {/* hook chip f=-6: already partway at frame 0, visible in frame 1 */}
      <Chip frame={frame} f={-6} left={36} top={140} glow={`0 0 ${12 + 16 * pulse}px rgba(245,198,107,0.65)`}>LOUDER THAN A BLUE WHALE</Chip>
      <Chip frame={frame} f={BS[1]} left={36} top={200} color="#8FD8C9">THE BLOOP — 1997</Chip>
      <Grade color="rgba(245,166,35,0.08)" opacity={1} />
    </Stage>
  );
};

// ---------- B2 DETECTION (S3): plate-hydrophones. A Navy hydrophone
// array: cables hanging into the deep, a listening buoy on the surface,
// a sonar screen glowing. Camera: LATERAL PAN SLOW in two pushes (AC6).
// THREAD: the sound rings + bubbles carry over from B1 (the same sound,
// now being listened to); chip zone (top 140) carries the sentence.
// EDGE: pan runs NEGATIVE (0 -> -35 -> -60) at scale 1.25 — max
// on-screen shift 60*1.25 = 75px < 90px overflow (Ep23 B2 lesson).
// LIVING CAMERA: punch on "away".
const BeatB2 = ({frame}) => {
  const start = C2;
  const f = frame - start;
  const dur = C3 - start;
  const awayF = fOf(WAWAY, 60) - start;
  const panX = f < dur * 0.55
    ? interpolate(f, [0, dur * 0.55], [0, -35], clamp)
    : interpolate(f, [dur * 0.55, dur], [-35, -60], clamp);
  return (
    <Stage frame={f} dur={dur} from={1.25} to={1.25} origin="50% 50%" panX={0}
      panFn={() => panX}
      scaleFn={(fr) => punch(fr, awayF, 8)}
      scene={<Bg src="bgimg-ep29/plate-hydrophones.jpg" />}>
      <Dust frame={f} count={22} speed={0.55} tint="pale" />
      <Bubbles frame={f} count={10} />
      <Chip frame={f} f={-15} left={36} top={140}>NAVY HYDROPHONES</Chip>
      <Chip frame={f} f={awayF} left={36} top={200} color="#8FD8C9">HEARD 5,000 KM AWAY</Chip>
      <Grade color="rgba(60,120,220,0.10)" opacity={1} />
    </Stage>
  );
};

// ---------- B3 TRIANGULATION (S4): plate-triangulation. A map of the
// South Pacific: three listening arcs converging on a red X at 50°S
// 100°W, distance rings spreading. Camera: ORBIT-ARC SLOW around the
// convergence point.
// THREAD: bubbles + dust drift carry over from B2 (the same ocean,
// now mapped); chip zone carries the sentence.
// EDGE: orbit pan 0 -> -60 x / 0 -> 25 y at scale 1.25 — on-screen
// 75px x, 31px y < 90px overflow (Ep23 B2 lesson).
// LIVING CAMERA: punch on "America".
const BeatB3 = ({frame}) => {
  const start = C3;
  const f = frame - start;
  const dur = C4 - start;
  const amerF = fOf(WAMER, 60) - start;
  const triF = fOf(wordAtS(4, 'triangulated'), 20) - start;
  const watF = fOf(wordAtS(4, 'water'), 80) - start;
  return (
    <Stage frame={f} dur={dur} from={1.25} to={1.25} origin="50% 50%" panX={-60} panY={25}
      scaleFn={(fr) => punch(fr, amerF, 8)}
      scene={<Bg src="bgimg-ep29/plate-triangulation.jpg" />}>
      <Dust frame={f} count={22} speed={0.55} tint="pale" />
      <SoundRings frame={f} left={360} top={640} maxR={220} />
      <Chip frame={f} f={triF} left={36} top={140}>50°S 100°W</Chip>
      <Chip frame={f} f={watF} left={36} top={200} color="#8FD8C9">EMPTY WATER</Chip>
      <Grade color="rgba(60,120,220,0.08)" opacity={1} />
    </Stage>
  );
};

// ---------- B4 MONSTER THEORY (S5-S6): plate-monster. A vast shadowy
// shape in the dark water, dwarfing a small blue whale beside it —
// the monster that was never found. Camera: DIVE/selam down into the
// dark water, settling on the shadow.
// THREAD: dust drift carries over from B3 (the same dark water); the
// small blue whale in the plate echoes the S1 hook.
// LIVING CAMERA: punch on "loud" (the fail stamp lands).
const BeatB4 = ({frame}) => {
  const start = C4;
  const f = frame - start;
  const dur = C5 - start;
  const monF = fOf(wordAtS(5, 'monster'), 20) - start;
  const loudF = fOf(WLOUD, 120) - start;
  return (
    <Stage frame={f} dur={dur} from={1.15} to={1.42} origin="50% 55%" panYFrom={40} panY={-40}
      scaleFn={(fr) => punch(fr, loudF, 8)}
      scene={<Bg src="bgimg-ep29/plate-monster.jpg" />}>
      <Dust frame={f} count={18} speed={0.45} tint="pale" />
      <Bubbles frame={f} count={8} />
      <Chip frame={f} f={monF} left={36} top={140}>A MONSTER?</Chip>
      <Chip frame={f} f={loudF} left={36} top={200} color="#FF6B5E" strike>NO ANIMAL THIS LOUD ✗</Chip>
      <Grade color="rgba(20,40,90,0.15)" opacity={1} />
    </Stage>
  );
};

// ---------- B5 LISTEN CLOSER (S7-S8): plate-icequake (hero macro).
// The glacier wall fills the frame: a crack running through the ice,
// a great slab breaking away, sound rings bursting outward.
// Camera: MACRO LOCKED + RS1 jump-cut punch-in
// 1.0->1.6->2.6x (hard steps at S7 start +40f/+85f, ticks in the mix
// at the same times), once per episode.
// THREAD: the sound rings carry over from B4 (the monster's silence
// -> the ice's voice); bubbles keep rising.
// LIVING CAMERA: RS1 punch-in jumps + punch on "rising".
const BeatB5 = ({frame}) => {
  const start = C5;
  const f = frame - start;
  const dur = C6 - start;
  const riseF = fOf(WRISE, 30) - start;
  const iceF = fOf(wordAtS(8, 'ice'), 120) - start;
  // RS1 steps at S7 start +40f/+85f (beat-local 25/70)
  const punchStep = f < 25 ? 1.0 : f < 70 ? 1.6 : 2.6;
  return (
    <Stage frame={f} dur={dur} from={1.18} to={1.18} origin="50% 60%"
      scaleFn={() => punchStep * punch(f, riseF, 8)}
      scene={<Bg src="bgimg-ep29/plate-icequake.jpg" />}>
      <SoundRings frame={f} left={360} top={640} maxR={260} />
      <Dust frame={f} count={16} speed={0.4} />
      <Chip frame={f} f={riseF} left={36} top={140}>RISING — TEARING APART</Chip>
      <Chip frame={f} f={iceF} left={36} top={200} color="#8FD8C9">MATCHES ICE, NOT ANIMAL</Chip>
      <Grade color="rgba(245,166,35,0.08)" opacity={1} />
    </Stage>
  );
};

// ---------- B6 MECHANISM (S9-S10): plate-mechanism. The icequake
// mechanism diagram: glacier wall cross-section, the crack
// propagating, sound waves travelling down the water column, a 5,000
// KM scale bar arriving in decaying steps (NS3). Camera: PULL-BACK
// SLOW. The deliberate diagram beat: the rings keep expanding (AC8).
// THREAD: sound rings carry over from B5 (the crack's rings -> the
// diagram's rings); chip zone carries the sentence.
// RS4: "5,000 KM" counter holds >=1 s (persists to beat end).
// LIVING CAMERA: punch on "kilometres".
const BeatB6 = ({frame}) => {
  const start = C6;
  const f = frame - start;
  const dur = C7 - start;
  const calveF = fOf(wordAtS(9, 'calve'), 20) - start;
  const ringsF = fOf(wordAtS(10, 'rings'), 90) - start;
  const thouF = fOf(wordAtS(10, 'thousands'), 130) - start;
  return (
    <Stage frame={f} dur={dur} from={1.35} to={1.10} origin="50% 50%"
      scaleFn={(fr) => punch(fr, fOf(WKM, 130) - start, 8)}
      scene={<Bg src="bgimg-ep29/plate-mechanism.jpg" />}>
      <SoundRings frame={f} left={360} top={700} maxR={240} />
      <Dust frame={f} count={18} speed={0.5} tint="pale" />
      <Chip frame={f} f={calveF} left={36} top={200} color="#8FD8C9">GLACIERS CALVE</Chip>
      <Chip frame={f} f={ringsF} left={36} top={260} color="#8FD8C9">THE SEA ITSELF RINGS</Chip>
      <Counter frame={f} atF={thouF} target={5000} label="KM" />
      <Grade color="rgba(60,120,220,0.08)" opacity={1} />
    </Stage>
  );
};

// ---------- B7 SCALE REVEAL (S11): plate-scale. A blue whale, tiny,
// beside the sound-wave rings spanning an ocean — the whale shrinks
// as the rings grow. Camera: PUSH-IN SLOW + gentle arc.
// THREAD: rings carry over from B6 (the diagram's rings -> the real
// ocean's rings); dust drift continues.
// LIVING CAMERA: punch on "continent".
const BeatB7 = ({frame}) => {
  const start = C7;
  const f = frame - start;
  const dur = C8 - start;
  const monF = fOf(wordAtS(11, 'monster'), 20) - start;
  const contF = fOf(WCONT, 90) - start;
  const arc = mapRange(f, 0, dur, -20, 20);
  return (
    <Stage frame={f} dur={dur} from={1.08} to={1.30} origin="50% 50%" panX={0}
      panFn={() => arc}
      scaleFn={(fr) => punch(fr, contF, 8)}
      scene={<Bg src="bgimg-ep29/plate-scale.jpg" />}>
      <SoundRings frame={f} left={360} top={640} maxR={280} />
      <Dust frame={f} count={18} speed={0.5} />
      <Bubbles frame={f} count={10} />
      <Chip frame={f} f={monF} left={36} top={140}>NOT A MONSTER</Chip>
      <Chip frame={f} f={contF} left={36} top={200} color="#8FD8C9">A CONTINENT, CRACKING</Chip>
      <Grade color="rgba(245,166,35,0.08)" opacity={1} />
    </Stage>
  );
};

// ---------- B8 PAYOFF (S12): plate-ocean again, settling to frame-1's
// EXACT framing (scale 1.30, origin 50% 45% — B1 frame-0 scale/origin).
// AC5: one-frame snap (B7 end 1.30 -> ocean 1.34) + 0.4 s settle tail
// to 1.30. RS6: during S12 the bubbles/rings freeze while the camera
// arcs (bullet-time freeze-orbit, arc -40..40px). LIVING CAMERA:
// freeze-orbit on "heard" (S12).
// THREAD: rings + bubbles + glow carry over from B7; the ocean
// returns — the same cross-section as frame 1, now with the question
// unanswered in a new way.
// TEXT-COLLISION FIX (Ep23 B8 lesson): the payoff chips land at top
// 140/200 in one row pair — no other chips are on screen in B8.
const BeatB8 = ({frame}) => {
  const start = C8;
  const f = frame - start;
  const dur = TOTAL - start;
  const s12F = BS[11] - start; // S12 starts — freeze begins
  const listF = fOf(wordAtS(12, 'listening'), 20) - start;
  const elseF = fOf(wordAtS(12, 'else'), 60) - start;
  const frozen = f >= s12F;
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
        <Bg src="bgimg-ep29/plate-ocean.jpg" />
      </div>
      <SourceGlow frame={f} frozenFrame={frozen ? s12F : null} />
      <SoundRings frame={f} frozenFrame={frozen ? s12F : null} left={360} top={700} />
      <Bubbles frame={f} count={12} frozenFrame={frozen ? s12F : null} />
      <Dust frame={f} count={20} speed={0.5} frozenFrame={frozen ? s12F : null} />
      <Chip frame={f} f={listF} left={36} top={140}>STILL LISTENING</Chip>
      <Chip frame={f} f={elseF} left={36} top={200} color="#8FD8C9" size={22}>WHAT ELSE IS DOWN THERE?</Chip>
      <Grade color="rgba(245,166,35,0.08)" opacity={1} />
    </AbsoluteFill>
  );
};

// ---------- captions: ONE system (Ricky 2026-12-05 final spec) —
// Montserrat ExtraBold, dark smoked pill rgba(28,28,32,0.58), luminance
// frost on the spoken word, upcoming words 82% white, pop spring, no
// outline. RS7: fontSize 38 in the 720-stage = 57px at 1080p (>=56px).
// NS2: hero word "whale" glows amber-gold. NS5: the outgoing phrase
// fades over 4f overlapping the next entry.
const normWord = (s) => s.toLowerCase().replace(/[^a-z0-9']/g, '');
const HERO_STYLE = {
  whale: {color: '#F5C66B', textShadow: '0 0 12px rgba(245,198,107,0.8)'},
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

export const Bloop = () => {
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
      <Audio src={staticFile('voice-ep29/mix-final.wav')} volume={1} />
    </AbsoluteFill>
  );
};
