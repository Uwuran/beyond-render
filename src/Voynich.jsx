import React from 'react';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame, interpolate, spring} from 'remotion';
import TOKENS from './tokens-ep27.json';

// EP27 — VOYNICH MANUSCRIPT (the book no one has ever read). Grammar
// (provenance-rewind skeleton): hook on the open book -> the book
// today at Yale -> REWIND to 1912 (the dealer buys it) -> the emperor
// who paid 600 gold ducats -> the carbon-date kill (Bacon died 1292,
// parchment 1404-1438) -> inside the book (plants from nowhere, six
// sections) -> the codebreakers fail -> the mechanism (it behaves like
// real language, 38,000 words) -> five scribes -> binary-question
// payoff over the loop-back frame (frame 1 framing: plate-book at
// B1's exact frame-0 scale/origin, reached by a one-frame snap +
// settle tail, AC5). LOOK: gaya-3D grammar standard look (teal-navy +
// amber, parchment gold as the episode's signal colour).
// HERO EXPLAINER PLATES (cross-section substitute — the subject has no
// hidden physical structure; the diagram IS the hidden structure):
// the Rosettes-style foldout language diagram (plate-language) + the
// herbal-page hero macro (plate-plants). Scale reveal: one glyph
// blown up beside a human hand (B5 macro) and the 240 pages read
// against the Beinecke shelf (B2 orbit).
// Beat boundaries derive from the shipped whisper tokens
// (TOKENS.sentenceBounds) with a J-CUT (§2d): every beat's picture cut
// happens 0.5 s (15f) AFTER its opening sentence starts, so the next
// sentence's audio leads the picture. Captions stay on token timing
// (never shifted). ONE-THREAD-CONTINUES (§2c): at every beat cut at
// least one thread continues — the candle glow / dust drift / chip
// zone carries across; the thread is stated per cut in a comment.
// Camera modes per beat: B1 push-in fast | B2 orbit-arc slow | B3
// lateral pan, two pushes | B4 dive/selam | B5 macro locked (RS1
// punch-in 1.0->1.6->2.6x inside) | B6 pull-back slow | B7 push-in
// slow | B8 snap-settle + freeze-orbit. 8 distinct modes, no two
// consecutive beats share mode + speed class. LIVING CAMERA (Ricky
// 2026-12-09 19:49 — hard rule): EVERY landing word/keyword triggers
// ONE decisive camera action (punch-in/snap) — implemented as a small
// scale jump (1.0->1.12x over 6-10f) at the keyword frame on top of
// the beat's base move: word (B1), free (B2), 1912 (B3), ducats +
// 1438 (B4), RS1 punch-in + understood (B5), failed (B6), patterns
// (B7), speaks (B8 freeze-orbit). A beat whose camera only glides
// constantly = KAKU = FAIL.
// Lighting passport: warm candlelight amber in B1/B3/B4/B5; cold
// library blue in B2/B6; dark teal + gold in B7; warm candlelight
// again in B8. Painted figures carry the people (the dealer in
// plate-1912, the codebreaker in plate-code, Bacon's portrait in
// plate-emperor) — NO vector human duplicates: Ep25's QC proved a
// flat vector figure next to a detailed painted figure reads as a
// pasted-on pictogram. The acting layer is the vector quill (B7),
// the page-turn wipes (B3/B4/B5), the glowing glyphs and the dust.
// HUNT #14: AC1 entry 12f/opacity 6f, AC4 stagger 1-3f, NO visible
// spring anywhere (no CenterChip this episode — the payoff is two
// plain side-by-side chips; AC3 satisfied by absence), AC5 snap+tail
// on loop-back, AC6 two-push pan, AC7 crisp steps no blur, AC8 every
// hold keeps one living thing (candle flicker, dust drift, glyph
// glow pulse), RS1 once in B5, RS4 hold >=1s on the "1404-1438" chip
// and on the "38,000 WORDS" counter, RS5 hero mechanism beat >=3s
// (B5 = ~8 s, B7 = ~7 s), RS6 freeze-orbit on S12, RS7 caption 38px
// in the 720-stage = 57px at 1080p, NS2 keywords act their meaning
// ("UNREAD FOR 600 YEARS" glyph-glow pulse, caption word "word"
// amber, "FAILED ✗" stamp strikes through), NS3 counter "38,000" in
// decaying steps, NS5 phrase exit one word/frame overlapping next
// entry ~2f.
// EDGE-GAP LESSON (Ep23 B2 run-4): max on-screen shift < scale
// overflow — pan values below keep shift <= 75px at scale 1.25
// (overflow 90px/side); pans run negative or zero, never positive past
// the margin.
const SB = TOKENS.sentenceBounds; // [[start,end] x12] seconds
const F = (sec) => Math.round(sec * 30);
export const EP27_FRAMES = 1860; // PLACEHOLDER — patched from tokens: round((SB[-1][1]+0.9)*30)
const TOTAL = EP27_FRAMES;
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
// drifting golden dust motes (transform-only, AC13) — the motion carrier.
// Warm gold in candle beats, pale blue in library beats.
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
// pulsing glow over the manuscript glyphs (B1/B8) — the impossible
// detail literally glowing on the page. Opacity breathes with the
// candle (NS2: the hook chip's glow).
const GlyphGlow = ({frame, frozenFrame = null, left = 120, top = 560, size = 420}) => {
  const fr = frozenFrame !== null ? frozenFrame : frame;
  const pulse = 0.5 + 0.5 * Math.sin(fr / 11);
  return (
    <div style={{position: 'absolute', left, top, width: size, height: size * 1.3, zIndex: 3, pointerEvents: 'none',
      background: 'radial-gradient(ellipse at center, rgba(245,198,107,0.28) 0%, rgba(245,198,107,0.10) 45%, rgba(245,198,107,0) 70%)',
      opacity: 0.55 + 0.45 * pulse}} />
  );
};
// page-turn wipe: a parchment-coloured sweep crossing the frame in the
// first 14f of a rewind beat — the book turning its own pages backwards
// in time. Transform-only (AC13).
const PageTurn = ({frame, dur = 14}) => {
  if (frame >= dur) return null;
  const x = interpolate(frame, [0, dur], [760, -760], clamp);
  return (
    <div style={{position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', zIndex: 7}}>
      <div style={{position: 'absolute', left: 0, top: 0, width: 720, height: 1280,
        background: 'linear-gradient(105deg, rgba(232,213,168,0) 30%, rgba(232,213,168,0.55) 50%, rgba(232,213,168,0) 70%)',
        transform: `translateX(${x}px)`}} />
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
// Vector quill (B7): a feather quill sweeping left-to-right across the
// diagram, writing — the one vector acting element in the film, with a
// growing ink trail behind it. No human rigs (see header note).
const Quill = ({frame, left0 = 60, top = 1060}) => {
  const travel = Math.min(frame * 0.45, 420);
  const wob = Math.sin(frame / 6) * 3;
  return (
    <div style={{position: 'absolute', left: 0, top: 0, zIndex: 5, pointerEvents: 'none'}}>
      <div style={{position: 'absolute', left: left0, top: top + 22, width: travel, height: 3, background: 'rgba(245,198,107,0.85)', borderRadius: 2, opacity: travel > 4 ? 0.9 : 0}} />
      <svg width={70} height={90} viewBox="0 0 70 90"
        style={{position: 'absolute', left: left0 + travel - 8, top: top + wob, transform: `rotate(${-18 + wob}deg)`, transformOrigin: '10% 90%'}}>
        <path d="M35 88 C 20 60, 12 30, 30 4 C 44 26, 48 58, 35 88 Z" fill="#E8D5A8" stroke="#8A6A3A" strokeWidth="1.5" />
        <path d="M35 88 L 33 10" stroke="#8A6A3A" strokeWidth="1" />
        <path d="M35 70 L 48 58 M35 50 L 22 38" stroke="#8A6A3A" strokeWidth="1" />
      </svg>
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
const WWORD = wordAtS(1, 'word');
const WFREE = wordAtS(3, 'free');
const WDUC = wordAtS(5, 'ducats');
const W1438 = wordAtS(6, '1438');
const WUND = wordAtS(8, 'understood');
const WFAIL = wordAtS(9, 'failed');
const WPAT = wordAtS(10, 'patterns');
const fOf = (w, fb) => (w != null ? F(w) : fb);

// ---------- B1 HOOK (S1-S2): plate-book. Frame 1 = the manuscript open
// on a dark desk, candlelight, unreadable glyphs glowing on the page.
// Camera: PUSH-IN FAST. LIVING CAMERA: punch on "word".
// THREAD IN: frame 1 (the book + candle + dust are born here).
const BeatB1 = ({frame}) => {
  const dur = C2;
  const wordF = fOf(WWORD, 150);
  const pulse = 0.5 + 0.5 * Math.sin(frame / 9); // NS2: glyph glow breathes
  return (
    <Stage frame={frame} dur={dur} from={1.30} to={1.55} origin="50% 45%"
      scaleFn={(fr) => punch(fr, wordF, 8)}
      scene={<Bg src="bgimg-ep27/plate-book.jpg" />}>
      <GlyphGlow frame={frame} />
      <Dust frame={frame} count={20} speed={0.5} />
      {/* hook chip f=-6: already partway at frame 0, visible in frame 1 */}
      <Chip frame={frame} f={-6} left={36} top={140} glow={`0 0 ${12 + 16 * pulse}px rgba(245,198,107,0.65)`}>UNREAD FOR 600 YEARS</Chip>
      <Chip frame={frame} f={BS[1]} left={36} top={200} color="#8FD8C9">THE VOYNICH MANUSCRIPT</Chip>
      <Grade color="rgba(245,166,35,0.08)" opacity={1} />
    </Stage>
  );
};

// ---------- B2 TODAY (S3): plate-yale. The Beinecke library at Yale:
// the book under glass, a scholar's screen showing the digitised
// pages. Camera: ORBIT-ARC SLOW around the glass case.
// THREAD: candle glow + dust drift carry over from B1 (the same book,
// now under glass); chip zone (top 140) carries the sentence.
// EDGE: orbit pan 0 -> -60 x / 0 -> 25 y at scale 1.25 — on-screen
// 75px x, 31px y < 90px overflow (Ep23 B2 lesson).
// LIVING CAMERA: punch on "free".
const BeatB2 = ({frame}) => {
  const start = C2;
  const f = frame - start;
  const dur = C3 - start;
  const freeF = fOf(WFREE, 60) - start;
  return (
    <Stage frame={f} dur={dur} from={1.25} to={1.25} origin="50% 50%" panX={-60} panY={25}
      scaleFn={(fr) => punch(fr, freeF, 8)}
      scene={<Bg src="bgimg-ep27/plate-yale.jpg" />}>
      <Dust frame={f} count={22} speed={0.55} tint="pale" />
      <Chip frame={f} f={-15} left={36} top={140}>YALE UNIVERSITY</Chip>
      <Chip frame={f} f={freeF} left={36} top={200} color="#8FD8C9">EVERY PAGE ONLINE — FREE</Chip>
      <Grade color="rgba(60,120,220,0.10)" opacity={1} />
    </Stage>
  );
};

// ---------- B3 REWIND 1912 (S4): plate-1912. A page-turn wipe rewinds
// time: a 1912 bookshop, the dealer holding the manuscript open,
// Jesuit college arches behind him. Camera: LATERAL PAN in TWO
// pushes (AC6).
// THREAD: the book itself carries over from B2 (the same manuscript,
// now in the dealer's hands); the page-turn wipe is the rewind device.
// EDGE FIX (Ep23 B2 lesson): pan runs NEGATIVE (0 -> -35 -> -60) at
// scale 1.25 — max on-screen shift 60*1.25 = 75px < 90px overflow.
// LIVING CAMERA: punch on "1912".
const BeatB3 = ({frame}) => {
  const start = C3;
  const f = frame - start;
  const dur = C4 - start;
  const y1912F = fOf(wordAtS(4, '1912'), 30) - start;
  const panX = f < dur * 0.55
    ? interpolate(f, [0, dur * 0.55], [0, -35], clamp)
    : interpolate(f, [dur * 0.55, dur], [-35, -60], clamp);
  return (
    <Stage frame={f} dur={dur} from={1.25} to={1.25} origin="50% 50%" panX={0}
      panFn={() => panX}
      scaleFn={(fr) => punch(fr, y1912F, 8)}
      scene={<Bg src="bgimg-ep27/plate-1912.jpg" />}>
      <Dust frame={f} count={22} speed={0.55} />
      <PageTurn frame={f} />
      <Chip frame={f} f={y1912F} left={36} top={140}>1912</Chip>
      <Chip frame={f} f={y1912F + 2} left={36} top={200} color="#8FD8C9">A BOOK DEALER BUYS IT</Chip>
      <Grade color="rgba(245,166,35,0.08)" opacity={1} />
    </Stage>
  );
};

// ---------- B4 EMPEROR + CARBON DATE (S5-S6): plate-emperor. Rudolf
// II's court: gold ducats spilling across a table, a portrait of
// Roger Bacon; then the carbon-date stamp lands — "BACON DIED 1292 ✗"
// fail stamp over the portrait. Camera: DIVE/selam down into the
// spilling ducats, settling on the stamp.
// THREAD: the page-turn wipe carries over from B3 (one more page back
// in time); dust drift continues.
// LIVING CAMERA: punch on "ducats" + punch on "1438" (the stamp lands).
const BeatB4 = ({frame}) => {
  const start = C4;
  const f = frame - start;
  const dur = C5 - start;
  const ducF = fOf(WDUC, 60) - start;
  const bacF = fOf(wordAtS(5, 'Bacon'), 140) - start;
  const d1292F = fOf(wordAtS(6, '1292'), 30) - start;
  const t1438F = fOf(W1438, 110) - start;
  return (
    <Stage frame={f} dur={dur} from={1.15} to={1.42} origin="50% 55%" panYFrom={40} panY={-40}
      scaleFn={(fr) => punch(fr, ducF, 8) * punch(fr, t1438F, 6)}
      scene={<Bg src="bgimg-ep27/plate-emperor.jpg" />}>
      <Dust frame={f} count={18} speed={0.45} />
      <PageTurn frame={f} />
      <Chip frame={f} f={ducF} left={36} top={140}>600 GOLD DUCATS</Chip>
      <Chip frame={f} f={bacF} left={36} top={200} color="#8FD8C9">ROGER BACON?</Chip>
      <Chip frame={f} f={d1292F} left={36} top={260} color="#FF6B5E" strike>BACON DIED 1292 ✗</Chip>
      <Chip frame={f} f={t1438F} left={36} top={320} color="#8FD8C9">PARCHMENT: 1404–1438</Chip>
      <Grade color="rgba(245,166,35,0.10)" opacity={1} />
    </Stage>
  );
};

// ---------- B5 INSIDE THE BOOK (S7-S8): plate-plants (hero macro).
// The herbal page fills the frame: an unidentifiable plant, roots of
// one species and leaves of another, glyphs running beside it.
// Camera: MACRO LOCKED + RS1 jump-cut punch-in
// 1.0->1.6->2.6x (hard steps at S7 start +40f/+85f, ticks in the mix
// at the same times), once per episode.
// THREAD: the book carries over from B4 (the emperor's manuscript,
// now opened to the herbal page); the page-turn wipe opens the book.
// LIVING CAMERA: RS1 punch-in jumps + punch on "understood".
const BeatB5 = ({frame}) => {
  const start = C5;
  const f = frame - start;
  const dur = C6 - start;
  const plantF = fOf(wordAtS(7, 'plants'), 9) - start;
  const sixF = fOf(wordAtS(8, 'six'), 100) - start;
  const undF = fOf(WUND, 170) - start;
  // RS1 steps at S7 start +40f/+85f (beat-local 25/70)
  const punchStep = f < 25 ? 1.0 : f < 70 ? 1.6 : 2.6;
  return (
    <Stage frame={f} dur={dur} from={1.18} to={1.18} origin="50% 60%"
      scaleFn={() => punchStep * punch(f, undF, 8)}
      scene={<Bg src="bgimg-ep27/plate-plants.jpg" />}>
      <Dust frame={f} count={16} speed={0.4} />
      <PageTurn frame={f} />
      <Chip frame={f} f={plantF} left={36} top={140}>PLANTS FROM NOWHERE</Chip>
      <Chip frame={f} f={sixF} left={36} top={200} color="#8FD8C9">SIX SECTIONS</Chip>
      <Chip frame={f} f={undF} left={36} top={260} color="#8FD8C9">ZERO WORDS UNDERSTOOD</Chip>
      <Grade color="rgba(245,166,35,0.08)" opacity={1} />
    </Stage>
  );
};

// ---------- B6 CODEBREAKERS (S9): plate-code. A wartime code room:
// Friedman at a desk, IBM punched cards stacked, a wall of unsolved
// glyphs; the cards stop, the glyphs stay unread. Camera: PULL-BACK
// SLOW. The deliberate stillness beat: NO page turns — the dust keeps
// drifting (AC8).
// THREAD: dust drift carries over from B5 (the book's dust -> the code
// room's dust); chip zone (top 140) carries the sentence.
// LIVING CAMERA: punch on "failed".
const BeatB6 = ({frame}) => {
  const start = C6;
  const f = frame - start;
  const dur = C7 - start;
  const friedF = fOf(wordAtS(9, 'Friedman'), 40) - start;
  const brokeF = fOf(wordAtS(9, 'broke'), 80) - start;
  const failF = fOf(WFAIL, 150) - start;
  return (
    <Stage frame={f} dur={dur} from={1.35} to={1.10} origin="50% 50%"
      scaleFn={(fr) => punch(fr, failF, 6)}
      scene={<Bg src="bgimg-ep27/plate-code.jpg" />}>
      <Dust frame={f} count={22} speed={0.5} tint="pale" />
      <Chip frame={f} f={friedF} left={36} top={140}>WILLIAM FRIEDMAN</Chip>
      <Chip frame={f} f={brokeF} left={36} top={200} color="#8FD8C9">BROKE JAPAN'S CODES</Chip>
      <Chip frame={f} f={failF} left={36} top={260} color="#FF6B5E" strike>HE FAILED ✗</Chip>
      <Grade color="rgba(60,120,220,0.10)" opacity={1} />
    </Stage>
  );
};

// ---------- B7 MECHANISM (S10-S11): plate-language. The glyph-frequency
// diagram: word-pattern bars rising like a skyline, a "38,000 WORDS"
// counter arriving in decaying steps (NS3), five quill hands writing
// the same glyph five ways. Camera: PUSH-IN SLOW.
// THREAD: dust drift carries over from B6; the quill is the acting
// element that writes the mechanism.
// RS4: "38,000 WORDS" counter holds >=1 s (persists to beat end).
// LIVING CAMERA: punch on "patterns".
const BeatB7 = ({frame}) => {
  const start = C7;
  const f = frame - start;
  const dur = C8 - start;
  const thirtyF = fOf(wordAtS(10, 'thirty-eight'), 20) - start;
  const patF = fOf(WPAT, 90) - start;
  const fiveF = fOf(wordAtS(11, 'Five'), 160) - start;
  const fluF = fOf(wordAtS(11, 'fluent'), 220) - start;
  return (
    <Stage frame={f} dur={dur} from={1.08} to={1.30} origin="50% 50%"
      scaleFn={(fr) => punch(fr, patF, 8)}
      scene={<Bg src="bgimg-ep27/plate-language.jpg" />}>
      <Dust frame={f} count={18} speed={0.5} />
      <Quill frame={f} />
      <Counter frame={f} atF={thirtyF} target={38000} label="WORDS" />
      <Chip frame={f} f={patF} left={36} top={200} color="#8FD8C9">PATTERNS + RULES</Chip>
      <Chip frame={f} f={fiveF} left={36} top={260} color="#8FD8C9">FIVE SCRIBES</Chip>
      <Chip frame={f} f={fluF} left={36} top={320} color="#8FD8C9">ALL FLUENT</Chip>
      <Grade color="rgba(245,166,35,0.06)" opacity={1} />
    </Stage>
  );
};

// ---------- B8 PAYOFF (S12): plate-book again, settling to frame-1's
// EXACT framing (scale 1.30, origin 50% 45% — B1 frame-0 scale/origin).
// AC5: one-frame snap (B7 end 1.30 -> book 1.34) + 0.4 s settle tail
// to 1.30. RS6: during S12 the dust/glyph-glow freeze while the camera
// arcs (bullet-time freeze-orbit, arc -40..40px). LIVING CAMERA:
// freeze-orbit on "speaks" (S12).
// THREAD: dust + candle glow carry over from B7; the book returns —
// the same open book as frame 1, now with the question answered in
// the form of a choice.
// TEXT-COLLISION FIX (Ep23 B8 lesson): the payoff chips land at top
// 140/200 in one row pair — no other chips are on screen in B8.
const BeatB8 = ({frame}) => {
  const start = C8;
  const f = frame - start;
  const dur = TOTAL - start;
  const s12F = BS[11] - start; // S12 starts — freeze begins
  const codeF = fOf(wordAtS(12, 'code'), 20) - start;
  const langF = fOf(wordAtS(12, 'language'), 60) - start;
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
        <Bg src="bgimg-ep27/plate-book.jpg" />
      </div>
      <GlyphGlow frame={f} frozenFrame={frozen ? s12F : null} />
      <Dust frame={f} count={20} speed={0.5} frozenFrame={frozen ? s12F : null} />
      <Chip frame={f} f={codeF} left={36} top={140} size={22}>A CODE NOBODY CAN CRACK?</Chip>
      <Chip frame={f} f={langF} left={36} top={200} color="#8FD8C9" size={22}>A LANGUAGE NOBODY SPEAKS?</Chip>
      <Grade color="rgba(245,166,35,0.08)" opacity={1} />
    </AbsoluteFill>
  );
};

// ---------- captions: ONE system (Ricky 2026-12-05 final spec) —
// Montserrat ExtraBold, dark smoked pill rgba(28,28,32,0.58), luminance
// frost on the spoken word, upcoming words 82% white, pop spring, no
// outline. RS7: fontSize 38 in the 720-stage = 57px at 1080p (>=56px).
// NS2: hero word "word" glows parchment gold. NS5: the outgoing phrase
// fades over 4f overlapping the next entry.
const normWord = (s) => s.toLowerCase().replace(/[^a-z0-9']/g, '');
const HERO_STYLE = {
  word: {color: '#F5C66B', textShadow: '0 0 12px rgba(245,198,107,0.8)'},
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

export const Voynich = () => {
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
      <Audio src={staticFile('voice-ep27/mix-final.wav')} volume={1} />
    </AbsoluteFill>
  );
};
