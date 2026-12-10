import React from 'react';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame, interpolate, spring} from 'remotion';
import TOKENS from './tokens-ep26.json';

// EP26 — POPCORN (MEKANISME MIKRO + TERTIPU DULU). Grammar:
// 8 seconds of unexplained explosion -> what's inside (water 14%,
// steam-trap shell) -> the pressure climb (10 bar at 180 C) -> the
// crack + the pop is steam, not shell -> the starch bloom 30-40x ->
// reframe payoff over the loop-back frame (frame 1 framing: plate-pan
// at B1's exact frame-0 scale/origin, reached by a one-frame snap +
// settle tail, AC5). LOOK: gaya-3D grammar standard look (teal-navy +
// amber, hot steam-white as the episode's signal colour).
// Beat boundaries derive from the shipped whisper tokens
// (TOKENS.sentenceBounds) with a J-CUT (§2d): every beat's picture cut
// happens 0.5 s (15f) AFTER its opening sentence starts, so the next
// sentence's audio leads the picture. Captions stay on token timing
// (never shifted). ONE-THREAD-CONTINUES (§2c): at every beat cut at
// least one thread continues — the steam drift / starch particles /
// chip zone carries across; the thread is stated per cut in a comment.
// Camera modes per beat: B1 macro locked (punch on "exploded") | B2
// push-in slow | B3 macro locked + RS1 punch-in (fast) | B4 pull-back
// slow | B5 snap-settle + freeze-orbit. 5 distinct modes, no two
// consecutive beats share mode + speed class. LIVING CAMERA (Ricky
// 2026-12-09 19:49 — hard rule): EVERY landing word/keyword triggers
// ONE decisive camera action (punch-in/snap) — implemented as a small
// scale jump (1.0->1.12x over 6-10f) at the keyword frame on top of the
// beat's base move: exploded (B1), water (B2), climbs (B3, RS1),
// forty (B4), fingernail (B5, freeze-orbit). A beat whose camera only
// glides constantly = KAKU = FAIL.
// Lighting passport: warm pan amber in B1-B2; hot pressure orange in
// B3; warm bloom amber in B4-B5. Vector figures: NONE — the kernel is
// the only character (Ep25 lesson: flat vector rigs read as pasted-on
// pictograms next to painted plates; no beat's VO mentions a person, so
// no figure is required and none is drawn).
// HUNT #14: AC1 entry 12f/opacity 6f, AC4 stagger 1-3f, NO visible
// spring anywhere (no CenterChip this episode — S9 payoff is a plain
// chip), AC5 snap+tail on loop-back, AC7 crisp steps no blur, AC8
// every hold keeps one living thing (steam drift, starch particles,
// heat shimmer), RS1 once in B3, RS4 hold >=1s on the "180C" chip and
// on "10x AIR PRESSURE", RS5 hero mechanism beat >=3s (B3 = ~7 s),
// RS6 freeze-orbit on S9, RS7 caption 38px in the 720-stage = 57px at
// 1080p, NS2 keywords act their meaning ("EXPLODED" burst scale,
// caption word "steam" white-wisp glow, "PRESSURE COOKER" stamp),
// NS3 counter "10" in decaying steps on the gauge chip, NS5 phrase
// exit one word/frame overlapping next entry ~2f.
// EDGE-GAP LESSON (Ep23 B2 run-4): max on-screen shift < scale
// overflow — pans run negative or zero, never positive past the margin.
const SB = TOKENS.sentenceBounds; // [[start,end] x9] seconds
const F = (sec) => Math.round(sec * 30);
export const EP26_FRAMES = 1170; // 39.000 s * 30
const TOTAL = EP26_FRAMES;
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
// raw whisper words normalise numbers to digits ("forty" -> "40").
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
// drifting steam (transform-only, AC13) — the motion carrier.
// White steam at night-amber grade. frozenFrame pins the drift (RS6).
const Steam = ({frame, count = 20, speed = 0.5, frozenFrame = null}) => {
  const fr = frozenFrame !== null ? frozenFrame : frame;
  return (
    <div style={{position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', zIndex: 3}}>
      {Array.from({length: count}).map((_, i) => {
        const x = ((i * 173 + fr * 0.35 * speed) % 760) - 20;
        const y = ((i * 211 + fr * (0.25 + (i % 3) * 0.12) * speed) % 1320) - 20;
        const r = 1.6 + (i % 3) * 1.0;
        const o = 0.15 + 0.35 * Math.abs(Math.sin(fr / 14 + i * 1.7));
        return <div key={i} style={{position: 'absolute', left: 0, top: 0, width: r, height: r, borderRadius: '50%', background: 'rgba(235,240,245,0.9)', boxShadow: '0 0 6px rgba(255,240,210,0.7)', opacity: o, transform: `translate(${x}px, ${y}px)`}} />;
      })}
    </div>
  );
};
// starch burst — white puffs exploding radially out of the kernel
// centre (360, 580 in 720-stage), ease-out over 50f, then slow drift.
// This is the B1 explosion made to MOVE: the painted plate is the
// frozen instant, the burst is the motion. frozenFrame pins it (RS6).
const Burst = ({frame, count = 26, frozenFrame = null, cx = 360, cy = 580}) => {
  const fr = frozenFrame !== null ? frozenFrame : frame;
  return (
    <div style={{position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', zIndex: 3}}>
      {Array.from({length: count}).map((_, i) => {
        const ang = (i * 137.5 * Math.PI) / 180; // golden-angle spread
        const dist = 40 + (i % 5) * 42;
        const t = Math.min(1, fr / 50);
        const ease = 1 - (1 - t) * (1 - t) * (1 - t);
        const drift = Math.max(0, fr - 50) * 0.12;
        const x = cx + Math.cos(ang) * dist * ease + Math.cos(ang) * drift;
        const y = cy + Math.sin(ang) * dist * ease * 0.9 - drift * 0.6;
        const r = 4 + (i % 4) * 3.5;
        const o = 0.25 + 0.55 * (1 - t * 0.5);
        return <div key={i} style={{position: 'absolute', left: 0, top: 0, width: r * 2, height: r * 2, borderRadius: '50%', background: 'rgba(255,252,245,0.95)', boxShadow: '0 0 12px rgba(255,240,210,0.8)', opacity: o, transform: `translate(${x}px, ${y}px)`}} />;
      })}
    </div>
  );
};
// steam jets escaping the cracks (B3) — white jets rising along
// slightly curved paths, tangent-oriented (2D1).
const SteamJets = ({frame, count = 12}) => (
  <div style={{position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', zIndex: 3}}>
    {Array.from({length: count}).map((_, i) => {
      const t = ((frame * (0.004 + (i % 3) * 0.0012) + i * 0.13) % 1);
      const x0 = 140 + (i % 4) * 130, y0 = 1150;
      const xc = x0 + (i % 2 === 0 ? 60 : -60), yc = 920;
      const x1 = x0 + (i % 3 === 0 ? 90 : -70), y1 = 690;
      const x = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * xc + t * t * x1;
      const y = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * yc + t * t * y1;
      const dx = 2 * (1 - t) * (xc - x0) + 2 * t * (x1 - xc);
      const dy = 2 * (1 - t) * (yc - y0) + 2 * t * (y1 - yc);
      const ang = Math.atan2(dy, dx) * 180 / Math.PI + 90;
      const r = 3 + (i % 3) * 2.2;
      const o = 0.25 + 0.55 * (1 - t);
      return <div key={i} style={{position: 'absolute', left: 0, top: 0, width: r * 2, height: r * 2.6, borderRadius: '50%', background: 'rgba(255,250,240,0.9)', boxShadow: '0 0 10px rgba(255,220,160,0.85)', opacity: o, transform: `translate(${x}px, ${y}px) rotate(${ang}deg)`}} />;
    })}
  </div>
);
// heat shimmer — a warm glow band pulsing from below (B2/B3), the
// living thing on the cross-section holds.
const HeatGlow = ({frame, top = 1000}) => {
  const o = 0.10 + 0.08 * Math.sin(frame / 12);
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top, height: 280, zIndex: 3, pointerEvents: 'none', background: 'linear-gradient(180deg, rgba(255,150,40,0) 0%, rgba(255,150,40,0.25) 50%, rgba(255,150,40,0) 100%)', opacity: o / 0.18}} />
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
const Chip = ({frame, f, children, left, top, color = '#FFD166', glow = null, out = null, strike = false}) => {
  const sc = 0.6 + 0.4 * ramp(frame, f, 12);
  const op = ramp(frame, f, 6);
  if (op <= 0) return null;
  const o = out === null ? 1 : 1 - ramp(frame, out, 12);
  if (o <= 0) return null;
  return (
    <div style={{position: 'absolute', left, top, zIndex: 6, background: 'rgba(6,18,31,0.93)', color, fontFamily: FONT, fontWeight: 800, fontSize: 25, padding: '9px 17px', borderRadius: 10, border: '2px solid rgba(255,209,102,0.75)', opacity: op * o, transform: `scale(${sc})`, whiteSpace: 'nowrap', boxShadow: glow || 'none', textDecoration: strike ? 'line-through' : 'none'}}>{children}</div>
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
    <div style={{position: 'absolute', left: 36, top: 140, zIndex: 6, background: 'rgba(6,18,31,0.93)', color: '#FFD166', fontFamily: FONT, fontWeight: 800, fontSize: 25, padding: '9px 17px', borderRadius: 10, border: '2px solid rgba(255,209,102,0.75)', opacity: op, transform: `scale(${sc})`, whiteSpace: 'nowrap'}}>
      {val}{label}
    </div>
  );
};

// ---------- beat boundaries from sentence starts + J-CUT (+15f) ----------
const BS = SB.map((s) => F(s[0])); // start frame of each sentence
// J-CUT: picture cut = sentence start + 15f (0.5 s); audio leads picture.
const C2 = BS[2] + 15; // S3  — B1 -> B2
const C3 = BS[4] + 15; // S5  — B2 -> B3
const C4 = BS[6] + 15; // S7  — B3 -> B4
const C5 = BS[8] + 15; // S9  — B4 -> B5 (loop-back)
const WEXP = wordAtS(1, 'exploded');
const WWATER = wordAtS(3, 'water');
const WCLIMBS = wordAtS(5, 'climbs');
const WCRACKS = wordAtS(6, 'cracks');
const WFORTY = wordAtS(7, 'forty');
const WPOP = wordAtS(8, 'pop');
const WFING = wordAtS(9, 'fingernail');
const fOf = (w, fb) => (w != null ? F(w) : fb);

// ---------- B1 TERTIPU DULU (S1-S2): plate-pan. Frame 1 = a single
// kernel in a dark steel pan, mid-explosion in slow motion, white
// starch bursting out, steam curling. NO explanation on screen for
// the first 8 seconds. Camera: MACRO LOCKED. LIVING CAMERA: punch on
// "exploded". THREAD IN: frame 1 (the explosion + steam are born here).
const BeatB1 = ({frame}) => {
  const dur = C2;
  const expF = fOf(WEXP, 45);
  const sizeF = fOf(wordAtS(1, 'thirty'), 60);
  const noF = BS[1];
  return (
    <Stage frame={frame} dur={dur} from={1.35} to={1.35} origin="50% 45%"
      scaleFn={(fr) => punch(fr, expF, 8)}
      scene={<Bg src="bgimg-ep26/plate-pan.jpg" />}>
      <Burst frame={frame} count={26} />
      <Steam frame={frame} count={20} speed={0.5} />
      {/* hook chip f=-6: already partway at frame 0, visible in frame 1 */}
      <Chip frame={frame} f={-6} left={36} top={140}>THIS KERNEL JUST EXPLODED</Chip>
      <Chip frame={frame} f={sizeF} left={36} top={200} color="#FFF3D6">30–40× IN 0.09 S</Chip>
      <Chip frame={frame} f={noF} left={36} top={260} color="#FFF3D6">NO FUSE. NO FIRE.</Chip>
      <Grade color="rgba(245,166,35,0.10)" opacity={1} />
    </Stage>
  );
};

// ---------- B2 INSIDE (S3-S4): plate-cross (hero cross-section). The
// kernel cut open: hard golden shell, water droplets inside, steam
// building, heat glow from below. Camera: PUSH-IN SLOW (dive into the
// kernel). THREAD: steam drift carries over from B1 (the steam that
// burst out is now shown trapped inside); chip zone (top 140) carries
// the sentence. LIVING CAMERA: punch on "water".
const BeatB2 = ({frame}) => {
  const start = C2;
  const f = frame - start;
  const dur = C3 - start;
  const waterF = fOf(WWATER, 9) - start;
  const steamF = fOf(wordAtS(4, 'steam'), 60) - start;
  return (
    <Stage frame={f} dur={dur} from={1.15} to={1.42} origin="50% 50%"
      scaleFn={(fr) => punch(fr, waterF, 8)}
      scene={<Bg src="bgimg-ep26/plate-cross.jpg" />}>
      <Steam frame={f} count={18} speed={0.45} />
      <HeatGlow frame={f} top={1000} />
      <Chip frame={f} f={waterF} left={36} top={140}>14% WATER</Chip>
      <Chip frame={f} f={steamF} left={36} top={200} color="#FFF3D6">STEAM TRAPPED</Chip>
      <Grade color="rgba(245,166,35,0.10)" opacity={1} />
    </Stage>
  );
};

// ---------- B3 PRESSURE (S5-S6): plate-pressure. The same
// cross-section under pressure: a pressure gauge climbing, cracks
// forming in the shell, steam jets escaping; hot orange grade.
// Camera: MACRO LOCKED + RS1 jump-cut punch-in 1.0->1.6->2.6x (hard
// steps at S5 start +40f/+85f = beat-local 25/70, ticks in the mix at
// the same times), once per episode. THREAD: steam carries over from
// B2 (now jets, not drift); the gauge needle climbs while the "10x"
// counter arrives in decaying steps (NS3). RS4: "180°C" chip holds
// >=1 s. LIVING CAMERA: RS1 punch-in IS the decisive action on
// "climbs"; boom on "cracks".
const BeatB3 = ({frame}) => {
  const start = C3;
  const f = frame - start;
  const dur = C4 - start;
  const tenF = fOf(wordAtS(5, 'ten'), 9) - start;
  const degF = fOf(wordAtS(5, 'one'), 62) - start;
  const crackF = fOf(WCRACKS, 108) - start;
  // RS1 steps at S5 start +40f/+85f (global -> beat-local 25/70)
  const punchStep = f < 25 ? 1.0 : f < 70 ? 1.6 : 2.6;
  // crack glow pulses after the shell cracks
  const crackGlow = f >= crackF ? 0.5 + 0.5 * Math.sin(f / 9) : 0;
  return (
    <Stage frame={f} dur={dur} from={1.18} to={1.18} origin="50% 60%"
      scaleFn={() => punchStep}
      scene={<Bg src="bgimg-ep26/plate-pressure.jpg" />}>
      <SteamJets frame={f} count={12} />
      <div style={{position: 'absolute', inset: 0, zIndex: 3, pointerEvents: 'none', background: 'radial-gradient(ellipse at 50% 55%, rgba(255,90,20,0.28) 0%, rgba(255,90,20,0) 65%)', opacity: crackGlow}} />
      <Counter frame={f} atF={tenF} target={10} label="× AIR PRESSURE" />
      <Chip frame={f} f={degF} left={36} top={200} color="#FFF3D6">180°C</Chip>
      <Chip frame={f} f={crackF} left={36} top={260} color="#FFF3D6">THE SHELL CRACKS</Chip>
      <Grade color="rgba(255,90,20,0.12)" opacity={1} />
    </Stage>
  );
};

// ---------- B4 BLOOM (S7-S8): plate-bloom. The starch foam swelling
// into a finished popcorn; scale reveal — one tiny unpopped kernel
// beside one big finished popcorn. Camera: PULL-BACK SLOW (the reveal
// IS the pull-back). THREAD: steam drift carries over from B3 (the
// escaping steam is now the bloom's breath); starch particles keep
// floating. LIVING CAMERA: punch on "forty".
// EDGE: pull-back 1.35 -> 1.10, no pan — no edge risk.
const BeatB4 = ({frame}) => {
  const start = C4;
  const f = frame - start;
  const dur = C5 - start;
  const fortyF = fOf(WFORTY, 9) - start;
  const popF = fOf(WPOP, 90) - start;
  return (
    <Stage frame={f} dur={dur} from={1.35} to={1.10} origin="50% 50%"
      scaleFn={(fr) => punch(fr, fortyF, 8)}
      scene={<Bg src="bgimg-ep26/plate-bloom.jpg" />}>
      <Steam frame={f} count={16} speed={0.4} />
      <Chip frame={f} f={fortyF} left={36} top={140}>STARCH ×30–40</Chip>
      <Chip frame={f} f={popF} left={36} top={200} color="#FFF3D6">THE POP = STEAM</Chip>
      <Grade color="rgba(245,166,35,0.10)" opacity={1} />
    </Stage>
  );
};

// ---------- B5 LOOP-BACK (S9): plate-pan again, frame-1's EXACT
// framing (scale 1.35, origin 50% 45% — B1 frame-0 scale/origin).
// AC5: one-frame snap (B4 end 1.10 -> 1.35) + 0.4 s settle tail to
// 1.35 (already at target; the settle is the snap itself). RS6:
// during S9 the steam/burst freeze while the camera arcs
// (bullet-time freeze-orbit, arc -40..40px). LIVING CAMERA: snap on
// "fingernail" + freeze-orbit. THREAD: steam drift carries over from
// B4; the same kernel, the same pan — now a pressure cooker.
// TEXT: the payoff chip is a plain chip (NOT a CenterChip).
const BeatB5 = ({frame}) => {
  const start = C5;
  const f = frame - start;
  const dur = TOTAL - start;
  const s9F = BS[8] - start; // S9 starts; freeze begins (=-15: S9 audio
  // leads the picture cut by the 15f J-cut, so the freeze is active for
  // the whole B5 beat). The frozen Burst/Steam are pinned at beat-local
  // frame 0 — B1's frame-0 state — so the loop-back frame matches frame
  // 1 exactly (pinning at s9F=-15 mirrored the burst into scattered
  // white dots, seen in QC stills f1100/f1150).
  const fingF = fOf(WFING, 75) - start;
  const frozen = f >= s9F;
  // snap-settle: frame 0 of the sub-beat holds B4's end framing (1.10),
  // frame 1 snaps to 1.35, then holds (already at B1 frame-0 scale).
  const trailScale = (() => {
    const fr = f;
    if (fr < 1) return 1.10;
    return 1.35;
  })();
  // freeze-orbit arc: -40..40px across the loop-back, on-screen 54px
  // at scale 1.35 < 108px overflow — full-bleed safe.
  const arc = mapRange(f, 0, dur, -40, 40);
  return (
    <AbsoluteFill style={{overflow: 'hidden', backgroundColor: '#0A1E2A'}}>
      <div style={{position: 'absolute', inset: 0, transform: `scale(${trailScale}) translate(${arc}px, 0px)`, transformOrigin: '50% 45%'}}>
        <Bg src="bgimg-ep26/plate-pan.jpg" />
      </div>
      <Burst frame={f} count={14} frozenFrame={frozen ? 0 : null} />
      <Steam frame={f} count={20} speed={0.5} frozenFrame={frozen ? 0 : null} />
      <Chip frame={f} f={fingF} left={36} top={140}>A PRESSURE COOKER — FINGERNAIL-SIZED</Chip>
      <Grade color="rgba(245,166,35,0.10)" opacity={1} />
    </AbsoluteFill>
  );
};

// ---------- captions: ONE system (Ricky 2026-12-05 final spec) —
// Montserrat ExtraBold, dark smoked pill rgba(28,28,32,0.58), luminance
// frost on the spoken word, upcoming words 82% white, pop spring, no
// outline. RS7: fontSize 38 in the 720-stage = 57px at 1080p (>=56px).
// NS2: hero words act their meaning ("steam" white-wisp glow,
// "exploded" amber burst). NS5: the outgoing phrase fades over 4f
// overlapping the next entry.
const normWord = (s) => s.toLowerCase().replace(/[^a-z0-9']/g, '');
const HERO_STYLE = {
  steam: {color: '#FFFFFF', textShadow: '0 0 12px rgba(255,255,255,0.8)'},
  exploded: {color: '#FFD166', textShadow: '0 0 12px rgba(255,209,102,0.8)'},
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

export const Popcorn = () => {
  const frame = useCurrentFrame();
  let beat = null;
  if (frame < C2) beat = <BeatB1 frame={frame} />;
  else if (frame < C3) beat = <BeatB2 frame={frame} />;
  else if (frame < C4) beat = <BeatB3 frame={frame} />;
  else if (frame < C5) beat = <BeatB4 frame={frame} />;
  else beat = <BeatB5 frame={frame} />;
  return (
    <AbsoluteFill style={{backgroundColor: '#000'}}>
      <style>{`@font-face { font-family: 'Montserrat'; src: url(${FONT_URL}) format('truetype'); font-weight: 800; font-style: normal; font-display: swap; }`}</style>
      <div style={{position: 'absolute', width: 720, height: 1280, transform: 'scale(1.5)', transformOrigin: 'top left'}}>
        {beat}
        <Grain frame={frame} />
        <Captions />
      </div>
      <Audio src={staticFile('voice-ep26/mix-final.wav')} volume={1} />
    </AbsoluteFill>
  );
};
