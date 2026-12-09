import React from 'react';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame, interpolate, spring} from 'remotion';
import TOKENS from './tokens-ep25.json';

// EP25 — KAWAH IJEN (blue fire). Grammar (night-climb skeleton):
// hook on a dark trail -> climb with gas masks -> first blue flame at
// the rim -> NOT-LAVA correction -> fumarole cross-section as the hero
// mechanism shot -> molten sulfur rivers -> daylight invisibility ->
// miners' human cost -> acid-lake scale reveal -> present-tense ongoing
// payoff over the loop-back frame (frame 1 framing: plate-trail at
// B1's exact frame-0 scale/origin, reached by a one-frame snap +
// settle tail, AC5). LOOK: gaya-3D grammar standard look (teal-navy +
// amber, electric-blue sulfur light as the episode's signal colour).
// Beat boundaries derive from the shipped whisper tokens
// (TOKENS.sentenceBounds) with a J-CUT (§2d): every beat's picture cut
// happens 0.5 s (15f) AFTER its opening sentence starts, so the next
// sentence's audio leads the picture. Captions stay on token timing
// (never shifted). ONE-THREAD-CONTINUES (§2c): at every beat cut at
// least one thread continues — the blue-flame glow / smoke drift / chip
// zone carries across; the thread is stated per cut in a comment.
// Camera modes per beat: B1 push-in fast | B2 lateral pan, two pushes |
// B3 dive/selam | B4 macro locked (RS1 punch-in 1.0->1.6->2.6x inside) |
// B5 orbit-arc | B6 pull-back slow | B7 push-in slow | B8 snap-settle +
// freeze-orbit. 8 distinct modes, no two consecutive beats share mode
// + speed class. LIVING CAMERA (Ricky 2026-12-09 19:49 — hard rule):
// EVERY landing word/keyword triggers ONE decisive camera action
// (punch-in/snap) — implemented as a small scale jump (1.0->1.12x over
// 6-10f) at the keyword frame on top of the beat's base move: fire
// (B1), masks (B2), blue (B3), RS1 punch-in (B4), five (B5), sunlight
// (B6), shoulders (B7), pH (B8 lake) + freeze-orbit on climbing (B8
// loop-back). A beat whose camera only glides constantly = KAKU = FAIL.
// Lighting passport: cold blue night light in B1-B5; pale dawn in B6;
// warm dusk in B7-B8. Vector figures take a blue rim from the flame
// side + teal-navy shadow (#0A1E2A).
// HUNT #14: AC1 entry 12f/opacity 6f, AC4 stagger 1-3f, NO visible
// spring anywhere (no CenterChip this episode — S13 payoff is a plain
// chip), AC5 snap+tail on loop-back, AC6 two-push pan, AC7 crisp steps
// no blur, AC8 every hold keeps one living thing (smoke drift, flame
// flicker), RS1 once in B4, RS4 hold >=1s on the "90 KG" counter and on
// "600°C", RS5 hero mechanism beat >=3s (B4 = 8.1 s), RS6 freeze-orbit
// on S13, RS7 caption 38px in the 720-stage = 57px at 1080p, NS2
// keywords act their meaning ("BURNS BLUE" blue-glow pulse, caption
// word "blue" electric blue, "NOT LAVA ✗" stamp), NS5 phrase exit one
// word/frame overlapping next entry ~2f.
// EDGE-GAP LESSON (Ep23 B2 run-4): max on-screen shift < scale
// overflow — pan values below keep shift <= 75px at scale 1.25
// (overflow 90px/side); pans run negative or zero, never positive past
// the margin. VO-DOMINANCE LESSON (Ep23): wind kept <=0.05 in the mix.
const SB = TOKENS.sentenceBounds; // [[start,end] x13] seconds
const F = (sec) => Math.round(sec * 30);
export const EP25_FRAMES = 1864; // 62.133 s * 30
const TOTAL = EP25_FRAMES;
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
// raw whisper words normalise numbers to digits ("ninety" -> "90").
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
// drifting sulfur smoke (transform-only, AC13) — the motion carrier.
// Blue-grey at night, pale at dawn. frozenFrame pins the drift (RS6).
const Mist = ({frame, count = 20, speed = 0.5, frozenFrame = null, tint = 'blue'}) => {
  const fr = frozenFrame !== null ? frozenFrame : frame;
  const col = tint === 'pale' ? 'rgba(220,225,235,0.9)' : 'rgba(150,200,255,0.9)';
  const glow = tint === 'pale' ? 'rgba(200,210,220,0.6)' : 'rgba(90,160,255,0.7)';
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
// flickering blue flame tongues (transform + opacity only) — pointed
// teardrop SVG flames with a bright core at the base and a soft glow,
// anchored on the painted fire zone so they read as licks of flame
// rising from the crater floor (NOT free-floating capsules).
// frozenFrame pins the flicker (RS6 freeze-orbit).
const Flames = ({frame, top = 780, count = 7, frozenFrame = null, left0 = 110, gap = 72}) => {
  const fr = frozenFrame !== null ? frozenFrame : frame;
  return (
    <div style={{position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', zIndex: 3}}>
      {Array.from({length: count}).map((_, i) => {
        const ph = Math.sin(fr / 7 + i * 1.9);
        const h = 48 + (i % 3) * 16 + ph * 10;
        const w = 24 + (i % 2) * 5;
        const o = 0.6 + 0.35 * Math.abs(Math.sin(fr / 9 + i * 2.3));
        const jitter = ((i * 37) % 3 - 1) * 14; // stagger baselines — no even row
        return (
          <svg key={i} width={w * 2} height={h} viewBox="0 0 40 60"
            style={{position: 'absolute', left: left0 + i * gap, top: top - h + jitter, opacity: o, transform: `scaleY(${0.85 + 0.15 * ph})`, transformOrigin: '50% 100%', filter: 'drop-shadow(0 0 10px rgba(80,170,255,0.75))'}}>
            <defs>
              <linearGradient id={`fl${i}`} x1="0" y1="1" x2="0" y2="0">
                <stop offset="0%" stopColor="#EAF7FF" />
                <stop offset="45%" stopColor="#7FD4FF" />
                <stop offset="100%" stopColor="rgba(40,100,255,0.15)" />
              </linearGradient>
            </defs>
            <path d="M20 0 C 30 18, 36 30, 36 44 A 16 16 0 1 1 4 44 C 4 30, 10 18, 20 0 Z" fill={`url(#fl${i})`} />
            <path d="M20 22 C 25 32, 28 38, 28 46 A 8 8 0 1 1 12 46 C 12 38, 15 32, 20 22 Z" fill="rgba(230,247,255,0.9)" />
          </svg>
        );
      })}
    </div>
  );
};
// sulfur gas streams rising along curved MotionPaths, tangent-oriented
// (2D1) — the mechanism made visible in B4.
const GasStreams = ({frame, count = 12}) => (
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
      return <div key={i} style={{position: 'absolute', left: 0, top: 0, width: r * 2, height: r * 2.6, borderRadius: '50%', background: 'rgba(140,210,255,0.9)', boxShadow: '0 0 10px rgba(90,170,255,0.85)', opacity: o, transform: `translate(${x}px, ${y}px) rotate(${ang}deg)`}} />;
    })}
  </div>
);
// (AC10 crack-reveal was cut after QC: under the RS1 2.6x punch the
// SVG crack lines read as cartoon lightning zigzags at the frame edge.
// The painted plate already carries the fissures; gas streams +
// flame tongues carry the mechanism instead.)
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
const Chip = ({frame, f, children, left, top, color = '#7FD4FF', glow = null, out = null, strike = false}) => {
  const sc = 0.6 + 0.4 * ramp(frame, f, 12);
  const op = ramp(frame, f, 6);
  if (op <= 0) return null;
  const o = out === null ? 1 : 1 - ramp(frame, out, 12);
  if (o <= 0) return null;
  return (
    <div style={{position: 'absolute', left, top, zIndex: 6, background: 'rgba(6,18,31,0.93)', color, fontFamily: FONT, fontWeight: 800, fontSize: 25, padding: '9px 17px', borderRadius: 10, border: '2px solid rgba(87,199,212,0.75)', opacity: op * o, transform: `scale(${sc})`, whiteSpace: 'nowrap', boxShadow: glow || 'none', textDecoration: strike ? 'line-through' : 'none'}}>{children}</div>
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
    <div style={{position: 'absolute', left: 36, top: 140, zIndex: 6, background: 'rgba(6,18,31,0.93)', color: '#7FD4FF', fontFamily: FONT, fontWeight: 800, fontSize: 25, padding: '9px 17px', borderRadius: 10, border: '2px solid rgba(87,199,212,0.75)', opacity: op, transform: `scale(${sc})`, whiteSpace: 'nowrap'}}>
      {val} {label}
    </div>
  );
};
// Climber silhouette (vector, back view, named-bone style): dark coat,
// headlamp with blue-white glow, gas-mask strap, walking bob + leg
// swing + headlamp sway. Blue rim from the flame side + teal-navy
// shadow (lighting passport). B1: on the trail, walking toward the
// blue glow. B2: further up the trail, headlamp bobbing.
const Climber = ({frame, left = 52, top = 900}) => {
  const bob = Math.sin(frame / 9) * 3;
  const sway = Math.sin(frame / 22) * 4;
  const leg = Math.sin(frame / 9) * 14;
  return (
    <div style={{position: 'absolute', left, top: top + bob, zIndex: 5}}>
      <svg width={110} height={200} viewBox="0 0 110 200">
        {/* ground shadow — grounds the figure on the trail */}
        <ellipse cx="55" cy="196" rx="42" ry="6" fill="rgba(0,0,0,0.4)" />
        {/* coat — muted blue rim on the flame (right) side */}
        <path d="M55 30 L78 60 L86 150 L70 185 L40 185 L24 150 L32 60 Z" fill="#132A38" stroke="#5E93B5" strokeWidth="1.5" />
        {/* head + headlamp */}
        <circle cx="55" cy="18" r="14" fill="#132A38" stroke="#5E93B5" strokeWidth="1.5" />
        <g transform={`rotate(${sway} 55 18)`}>
          <circle cx="55" cy="10" r="5" fill="#DFF2FF" />
          <circle cx="55" cy="10" r="12" fill="rgba(127,212,255,0.30)" />
        </g>
        {/* backpack */}
        <rect x="38" y="52" width="34" height="46" rx="8" fill="#162F3E" stroke="#5E93B5" strokeWidth="1.2" />
        {/* walking legs */}
        <g transform={`rotate(${leg} 47 150)`}>
          <rect x="41" y="150" width="13" height="48" rx="4" fill="#132A38" stroke="#5E93B5" strokeWidth="1" />
        </g>
        <g transform={`rotate(${-leg} 63 150)`}>
          <rect x="57" y="150" width="13" height="48" rx="4" fill="#132A38" stroke="#5E93B5" strokeWidth="1" />
        </g>
      </svg>
    </div>
  );
};
// Miner breaking sulfur (vector): bent torso, steel bar swinging down
// onto yellow sulfur crust, body bob. Blue rim from the flame side.
const MinerBreaker = ({frame, left = 48, top = 920, scale = 1}) => {
  const swing = -18 + 34 * (0.5 + 0.5 * Math.sin(frame / 11));
  const bob = Math.sin(frame / 14) * 2;
  return (
    <div style={{position: 'absolute', left, top: top + bob, zIndex: 5, transform: `scale(${scale})`, transformOrigin: 'top left'}}>
      <svg width={150} height={190} viewBox="0 0 150 190">
        {/* ground shadow */}
        <ellipse cx="72" cy="186" rx="52" ry="6" fill="rgba(0,0,0,0.4)" />
        {/* sulfur crust pile */}
        <ellipse cx="105" cy="178" rx="38" ry="10" fill="#C9A52E" />
        <ellipse cx="95" cy="172" rx="18" ry="7" fill="#D9B93A" />
        {/* bent torso */}
        <path d="M55 60 L85 55 L95 110 L70 125 L45 110 Z" fill="#1E3242" stroke="#5E93B5" strokeWidth="1.5" />
        {/* head with mask strap */}
        <circle cx="62" cy="42" r="13" fill="#132A38" stroke="#5E93B5" strokeWidth="1.5" />
        <rect x="50" y="38" width="24" height="7" rx="3" fill="#7FB8D8" opacity="0.7" />
        {/* swinging arm + steel bar */}
        <g transform={`rotate(${swing} 82 62)`}>
          <rect x="80" y="58" width="52" height="8" rx="4" fill="#3A4A55" stroke="#5E93B5" strokeWidth="1" />
          <rect x="126" y="56" width="14" height="12" rx="2" fill="#8A97A3" />
        </g>
        {/* legs, braced */}
        <rect x="51" y="122" width="13" height="62" rx="4" fill="#132A38" stroke="#5E93B5" strokeWidth="1" />
        <rect x="75" y="122" width="13" height="62" rx="4" fill="#132A38" stroke="#5E93B5" strokeWidth="1" />
      </svg>
    </div>
  );
};
// Miner carrying twin baskets (vector): pole across the shoulders, two
// yellow sulfur baskets, slow climb up the crater wall (rises ~45px
// across the beat) + climbing bob + forward lean.
const MinerCarrier = ({frame, left = 510, top = 880}) => {
  const climb = -0.15 * frame;
  const bob = Math.sin(frame / 8) * 3;
  const lean = 6 + Math.sin(frame / 16) * 2;
  return (
    <div style={{position: 'absolute', left, top: top + climb + bob, zIndex: 5, transform: `rotate(${lean}deg)`}}>
      <svg width={140} height={200} viewBox="0 0 140 200">
        {/* ground shadow */}
        <ellipse cx="70" cy="196" rx="46" ry="6" fill="rgba(0,0,0,0.4)" />
        {/* shoulder pole */}
        <rect x="8" y="58" width="124" height="7" rx="3" fill="#6A4A22" stroke="#8A6A3A" strokeWidth="1" />
        {/* baskets */}
        <path d="M10 66 L34 66 L30 108 L14 108 Z" fill="#C9A52E" stroke="#7A5E14" strokeWidth="1.5" />
        <path d="M106 66 L130 66 L126 108 L110 108 Z" fill="#C9A52E" stroke="#7A5E14" strokeWidth="1.5" />
        {/* torso, leaning into the load */}
        <path d="M70 30 L88 58 L92 130 L78 165 L52 165 L48 130 L52 58 Z" fill="#1E3242" stroke="#5E93B5" strokeWidth="1.5" />
        {/* head */}
        <circle cx="70" cy="18" r="13" fill="#132A38" stroke="#5E93B5" strokeWidth="1.5" />
        {/* legs, climbing step */}
        <rect x="55" y="164" width="13" height="34" rx="4" fill="#132A38" stroke="#5E93B5" strokeWidth="1" />
        <rect x="73" y="164" width="13" height="34" rx="4" fill="#132A38" stroke="#5E93B5" strokeWidth="1" />
      </svg>
    </div>
  );
};

// ---------- beat boundaries from sentence starts + J-CUT (+15f) ----------
const BS = SB.map((s) => F(s[0])); // start frame of each sentence
// J-CUT: picture cut = sentence start + 15f (0.5 s); audio leads picture.
const C2 = BS[2] + 15; // S3  284 — B1 -> B2
const C3 = BS[3] + 15; // S4  422 — B2 -> B3
const C4 = BS[5] + 15; // S6  640 — B3 -> B4
const C5 = BS[7] + 15; // S8  883 — B4 -> B5
const C6 = BS[8] + 15; // S9  1084 — B5 -> B6
const C7 = BS[9] + 15; // S10 1197 — B6 -> B7
const C8 = BS[11] + 15; // S12 1496 — B7 -> B8
const LOOP = BS[12] + 15; // S13 1696 — B8 lake -> loop-back trail
const WFIRE = wordAtS(1, 'fire');
const WMASKS = wordAtS(3, 'masks');
const WBLUE = wordAtS(4, 'blue');
const WESC = wordAtS(6, 'escapes');
const WFIVE = wordAtS(8, 'five');
const WSUN = wordAtS(9, 'sunlight');
const WSHOULD = wordAtS(11, 'shoulders');
const WPH = wordAtS(12, 'pH');
const fOf = (w, fb) => (w != null ? F(w) : fb);

// ---------- B1 HOOK (S1-S2): plate-trail. Frame 1 = a climber on a dark
// night trail, headlamp on, electric-blue glow ahead in the crater.
// Camera: PUSH-IN FAST. LIVING CAMERA: punch on "fire" (f=120).
// THREAD IN: frame 1 (blue glow + climber + smoke are born here).
const BeatB1 = ({frame}) => {
  const dur = C2;
  const fireF = fOf(WFIRE, 120);
  return (
    <Stage frame={frame} dur={dur} from={1.30} to={1.55} origin="50% 45%"
      scaleFn={(fr) => punch(fr, fireF, 8)}
      scene={<Bg src="bgimg-ep25/plate-trail.jpg" />}>
      <Flames frame={frame} top={640} count={7} />
      <Mist frame={frame} count={20} speed={0.5} />
      <Climber frame={frame} left={52} top={900} />
      {/* hook chip f=-6: already partway at frame 0, visible in frame 1 */}
      <Chip frame={frame} f={-6} left={36} top={140}>YOU CLIMB AT 2 A.M.</Chip>
      <Chip frame={frame} f={BS[1]} left={36} top={200} color="#9FE8C9">KAWAH IJEN, EAST JAVA</Chip>
      <Grade color="rgba(60,120,220,0.10)" opacity={1} />
    </Stage>
  );
};

// ---------- B2 THE CLIMB (S3): plate-climb. Dark trail winding up,
// headlamps bobbing, gas masks on, sulfur smoke curling across the
// path. Camera: LATERAL PAN in TWO pushes (AC6).
// THREAD: climber figure + headlamp glow + blue flame glow carry over
// from B1 (same figure, further up the trail); smoke drift continues.
// EDGE FIX (Ep23 B2 lesson): pan runs NEGATIVE (0 -> -35 -> -60) at
// scale 1.25 — max on-screen shift 60*1.25 = 75px < 90px overflow.
const BeatB2 = ({frame}) => {
  const start = C2;
  const f = frame - start;
  const dur = C3 - start;
  const masksF = fOf(WMASKS, 27) - start;
  const stingF = fOf(wordAtS(3, 'stinging'), 74) - start;
  const panX = f < dur * 0.55
    ? interpolate(f, [0, dur * 0.55], [0, -35], clamp)
    : interpolate(f, [dur * 0.55, dur], [-35, -60], clamp);
  return (
    <Stage frame={f} dur={dur} from={1.25} to={1.25} origin="50% 50%" panX={0}
      panFn={() => panX}
      scaleFn={(fr) => punch(fr, masksF, 8)}
      scene={<Bg src="bgimg-ep25/plate-climb.jpg" />}>
      <Mist frame={f} count={22} speed={0.55} />
      <Climber frame={f} left={480} top={860} />
      <Chip frame={f} f={masksF} left={36} top={140}>GAS MASKS ON</Chip>
      <Chip frame={f} f={stingF} left={36} top={200} color="#9FE8C9">STINGING AIR</Chip>
      <Grade color="rgba(60,120,220,0.10)" opacity={1} />
    </Stage>
  );
};

// ---------- B3 FIRST FLAME (S4-S5): plate-rim. Crater rim at night;
// below, the crater floor burns electric blue; a "NOT LAVA" stamp
// lands on S5. Camera: DIVE/selam down into the crater.
// THREAD: smoke drift + blue flame glow carry over from B2 (the glow
// the climber walked toward is now the whole crater floor).
// LIVING CAMERA: snap on "blue" (f=88) — 1.0->1.12x over 6f.
const BeatB3 = ({frame}) => {
  const start = C3;
  const f = frame - start;
  const dur = C4 - start;
  const blueF = fOf(WBLUE, 88) - start;
  const notF = fOf(wordAtS(5, 'not'), 168) - start;
  const pulse = 0.5 + 0.5 * Math.sin(f / 9); // NS2: "BLUE FIRE" glows
  return (
    <Stage frame={f} dur={dur} from={1.15} to={1.42} origin="50% 55%" panYFrom={40} panY={-40}
      scaleFn={(fr) => punch(fr, blueF, 6)}
      scene={<Bg src="bgimg-ep25/plate-rim.jpg" />}>
      <Flames frame={f} top={1000} count={9} left0={80} gap={68} />
      <Mist frame={f} count={18} speed={0.45} />
      <Chip frame={f} f={blueF} left={36} top={140} glow={`0 0 ${12 + 16 * pulse}px rgba(80,170,255,0.65)`}>BLUE FIRE</Chip>
      <Chip frame={f} f={notF} left={36} top={200} color="#FF6B5E" strike>NOT LAVA ✗</Chip>
      <Grade color="rgba(60,120,220,0.10)" opacity={1} />
    </Stage>
  );
};

// ---------- B4 MECHANISM (S6-S7): plate-cross (hero cross-section).
// Crater wall cut open: sulfur gas escaping through cracks at 600°C,
// igniting the instant it touches air; flame tongues fill the frame
// (HERO MAKRO, RS5: 8.1 s >= 3 s). Gas streams rise along curved
// paths with tangent orientation (2D1); the painted fissures carry
// the cracks (SVG crack overlay cut after QC — read as lightning).
// Camera: MACRO LOCKED + RS1 jump-cut punch-in
// 1.0->1.6->2.6x (hard steps at S6 start +40f/+85f = global 665/710,
// ticks in the mix at the same times), once per episode.
// THREAD: blue flame glow carries over from B3 (flame tongues now fill
// the frame); "600°C" chip holds >=1 s (RS4).
const BeatB4 = ({frame}) => {
  const start = C4;
  const f = frame - start;
  const dur = C5 - start;
  const gasF = fOf(wordAtS(6, 'sulfur'), 9) - start;
  const degF = fOf(wordAtS(6, 'six'), 62) - start;
  const ignF = fOf(wordAtS(7, 'Touch'), 108) - start;
  // RS1 steps at S6 start +40f/+85f (global 665/710 -> beat-local 25/70)
  const punchStep = f < 25 ? 1.0 : f < 70 ? 1.6 : 2.6;
  return (
    <Stage frame={f} dur={dur} from={1.18} to={1.18} origin="50% 60%"
      scaleFn={() => punchStep}
      scene={<Bg src="bgimg-ep25/plate-cross.jpg" />}>
      <GasStreams frame={f} count={12} />
      <Flames frame={f} top={1000} count={8} left0={90} gap={70} />
      <Chip frame={f} f={gasF} left={36} top={140}>SULFUR GAS</Chip>
      <Chip frame={f} f={degF} left={36} top={200} color="#9FE8C9">600°C</Chip>
      <Chip frame={f} f={ignF} left={36} top={260} color="#9FE8C9">TOUCHES AIR — IT IGNITES</Chip>
      <Grade color="rgba(60,120,220,0.08)" opacity={1} />
    </Stage>
  );
};

// ---------- B5 MOLTEN RIVERS (S8): plate-rivers. Blue flame tongues
// five metres high; rivers of molten sulfur flowing downhill, still
// burning. Camera: ORBIT-ARC around the flame field.
// THREAD: flame tongues + blue glow carry over from B4 (same fire, now
// the rivers); gas-stream drift continues as smoke.
// EDGE: orbit pan 0 -> -60 x / 0 -> 25 y at scale 1.25 — on-screen
// 75px x, 31px y < 90px overflow (Ep23 B2 lesson).
// LIVING CAMERA: punch on "five" (f=9).
const BeatB5 = ({frame}) => {
  const start = C5;
  const f = frame - start;
  const dur = C6 - start;
  const fiveF = fOf(WFIVE, 9) - start;
  const moltF = fOf(wordAtS(8, 'molten'), 90) - start;
  return (
    <Stage frame={f} dur={dur} from={1.25} to={1.25} origin="50% 50%" panX={-60} panY={25}
      scaleFn={(fr) => punch(fr, fiveF, 8)}
      scene={<Bg src="bgimg-ep25/plate-rivers.jpg" />}>
      <Flames frame={f} top={1000} count={9} left0={70} gap={70} />
      <Mist frame={f} count={16} speed={0.4} />
      <Chip frame={f} f={fiveF} left={36} top={140}>5 M FLAMES</Chip>
      <Chip frame={f} f={moltF} left={36} top={200} color="#9FE8C9">MOLTEN SULFUR</Chip>
      <Grade color="rgba(60,120,220,0.10)" opacity={1} />
    </Stage>
  );
};

// ---------- B6 DAYLIGHT (S9): plate-dawn. The same crater in pale
// daylight — the flames gone, only smoke and yellow sulfur rock; the
// sun washes the fire out. Camera: PULL-BACK SLOW. The deliberate
// stillness beat: NO flames — the smoke keeps drifting (AC8).
// THREAD: smoke drift carries over from B5 (the fire is gone, the
// smoke is not); chip zone (top 140) carries the sentence.
// LIVING CAMERA: snap on "sunlight" (f=52).
const BeatB6 = ({frame}) => {
  const start = C6;
  const f = frame - start;
  const dur = C7 - start;
  const sunF = fOf(WSUN, 52) - start;
  return (
    <Stage frame={f} dur={dur} from={1.35} to={1.10} origin="50% 50%"
      scaleFn={(fr) => punch(fr, sunF, 6)}
      scene={<Bg src="bgimg-ep25/plate-dawn.jpg" />}>
      <Mist frame={f} count={22} speed={0.5} tint="pale" />
      <Chip frame={f} f={-15} left={36} top={140}>STILL BURNING — INVISIBLE BY DAY</Chip>
      <Grade color="rgba(220,220,200,0.10)" opacity={1} />
    </Stage>
  );
};

// ---------- B7 MINERS (S10-S11): plate-miners. A miner breaking cooled
// sulfur with a steel bar; a second miner carrying 90 kg up the steep
// crater wall (scale reveal — the crater's size read against a human).
// Camera: PUSH-IN SLOW. LIVING CAMERA: punch on "shoulders" (f=190).
// THREAD: smoke drift carries over from B6 (dawn smoke -> work smoke);
// the miner figures are the people B1-B2's climber becomes.
// RS4: "90 KG" counter holds >=1 s (persists to beat end, ~5.3 s).
const BeatB7 = ({frame}) => {
  const start = C7;
  const f = frame - start;
  const dur = C8 - start;
  const breakF = fOf(wordAtS(10, 'breaking'), 53) - start;
  const ninetyF = fOf(wordAtS(11, 'Ninety'), 139) - start;
  const twiceF = fOf(wordAtS(11, 'twice'), 256) - start;
  const shouldF = fOf(WSHOULD, 190) - start;
  return (
    <Stage frame={f} dur={dur} from={1.08} to={1.30} origin="50% 50%"
      scaleFn={(fr) => punch(fr, shouldF, 8)}
      scene={<Bg src="bgimg-ep25/plate-miners.jpg" />}>
      <Mist frame={f} count={18} speed={0.5} />
      {/* Breaker as a SMALL distant figure high on the left wall — the
          painted plate already has a detailed miner breaking sulfur at
          bottom-left; a full-size vector duplicate next to him read as a
          pasted-on pictogram (QC stills f1336). Small + distant reads as
          another worker on a ledge. */}
      <MinerBreaker frame={f} left={60} top={620} scale={0.65} />
      <MinerCarrier frame={f} left={500} top={700} />
      <Chip frame={f} f={breakF} left={36} top={200} color="#9FE8C9">BREAKING SULFUR</Chip>
      <Counter frame={f} atF={ninetyF} target={90} label="KG" />
      <Chip frame={f} f={twiceF} left={36} top={260} color="#9FE8C9">TWICE A DAY</Chip>
      <Grade color="rgba(245,166,35,0.08)" opacity={1} />
    </Stage>
  );
};

// ---------- B8 LAKE + PAYOFF (S12-S13): plate-lake, then plate-trail
// loop-back. The turquoise acid lake a kilometre wide, steam rising;
// then the camera settles back onto frame-1's EXACT framing (scale
// 1.30, origin 50% 45% — B1 frame-0 scale/origin). AC5: one-frame snap
// (lake end 1.25 -> trail 1.34) + 0.4 s settle tail to 1.30. RS6:
// during S13 the smoke/flames freeze while the camera arcs
// (bullet-time freeze-orbit, arc -40..40px). LIVING CAMERA: snap on
// "pH" (f=75) on the lake; freeze-orbit on "climbing" (S13).
// THREAD: steam/smoke drift carries over from B7; the blue flame glow
// returns with the loop-back trail plate (the fire is still burning).
// TEXT-COLLISION FIX (Ep23 B8 lesson): the three lake chips fade out
// before the plain payoff chip lands at f=185 — the payoff chip spans
// top 140 and would otherwise cover "1 KM WIDE".
const BeatB8 = ({frame}) => {
  const start = C8;
  const f = frame - start;
  const dur = TOTAL - start;
  const loopF = LOOP - start; // 200 — lake -> trail cut (S13 + 15f J-cut)
  const s13F = BS[12] - start; // 185 — S13 starts, freeze begins
  const kmF = fOf(wordAtS(12, 'kilometre'), 29) - start;
  const phF = fOf(WPH, 75) - start;
  const largF = fOf(wordAtS(12, 'largest'), 134) - start;
  const payF = BS[12] - start; // 185 — "Tonight..."
  const frozen = f >= s13F;
  // lake: slow push 1.15 -> 1.25 with the pH punch on top
  const lakeScale = (1.15 + 0.10 * ramp(f, 0, loopF)) * punch(f, phF, 6);
  // trail loop-back: frame 0 of the sub-beat holds the lake end framing
  // (1.25), frame 1 snaps to 1.34, then settles to 1.30 over 12f (0.4 s)
  const trailScale = (() => {
    const fr = f - loopF;
    if (fr < 1) return 1.25;
    return 1.34 - 0.04 * ramp(fr, 1, 12);
  })();
  // freeze-orbit arc: -40..40px across the loop-back, on-screen 52px
  // at scale 1.30 < 108px overflow — full-bleed safe.
  const arc = f < loopF ? 0 : mapRange(f, loopF, dur, -40, 40);
  const shimmer = 0.10 + 0.08 * Math.sin(f / 12);
  return (
    <AbsoluteFill style={{overflow: 'hidden', backgroundColor: '#0A1E2A'}}>
      {f < loopF ? (
        <div style={{position: 'absolute', inset: 0, transform: `scale(${lakeScale})`, transformOrigin: '50% 50%'}}>
          <Bg src="bgimg-ep25/plate-lake.jpg" />
        </div>
      ) : (
        <div style={{position: 'absolute', inset: 0, transform: `scale(${trailScale}) translate(${arc}px, 0px)`, transformOrigin: '50% 45%'}}>
          <Bg src="bgimg-ep25/plate-trail.jpg" />
        </div>
      )}
      {/* lake shimmer — the living thing on the lake hold */}
      {f < loopF && (
        <div style={{position: 'absolute', left: 0, right: 0, top: 640, height: 260, zIndex: 3, pointerEvents: 'none', background: 'linear-gradient(180deg, rgba(127,212,255,0) 0%, rgba(127,212,255,0.22) 50%, rgba(127,212,255,0) 100%)', opacity: shimmer / 0.18}} />
      )}
      <Mist frame={f} count={20} speed={0.5} frozenFrame={frozen ? s13F : null} />
      {f >= loopF && <Flames frame={f} top={640} count={7} frozenFrame={s13F} />}
      <Chip frame={f} f={kmF} out={payF - 2} left={36} top={140}>1 KM WIDE</Chip>
      <Chip frame={f} f={phF} out={payF - 2} left={36} top={200} color="#9FE8C9">pH 0.3</Chip>
      <Chip frame={f} f={largF} out={payF - 2} left={36} top={260} color="#9FE8C9">LARGEST ACID LAKE ON EARTH</Chip>
      <Chip frame={f} f={payF} left={36} top={140}>STILL BURNING. STILL CLIMBING.</Chip>
      <Grade color="rgba(245,166,35,0.08)" opacity={1} />
    </AbsoluteFill>
  );
};

// ---------- captions: ONE system (Ricky 2026-12-05 final spec) —
// Montserrat ExtraBold, dark smoked pill rgba(28,28,32,0.58), luminance
// frost on the spoken word, upcoming words 82% white, pop spring, no
// outline. RS7: fontSize 38 in the 720-stage = 57px at 1080p (>=56px).
// NS2: hero word "blue" glows electric blue. NS5: the outgoing phrase
// fades over 4f overlapping the next entry.
const normWord = (s) => s.toLowerCase().replace(/[^a-z0-9']/g, '');
const HERO_STYLE = {
  blue: {color: '#7FD4FF', textShadow: '0 0 12px rgba(80,180,255,0.8)'},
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

export const KawahIjen = () => {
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
      <Audio src={staticFile('voice-ep25/mix-final.wav')} volume={1} />
    </AbsoluteFill>
  );
};
