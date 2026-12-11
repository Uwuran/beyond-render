import React from 'react';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame, interpolate, spring} from 'remotion';
import TOKENS from './tokens-ep28.json';

// EP28 — LAKE TOBA SUPERVOLCANO (the lake that almost ended humanity).
// Grammar (eruption-anatomy / scale-ladder skeleton): hook on the lake
// today -> the island inside it -> the hidden magma chamber (dive) ->
// the eruption (ash-column hero macro) -> the volcanic winter -> the
// human bottleneck debate -> the collapse mechanism + scale reveal ->
// reframe payoff over the loop-back frame (frame 1 framing: plate-lake
// at B1's exact frame-0 scale/origin, reached by a one-frame snap +
// settle tail, AC5). LOOK: gaya-3D grammar standard look (teal-navy +
// amber, eruption orange as the episode's signal colour).
// HERO EXPLAINER PLATE: the caldera CROSS-SECTION (plate-cross) — lake
// surface + Samosir + magma chamber in one plate, >=3 depth layers.
// Scale reveal: a tiny boat + fishermen shrinking against the 100 km
// caldera (plate-scale). Grade shift warm lake amber -> hot eruption
// orange -> cold winter blue-grey -> warm lake amber again.
// Beat boundaries derive from the shipped whisper tokens
// (TOKENS.sentenceBounds) with a J-CUT (§2d): every beat's picture cut
// happens 0.5 s (15f) AFTER its opening sentence starts, so the next
// sentence's audio leads the picture. Captions stay on token timing
// (never shifted). ONE-THREAD-CONTINUES (§2c): at every beat cut at
// least one thread continues — the dust/ash drift / chip zone carries
// across; the thread is stated per cut in a comment.
// Camera modes per beat: B1 push-in fast | B2 orbit-arc slow | B3
// dive/selam | B4 macro locked (RS1 punch-in inside) | B5 lateral pan,
// two pushes | B6 pull-back slow | B7 push-in slow | B8 snap-settle +
// freeze-orbit. 8 distinct modes, no two consecutive beats share mode +
// speed class. LIVING CAMERA (Ricky 2026-12-09 19:49 — hard rule):
// EVERY landing word/keyword triggers ONE decisive camera action
// (punch-in/snap) — implemented as a small scale jump (1.0->1.12x over
// 6-10f) at the keyword frame on top of the beat's base move: dark
// (B1), Earth (B1, end of S2), waiting (B3), blew + high (B4, RS1
// punch-in inside), decade (B5), vanished + walking (B6), hundred
// (B7), scar (B8 freeze-orbit). A beat whose camera only glides
// constantly = KAKU = FAIL.
// Lighting passport: warm lake amber in B1/B2/B7/B8; hot eruption
// orange in B3/B4; cold winter blue-grey in B5/B6. Painted figures
// carry the people (the small band of early humans in plate-
// bottleneck, the two fishermen in plate-scale) — NO vector human
// duplicates: Ep25's QC proved a flat vector figure next to a detailed
// painted figure reads as a pasted-on pictogram. The acting layer is
// the drifting ash, the pulsing magma glow, the lake shimmer and the
// dust.
// HUNT #14: AC1 entry 12f/opacity 6f, AC4 stagger 1-3f, NO visible
// spring anywhere (no CenterChip this episode — the payoff is two
// plain stacked chips + loop-back; AC3 satisfied by absence), AC5
// snap+tail on loop-back, AC6 two-push pan, AC7 crisp steps no blur,
// AC8 every hold keeps one living thing (lake shimmer, ash drift, dust
// drift, magma glow pulse), RS1 once in B4, RS4 hold >=1s on the
// "2,800 CUBIC KM" chip and on the "100 KM LONG" counter, RS5 hero
// mechanism beat >=3s (B4 = ~8 s, B7 = ~7 s), RS6 freeze-orbit on
// S12, RS7 caption 38px in the 720-stage = 57px at 1080p, NS2
// keywords act their meaning ("74,000 YEARS AGO" ash-darkened pulse,
// caption word "dark" amber, "THEORY — STILL DEBATED" muted chip),
// NS3 counter "100" in decaying steps, NS5 phrase exit one word/frame
// overlapping next entry ~2f.
// EDGE-GAP LESSON (Ep23 B2 run-4): max on-screen shift < scale
// overflow — pan values below keep shift <= 75px at scale 1.25
// (overflow 90px/side); pans run negative or zero, never positive past
// the margin.
const SB = TOKENS.sentenceBounds; // [[start,end] x12] seconds
const F = (sec) => Math.round(sec * 30);
export const EP28_FRAMES = 1891; // patched from tokens: round((62.12+0.9)*30)
const TOTAL = EP28_FRAMES;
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
// raw whisper words normalise numbers to digits ("fifty" -> "50").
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
// drifting motes (transform-only, AC13) — the motion carrier.
// Warm gold in lake beats, pale blue in winter beats, grey ash in
// eruption/winter beats. frozenFrame pins the drift (RS6).
const Dust = ({frame, count = 20, speed = 0.5, frozenFrame = null, tint = 'gold'}) => {
  const fr = frozenFrame !== null ? frozenFrame : frame;
  const col = tint === 'pale' ? 'rgba(200,215,235,0.9)' : tint === 'ash' ? 'rgba(190,185,175,0.9)' : 'rgba(245,198,107,0.9)';
  const glow = tint === 'pale' ? 'rgba(160,190,230,0.6)' : tint === 'ash' ? 'rgba(180,175,165,0.6)' : 'rgba(245,180,80,0.7)';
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
// pulsing golden shimmer over the lake (B1/B8) — the beautiful surface
// that hides the scar. Opacity breathes (NS2: the hook chip's glow).
const LakeGlow = ({frame, frozenFrame = null, left = 120, top = 700, size = 460}) => {
  const fr = frozenFrame !== null ? frozenFrame : frame;
  const pulse = 0.5 + 0.5 * Math.sin(fr / 11);
  return (
    <div style={{position: 'absolute', left, top, width: size, height: size * 1.3, zIndex: 3, pointerEvents: 'none',
      background: 'radial-gradient(ellipse at center, rgba(245,198,107,0.28) 0%, rgba(245,198,107,0.10) 45%, rgba(245,198,107,0) 70%)',
      opacity: 0.55 + 0.45 * pulse}} />
  );
};
// pulsing orange glow over the magma chamber (B3) — the mountain is
// still there, waiting. Sits low in the frame, over the chamber.
const MagmaGlow = ({frame, left = 110, top = 880, size = 500}) => {
  const pulse = 0.5 + 0.5 * Math.sin(frame / 9);
  return (
    <div style={{position: 'absolute', left, top, width: size, height: size * 0.9, zIndex: 3, pointerEvents: 'none',
      background: 'radial-gradient(ellipse at center, rgba(255,110,30,0.34) 0%, rgba(255,110,30,0.12) 45%, rgba(255,110,30,0) 70%)',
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
const Chip = ({frame, f, children, left, top, color = '#F5C66B', glow = null, out = null, size = 25}) => {
  const sc = 0.6 + 0.4 * ramp(frame, f, 12);
  const op = ramp(frame, f, 6);
  if (op <= 0) return null;
  const o = out === null ? 1 : 1 - ramp(frame, out, 12);
  if (o <= 0) return null;
  return (
    <div style={{position: 'absolute', left, top, zIndex: 6, background: 'rgba(6,18,31,0.93)', color, fontFamily: FONT, fontWeight: 800, fontSize: size, padding: '9px 17px', borderRadius: 10, border: '2px solid rgba(245,198,107,0.75)', opacity: op * o, transform: `scale(${sc})`, whiteSpace: 'nowrap', boxShadow: glow || 'none'}}>{children}</div>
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
const C7 = BS[9] + 15; // S10 — B6 -> B7
const C8 = BS[11] + 15; // S12 — B7 -> B8
const WDARK = wordAtS(1, 'dark');
const WEARTH = wordAtS(2, 'Earth');
const WWAIT = wordAtS(4, 'waiting');
const WBLEW = wordAtS(5, 'blew');
const WHIGH = wordAtS(6, 'high');
const WDEC = wordAtS(7, 'decade');
const WVAN = wordAtS(8, 'vanished');
const WWALK = wordAtS(9, 'walking');
const WHUND = wordAtS(11, 'hundred');
const fOf = (w, fb) => (w != null ? F(w) : fb);

// ---------- B1 HOOK (S1-S2): plate-lake. Frame 1 = the vast blue lake
// under a golden sky, Samosir rising in its middle, a tiny boat on the
// water. Camera: PUSH-IN FAST. LIVING CAMERA: punch on "dark" + punch
// on "Earth" (S2's last word).
// THREAD IN: frame 1 (the lake + island + boat are born here).
const BeatB1 = ({frame}) => {
  const dur = C2;
  const darkF = fOf(WDARK, 150);
  const earthF = fOf(WEARTH, 220);
  const pulse = 0.5 + 0.5 * Math.sin(frame / 9); // NS2: lake shimmer breathes
  return (
    <Stage frame={frame} dur={dur} from={1.30} to={1.55} origin="50% 45%"
      scaleFn={(fr) => punch(fr, darkF, 8) * punch(fr, earthF, 6)}
      scene={<Bg src="bgimg-ep28/plate-lake.jpg" />}>
      <LakeGlow frame={frame} />
      <Dust frame={frame} count={20} speed={0.5} />
      {/* hook chip f=-6: already partway at frame 0, visible in frame 1 */}
      <Chip frame={frame} f={-6} left={36} top={140} glow={`0 0 ${12 + 16 * pulse}px rgba(245,198,107,0.65)`}>74,000 YEARS AGO</Chip>
      <Chip frame={frame} f={BS[1]} left={36} top={200} color="#8FD8C9">LARGEST VOLCANIC LAKE</Chip>
      <Grade color="rgba(245,166,35,0.08)" opacity={1} />
    </Stage>
  );
};

// ---------- B2 TODAY (S3): plate-samosir. Samosir island close: green
// terraced hills, Batak villages, the lake stretching to a hazy far
// shore. Camera: ORBIT-ARC SLOW around the island.
// THREAD: the lake + dust drift carry over from B1 (the same lake, now
// closer to its island); chip zone (top 140) carries the sentence.
// EDGE: orbit pan 0 -> -60 x / 0 -> 25 y at scale 1.25 — on-screen
// 75px x, 31px y < 90px overflow (Ep23 B2 lesson).
const BeatB2 = ({frame}) => {
  const start = C2;
  const f = frame - start;
  const dur = C3 - start;
  const samF = fOf(wordAtS(3, 'Samosir'), 30) - start;
  const singF = fOf(wordAtS(3, 'Singapore'), 100) - start;
  return (
    <Stage frame={f} dur={dur} from={1.25} to={1.25} origin="50% 50%" panX={-60} panY={25}
      scene={<Bg src="bgimg-ep28/plate-samosir.jpg" />}>
      <Dust frame={f} count={22} speed={0.55} />
      <Chip frame={f} f={samF} left={36} top={140}>SAMOSIR ISLAND</Chip>
      <Chip frame={f} f={singF} left={36} top={200} color="#8FD8C9">NEARLY THE SIZE OF SINGAPORE</Chip>
      <Grade color="rgba(245,166,35,0.08)" opacity={1} />
    </Stage>
  );
};

// ---------- B3 HIDDEN CHAMBER (S4): plate-cross. The caldera
// cross-section: lake surface + Samosir + the magma chamber glowing
// below, layered rock strata. Camera: DIVE/selam down from the lake
// surface into the chamber.
// THREAD: the lake carries over from B2 (the same lake, now cut open);
// dust drift continues.
// LIVING CAMERA: punch on "waiting" (the chamber glows as the word lands).
const BeatB3 = ({frame}) => {
  const start = C3;
  const f = frame - start;
  const dur = C4 - start;
  const magF = fOf(wordAtS(4, 'magma'), 60) - start;
  const waitF = fOf(WWAIT, 140) - start;
  return (
    <Stage frame={f} dur={dur} from={1.15} to={1.42} origin="50% 55%" panYFrom={40} panY={-40}
      scaleFn={(fr) => punch(fr, waitF, 8)}
      scene={<Bg src="bgimg-ep28/plate-cross.jpg" />}>
      <MagmaGlow frame={f} />
      <Dust frame={f} count={18} speed={0.45} />
      <Chip frame={f} f={magF} left={36} top={140}>MAGMA CHAMBER</Chip>
      <Chip frame={f} f={waitF} left={36} top={200} color="#FF8A50">STILL WAITING</Chip>
      <Grade color="rgba(255,110,30,0.08)" opacity={1} />
    </Stage>
  );
};

// ---------- B4 ERUPTION (S5-S6): plate-eruption (hero macro). The ash
// column towering into the stratosphere, pyroclastic flows racing
// outward, the sky turning orange-black. Camera: MACRO LOCKED + RS1
// jump-cut punch-in 1.0->1.6->2.6x (hard steps at S5 start +40f/+85f,
// ticks in the mix at the same times), once per episode.
// THREAD: the magma glow carries over from B3 (the chamber, now
// erupting); ash drift continues.
// LIVING CAMERA: RS1 punch-in jumps + punch on "high" (column top).
const BeatB4 = ({frame}) => {
  const start = C4;
  const f = frame - start;
  const dur = C5 - start;
  const blewF = fOf(WBLEW, 40) - start;
  const kmF = fOf(wordAtS(5, 'two'), 120) - start;
  const highF = fOf(WHIGH, 170) - start;
  const dimF = fOf(wordAtS(6, 'dimmed'), 220) - start;
  // RS1 steps at S5 start +40f/+85f (beat-local 25/70)
  const punchStep = f < 25 ? 1.0 : f < 70 ? 1.6 : 2.6;
  return (
    <Stage frame={f} dur={dur} from={1.18} to={1.18} origin="50% 60%"
      scaleFn={() => punchStep * punch(f, highF, 8)}
      scene={<Bg src="bgimg-ep28/plate-eruption.jpg" />}>
      <Dust frame={f} count={26} speed={0.7} tint="ash" />
      <Chip frame={f} f={kmF} left={36} top={140}>2,800 CUBIC KM</Chip>
      <Chip frame={f} f={highF} left={36} top={200} color="#8FD8C9">50 KM HIGH</Chip>
      <Chip frame={f} f={dimF} left={36} top={260} color="#FF8A50">THE SUN DIMMED</Chip>
      <Grade color="rgba(255,110,30,0.10)" opacity={1} />
    </Stage>
  );
};

// ---------- B5 VOLCANIC WINTER (S7): plate-winter. A grey-veiled
// world: dim sun behind sulfur haze, ash-covered ground, stunted
// trees. Camera: LATERAL PAN in TWO pushes (AC6).
// THREAD: the ash drift carries over from B4 (the eruption's ash, now
// veiling the world); dust continues.
// EDGE FIX (Ep23 B2 lesson): pan runs NEGATIVE (0 -> -35 -> -60) at
// scale 1.25 — max on-screen shift 60*1.25 = 75px < 90px overflow.
// LIVING CAMERA: punch on "decade".
const BeatB5 = ({frame}) => {
  const start = C5;
  const f = frame - start;
  const dur = C6 - start;
  const winF = fOf(wordAtS(7, 'winter'), 40) - start;
  const coldF = fOf(wordAtS(7, 'colder'), 110) - start;
  const decF = fOf(WDEC, 170) - start;
  const panX = f < dur * 0.55
    ? interpolate(f, [0, dur * 0.55], [0, -35], clamp)
    : interpolate(f, [dur * 0.55, dur], [-35, -60], clamp);
  return (
    <Stage frame={f} dur={dur} from={1.25} to={1.25} origin="50% 50%" panX={0}
      panFn={() => panX}
      scaleFn={(fr) => punch(fr, decF, 8)}
      scene={<Bg src="bgimg-ep28/plate-winter.jpg" />}>
      <Dust frame={f} count={24} speed={0.5} tint="ash" />
      <Chip frame={f} f={winF} left={36} top={140}>VOLCANIC WINTER</Chip>
      <Chip frame={f} f={coldF} left={36} top={200} color="#8FD8C9">5° COLDER</Chip>
      <Chip frame={f} f={decF} left={36} top={260} color="#8FD8C9">A DECADE</Chip>
      <Grade color="rgba(60,120,220,0.12)" opacity={1} />
    </Stage>
  );
};

// ---------- B6 BOTTLENECK (S8-S9): plate-bottleneck. A small band of
// early humans walking through ash-covered land, wrapped against the
// cold, footprints behind them. Camera: PULL-BACK SLOW.
// THREAD: dust drift carries over from B5 (the winter's ash -> the
// walking band's ash); chip zone (top 140) carries the sentence.
// LIVING CAMERA: punch on "vanished" + punch on "walking".
const BeatB6 = ({frame}) => {
  const start = C6;
  const f = frame - start;
  const dur = C7 - start;
  const fewF = fOf(wordAtS(8, 'few'), 90) - start;
  const debF = fOf(wordAtS(8, 'bottleneck'), 130) - start;
  const survF = fOf(wordAtS(9, 'survived'), 60) - start;
  const walkF = fOf(WWALK, 150) - start;
  return (
    <Stage frame={f} dur={dur} from={1.35} to={1.10} origin="50% 50%"
      scaleFn={(fr) => punch(fr, fOf(WVAN, 60) - start, 8) * punch(fr, walkF, 6)}
      scene={<Bg src="bgimg-ep28/plate-bottleneck.jpg" />}>
      <Dust frame={f} count={22} speed={0.5} tint="pale" />
      <Chip frame={f} f={fewF} left={36} top={140}>A FEW THOUSAND PEOPLE</Chip>
      <Chip frame={f} f={debF} left={36} top={200} color="#8FD8C9">THEORY — STILL DEBATED</Chip>
      <Chip frame={f} f={survF} left={36} top={260} color="#8FD8C9">HUMANS SURVIVED</Chip>
      <Grade color="rgba(60,120,220,0.10)" opacity={1} />
    </Stage>
  );
};

// ---------- B7 MECHANISM + SCALE (S10-S11): plate-scale. The collapse
// diagram: the mountain falling into its own emptied chamber, then the
// scale reveal — a tiny boat and fishermen shrinking against the 100 km
// lake. Camera: PUSH-IN SLOW.
// THREAD: dust drift carries over from B6; the boat is the acting
// element that sells the scale.
// RS4: "100 KM LONG" counter holds >=1 s (persists to beat end).
// LIVING CAMERA: punch on "hundred".
const BeatB7 = ({frame}) => {
  const start = C7;
  const f = frame - start;
  const dur = C8 - start;
  const scarF = fOf(wordAtS(10, 'scar'), 20) - start;
  const hundF = fOf(WHUND, 120) - start;
  const oneF = fOf(wordAtS(11, 'single'), 200) - start;
  return (
    <Stage frame={f} dur={dur} from={1.08} to={1.30} origin="50% 50%"
      scaleFn={(fr) => punch(fr, hundF, 8)}
      scene={<Bg src="bgimg-ep28/plate-scale.jpg" />}>
      <Dust frame={f} count={18} speed={0.5} />
      <Chip frame={f} f={scarF} left={36} top={200}>THE LAKE IS THE SCAR</Chip>
      <Counter frame={f} atF={hundF} target={100} label="KM LONG" />
      <Chip frame={f} f={oneF} left={36} top={260} color="#8FD8C9">ONE ERUPTION</Chip>
      <Grade color="rgba(245,166,35,0.06)" opacity={1} />
    </Stage>
  );
};

// ---------- B8 PAYOFF (S12): plate-lake again, settling to frame-1's
// EXACT framing (scale 1.30, origin 50% 45% — B1 frame-0 scale/origin).
// AC5: one-frame snap (B7 end 1.30 -> lake 1.34) + 0.4 s settle tail
// to 1.30. RS6: during S12 the lake shimmer and dust freeze while the
// camera arcs (bullet-time freeze-orbit, arc -40..40px). LIVING
// CAMERA: freeze-orbit on "scar" (S12).
// THREAD: dust + lake shimmer carry over from B7; the lake returns —
// the same vista as frame 1, now with new meaning.
// TEXT-COLLISION FIX (Ep23 B8 lesson): the payoff chips land at top
// 140/200 in one stacked pair — no other chips are on screen in B8.
const BeatB8 = ({frame}) => {
  const start = C8;
  const f = frame - start;
  const dur = TOTAL - start;
  const s12F = BS[11] - start; // S12 starts — freeze begins
  const lakeF = fOf(wordAtS(12, 'lake'), 20) - start;
  const scarF = fOf(wordAtS(12, 'scar'), 90) - start;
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
        <Bg src="bgimg-ep28/plate-lake.jpg" />
      </div>
      <LakeGlow frame={f} frozenFrame={frozen ? s12F : null} />
      <Dust frame={f} count={20} speed={0.5} frozenFrame={frozen ? s12F : null} />
      <Chip frame={f} f={lakeF} left={36} top={140}>THIS WASN'T A LAKE.</Chip>
      <Chip frame={f} f={scarF} left={36} top={200} color="#FF8A50">THIS WAS A SCAR.</Chip>
      <Grade color="rgba(245,166,35,0.08)" opacity={1} />
    </AbsoluteFill>
  );
};

// ---------- captions: ONE system (Ricky 2026-12-05 final spec) —
// Montserrat ExtraBold, dark smoked pill rgba(28,28,32,0.58), luminance
// frost on the spoken word, upcoming words 82% white, pop spring, no
// outline. RS7: fontSize 38 in the 720-stage = 57px at 1080p (>=56px).
// NS2: hero word "dark" glows amber. NS5: the outgoing phrase fades
// over 4f overlapping the next entry.
const normWord = (s) => s.toLowerCase().replace(/[^a-z0-9']/g, '');
const HERO_STYLE = {
  dark: {color: '#F5C66B', textShadow: '0 0 12px rgba(245,198,107,0.8)'},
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

export const Toba = () => {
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
      <Audio src={staticFile('voice-ep28/mix-final.wav')} volume={1} />
    </AbsoluteFill>
  );
};
