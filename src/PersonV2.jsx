import React from 'react';
import {interpolate} from 'remotion';

// ============================================================================
// PersonV2 — DETAILED, ALIVE character rig for Beyond Unexplained (Ep5+).
// Template rig: drop into any 720x1280-stage composition exactly like the old
// Person (absolutely-positioned div, x/y = top-left of the character box).
//
// USAGE
//   <PersonV2 x={120} y={760} s={1.2} frame={frame} mode="walk"
//             jacket="#3d5a80" expr="wow" gesture="point" prop="flashlight" />
//
// PROPS (spirit-compatible with the old Person: x, y, s, frame, mode, flip,
// phase, jacket, beanie, dark, lookAt, gesture, expr, squash, carryBox):
//   x, y        top-left position on the 720x1280 stage (character box 120x248 * s)
//   s           scale (1 ≈ 120px wide, 248px tall before stage scaling)
//   frame       current frame (REQUIRED — all life is driven by it)
//   mode        'stand' | 'walk' | 'run' | 'search'   (search = flashlight scan)
//   flip        mirror horizontally
//   phase       per-character offset so crowds don't move in sync
//   jacket      jacket color            pants   trouser color
//   skin        skin tone (any hex)     dark    true = old silhouette palette
//   hair        hair color              hairStyle 'messy'|'flat'|'beanie'|'cap'|'bald'
//   beanie      beanie color (hairStyle='beanie')   cap  cap color (hairStyle='cap')
//   expr        'neutral'|'wow'|'scared'|'fearfulSad'|'confused'|'sly'|'determined'|'sad'
//               Switch it by frame ranges in the caller (see RigDemo) — brows,
//               pupils, mouth AND head tilt all change with the emotion.
//   lookX       pupil glance -1 (left) .. 1 (right); pupils also micro-saccade
//               on their own while idle, and eyelids blink every ~3.5s.
//   lookAt      head turn -1..1 (head shifts/tilts, pupils follow) — old API.
//   posture     'upright'|'slumped'|'lean'|'recoil' — torso/head attitude.
//   gesture     null|'point'|'wave'|'holdUp'|'shrug'|'shock'
//               ('shock' = hand-to-mouth). Blend changes with gestureAmt:
//               drive gestureAmt 0->1 over ~8 frames with interpolate() when
//               the gesture switches, so arms ease instead of snapping.
//   gestureAmt  0..1 amount of the current gesture (default 1)
//   prop        null|'flashlight'|'backpack'|'phone'|'box'
//               ('box' also accepts the old carryBox={true} flag)
//   squash      0..1 squash-and-stretch hit (reactions) — pulse it with a
//               spring or a sine bump in the caller.
//   prevExpr/exprT, prevPosture/postureT
//               crossfade from the previous expression/posture over a switch
//               (exprT/postureT 0->1, smoothstepped inside) — use these so
//               faces and poses FLOW instead of snapping at a cut frame.
//   moveBlend   0..1 walk-cycle amount: ramp it down over ~15 frames before
//               switching mode walk->stand (and up when starting) so legs,
//               arms, bob and lean settle instead of jumping mid-stride.
//   speak       0..1 speaking-mouth amount (face kit, Ch.2): the mouth
//               opens/closes on phrase beats; fades the expression mouth
//               out while active. Drive it from the episode's caption
//               chunks (2-shape simplification for a reacting character).
//
// LOCOMOTION (2d-animation-system Ch.3) — the walk is a τ TABLE, never one
// sine: normalized cycle time τ ∈ [0,1), cadence formula
// cycle_frames = round(120 / cadence_spm × fps) → 110 spm = 33 f/cycle
// (walk), 160 spm = 23 f/cycle (run). Knee curve is DUAL-LOBE (small
// stance-absorption dip at τ≈0.075 + big swing-flexion peak at τ≈0.73);
// pelvis bobs TWICE per cycle (lowest at double support, τ=0/0.5); elbow
// lags the shoulder by ≈0.05τ; left leg = same table at τ+0.5. Every
// joint curve is periodic in τ, so pose(0) == pose(1) exactly (loop
// closure, seam step 0). Stance fraction 0.62 by table design (gate
// 0.58–0.65). Knee ≥ 3° under load (never locks to 180°).
// NOTE (honest approximation): there is NO foot-lock IK in this rig — the
// ankle is not planted to a ground target. Foot skate is minimized by
// matching the caller's translation speed to the stride
// (2 × legLen × sin(29°) per step-pair ÷ stance frames); the brief
// ramp-up/ramp-down of moveBlend still skates slightly at the very start
// and stop of a walk. At this figure size the residual is sub-pixel to
// ~2 px and reads as a settle shuffle, not a slide.
//
// TIMED CUES: the rig is stateless — the caller owns timing. Pattern used by
// episodes: derive expr/gesture from the section-local frame, e.g.
//   const expr = f < 40 ? 'neutral' : f < 90 ? 'wow' : 'scared';
//   const squash = f > 40 && f < 58 ? Math.sin((f - 40) / 18 * Math.PI) : 0;
// ============================================================================

const clamp01 = (v) => Math.max(-1, Math.min(1, v));

// lighten (f>0) / darken (f<0) a #rrggbb color
const shade = (hex, f) => {
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  if (f >= 0) { r += (255 - r) * f; g += (255 - g) * f; b += (255 - b) * f; }
  else { r *= 1 + f; g *= 1 + f; b *= 1 + f; }
  return `rgb(${Math.round(r)},${Math.round(g)},${Math.round(b)})`;
};

// ---- expression table: brow paths (abs head coords, head center 60,45),
// eye variant, pupil lift, mouth, head tilt.
const EXPR = {
  neutral:    {browL: 'M45 35 Q51 32.5 57 35', browR: 'M63 35 Q69 32.5 75 35', eye: 'open', pupilY: 0, mouth: {d: 'M54 58 Q60 61.5 66 58'}, tilt: 0},
  wow:        {browL: 'M45 30.5 Q51 27 57 30.5', browR: 'M63 30.5 Q69 27 75 30.5', eye: 'wide', pupilY: -0.8, mouth: {o: [3.6, 4.8]}, tilt: -3},
  scared:     {browL: 'M45 36.5 L57 31', browR: 'M75 36.5 L63 31', eye: 'wide', pupilY: -1, mouth: {o: [2.6, 3.6]}, tilt: 2},
  fearfulSad: {browL: 'M45 35.5 Q51 29.5 57 32.5', browR: 'M63 32.5 Q69 29.5 75 35.5', eye: 'wide', pupilY: -0.7, mouth: {d: 'M54 61.5 Q57 58.8 60 61.5 Q63 64 66 61.5'}, tilt: 3},
  confused:   {browL: 'M45 31.5 Q51 28.5 57 31.5', browR: 'M63 34.5 H75', eye: 'squintR', pupilY: 0, mouth: {d: 'M54 60.5 L66 57.8'}, tilt: 6},
  sly:        {browL: 'M45 33.5 Q51 31.5 57 33', browR: 'M63 33 Q69 31.5 75 33.5', eye: 'half', pupilY: 0.2, mouth: {d: 'M55 58 Q63 62.5 68.5 55.5'}, tilt: -4},
  determined: {browL: 'M45 31.5 L57 36', browR: 'M75 31.5 L63 36', eye: 'open', pupilY: 0, mouth: {d: 'M55 59.5 H65'}, tilt: 0},
  sad:        {browL: 'M45 37 Q51 31 57 34', browR: 'M63 34 Q69 31 75 37', eye: 'droop', pupilY: 0.9, mouth: {d: 'M54 61.5 Q60 56.8 66 61.5'}, tilt: 3},
};

const POSTURES = {
  upright: {bodyDy: 0, headDy: 0, headDx: 0, tilt: 0, shoulderDrop: 0},
  slumped: {bodyDy: 3, headDy: 4, headDx: 0, tilt: 2, shoulderDrop: 3.5},
  lean:    {bodyDy: 0, headDy: 1, headDx: 3, tilt: 5, shoulderDrop: 0},
  recoil:  {bodyDy: -2, headDy: -1, headDx: -2.5, tilt: -6, shoulderDrop: 1},
};

// smoothstep 0..1 + lerp — used to crossfade expressions/postures and to
// soften the pupil saccades so nothing on the face ever snaps.
const smooth01 = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;

// per-variant eye geometry so two expressions can be blended numerically
const eyeParams = (variant, cx) => ({
  ry: variant === 'wide' ? 5.9 : variant === 'squintR' && cx > 60 ? 2.0 : variant === 'droop' ? 4.2 : 5.0,
  pr: variant === 'squintR' && cx > 60 ? 1.5 : 2.15,
  lid: variant === 'half' || variant === 'droop' ? 1 : 0,
});

// One eye: white + pupil (glance offset) + highlight, scaled shut by blink.
// ry/pr/lid are pre-blended numbers (see PersonV2) so expression changes flow.
const Eye = ({cx, cy, ry, pr, lid, px, py, blink, skinDark}) => {
  return (
    <g transform={`translate(${cx} ${cy}) scale(1 ${1 - blink * 0.92}) translate(${-cx} ${-cy})`}>
      <ellipse cx={cx} cy={cy} rx="4.5" ry={ry} fill="#fff" />
      <circle cx={cx + px} cy={cy + py} r={pr} fill="#20242a" />
      <circle cx={cx + px + 0.8} cy={cy + py - 0.8} r="0.75" fill="#fff" />
      {lid > 0.02 && (
        <path d={`M${cx - 4.6} ${cy - ry - 0.4} H${cx + 4.6} V${cy - ry * 0.25} H${cx - 4.6} Z`} fill={skinDark} opacity={0.55 * lid} />
      )}
    </g>
  );
};

// Mouth of an expression (open ellipse or stroke path) at a given opacity —
// two of these are layered to crossfade expressions.
const MouthShape = ({m, opacity}) => (m.o
  ? <ellipse cx="60" cy="59.5" rx={m.o[0]} ry={m.o[1]} fill="#5a3428" opacity={opacity} />
  : <path d={m.d} fill="none" stroke="#7a4632" strokeWidth="2.3" strokeLinecap="round" opacity={opacity} />);

const Hair = ({style, hair, beanie, cap, sway}) => (
  <g transform={`rotate(${sway} 60 26)`}>
    {style === 'messy' && (
      <g>
        <path d="M38 45 Q35 19 50 15 Q52 8 59 14 Q63 6 69 14 Q77 10 81 21 Q85 30 82 45 Q79 33 73 35 Q75 27 68 26 Q64 34 58 29 Q51 35 46 28 Q41 34 44 41 Q39 39 38 45 Z" fill={hair} />
        <path d="M52 16 Q56 11 60 14" fill="none" stroke={shade(hair.startsWith('#') ? hair : '#4a3220', 0.35)} strokeWidth="2.4" strokeLinecap="round" />
      </g>
    )}
    {style === 'flat' && (
      <g>
        <path d="M39 43 Q37 17 60 16 Q83 17 81 43 Q74 31 66 32.5 Q60 25.5 52 32.5 Q44 31 39 43 Z" fill={hair} />
        <path d="M46 24 Q56 18.5 68 21" fill="none" stroke={shade(hair.startsWith('#') ? hair : '#4a3220', 0.3)} strokeWidth="2.4" strokeLinecap="round" />
      </g>
    )}
    {style === 'beanie' && (
      <g>
        <path d="M38 41 Q38 15 60 14 Q82 15 82 41 L82 45 L38 45 Z" fill={beanie} />
        <rect x="35.5" y="40" width="49" height="8.5" rx="4" fill={shade(beanie.startsWith('#') ? beanie : '#37474f', -0.18)} />
        <circle cx="60" cy="12.5" r="5.5" fill={shade(beanie.startsWith('#') ? beanie : '#37474f', 0.15)} />
      </g>
    )}
    {style === 'cap' && (
      <g>
        <path d="M40 41 Q40 17 60 16 Q80 17 80 41 Q60 31.5 40 41 Z" fill={cap} />
        <polygon points="79,35 102,39.5 100.5,46 79.5,43.5" fill={shade(cap.startsWith('#') ? cap : '#b03030', -0.2)} />
        <circle cx="60" cy="16.5" r="3" fill={shade(cap.startsWith('#') ? cap : '#b03030', -0.25)} />
      </g>
    )}
    {style === 'bald' && <ellipse cx="52" cy="29" rx="7" ry="3.4" fill="#fff" opacity="0.22" transform="rotate(-18 52 29)" />}
  </g>
);

// Two-segment arm. Angles in degrees, SVG convention (positive = clockwise).
// Front arm (screen-right shoulder): negative shoulder angle raises the hand
// up/outward; back arm mirrors with positive angles (caller passes signed values).
const Arm = ({sx, sy, shoulder, elbow, sleeve, sleeveDark, skin, hold, frame}) => (
  <g transform={`rotate(${shoulder} ${sx} ${sy})`}>
    <rect x={sx - 6.5} y={sy - 2} width="13" height="32" rx="6.5" fill={sleeve} />
    <rect x={sx - 6.5} y={sy - 2} width="5.5" height="32" rx="2.7" fill={sleeveDark} opacity="0.55" />
    <g transform={`rotate(${elbow} ${sx} ${sy + 30})`}>
      <rect x={sx - 5.5} y={sy + 28} width="11" height="29" rx="5.5" fill={sleeve} />
      {/* hand: mitten + finger lines */}
      <circle cx={sx} cy={sy + 60} r="6.4" fill={skin} />
      <path d={`M${sx - 3.4} ${sy + 61} V${sy + 65.5} M${sx} ${sy + 61.8} V${sy + 66.5} M${sx + 3.4} ${sy + 61} V${sy + 65.5}`} stroke="rgba(0,0,0,0.22)" strokeWidth="1.1" strokeLinecap="round" />
      {hold === 'flashlight' && (
        <g>
          <rect x={sx - 3} y={sy + 52} width="6.5" height="13" rx="2.4" fill="#26313b" transform={`rotate(90 ${sx} ${sy + 58})`} />
          <circle cx={sx + 7.5} cy={sy + 58} r="3.4" fill="#ffe98a" />
          <polygon points={`${sx + 9},${sy + 50} ${sx + 9},${sy + 66} ${sx + 52},${sy + 92} ${sx + 52},${sy + 24}`} fill="#ffe98a" opacity={0.13 + 0.04 * Math.sin(frame * 1.7)} />
        </g>
      )}
      {hold === 'phone' && (
        <g transform={`rotate(-14 ${sx} ${sy + 56})`}>
          <rect x={sx - 5} y={sy + 44} width="11" height="19" rx="2.4" fill="#14181d" />
          <rect x={sx - 3.6} y={sy + 46.4} width="8.2" height="13.5" rx="1.2" fill="#9fd8ff" opacity="0.9" />
        </g>
      )}
    </g>
  </g>
);

// Two-segment leg: thigh rotates at the hip, shin bends at the knee
// (bend peaks while the leg swings through, via cos(phase)).
const Leg = ({hx, thigh, knee, pants, pantsDark, shoe}) => (
  <g transform={`rotate(${thigh} ${hx} 136)`}>
    <rect x={hx - 7} y="134" width="14" height="42" rx="6.5" fill={pants} />
    <rect x={hx - 7} y="134" width="5.5" height="42" rx="2.7" fill={pantsDark} opacity="0.5" />
    <g transform={`rotate(${knee} ${hx} 174)`}>
      <rect x={hx - 6} y="172" width="12.5" height="40" rx="6" fill={pants} />
      <rect x={hx - 6.5} y="204" width="13.5" height="5" rx="2.4" fill={pantsDark} opacity="0.65" />
      {/* shoe with sole + highlight */}
      <path d={`M${hx - 7} 208 H${hx + 8} Q${hx + 15} 208 ${hx + 15} 214 Q${hx + 15} 219 ${hx + 9} 219 H${hx - 7} Z`} fill={shoe} />
      <rect x={hx - 7} y="216.5" width="22" height="3.6" rx="1.8" fill="#0d1117" />
      <rect x={hx + 8.5} y="209.5" width="5" height="2.6" rx="1.3" fill="#fff" opacity="0.35" />
    </g>
  </g>
);

export const PersonV2 = ({
  x, y, s = 1, frame, mode = 'stand', flip = false, phase = 0,
  jacket = '#d94f30', pants = '#2b3a4a', skin = '#f2c49b', hair = '#4a3220',
  hairStyle = 'messy', beanie = '#37474f', cap = '#b03030', dark = false,
  expr = 'neutral', lookX = 0, lookAt = 0, posture = 'upright',
  gesture = null, gestureAmt = 1, prop = null, carryBox = false, squash = 0,
  // SMOOTHING (v2 revision): crossfade from a previous expression/posture
  // instead of snapping — pass prevExpr + exprT (0..1) and/or prevPosture +
  // postureT around a switch; moveBlend (0..1) eases the walk cycle in/out
  // so legs/arms/lean never jump when the character starts or stops.
  prevExpr = null, exprT = 1, prevPosture = null, postureT = 1, moveBlend = 1,
  // face-kit speaking mouth (Ch.2): 0 = expression mouth, 1 = fully open.
  speak = 0,
}) => {
  const uid = React.useId().replace(/[:]/g, '');
  const moving = mode === 'walk' || mode === 'run';
  // τ-table cadence (Ch.3): 110 spm walk = 33 f/cycle, 160 spm run = 23 f.
  const CYCLE = mode === 'run' ? 23 : 33;
  const speed = (2 * Math.PI) / CYCLE;
  const ph = frame * speed + phase; // ph = 2π·τ (+ phase offset, radians)
  const TAU = (((ph / (2 * Math.PI)) % 1) + 1) % 1;
  const idleAmt = moving ? 0 : 1;

  // palette (dark = old silhouette look)
  const skinC = dark ? '#8a6a52' : skin;
  const jacketC = dark ? '#131c28' : jacket;
  const pantsC = dark ? '#10161f' : pants;
  const hairC = dark ? '#0a0f16' : hair;
  const jacketL = shade(jacketC.startsWith('#') ? jacketC : '#888888', 0.22);
  const jacketD = shade(jacketC.startsWith('#') ? jacketC : '#888888', -0.28);
  const pantsD = shade(pantsC.startsWith('#') ? pantsC : '#555555', -0.3);
  const skinD = shade(skinC.startsWith('#') ? skinC : '#cccccc', -0.16);

  // ---- life: breathing, blink, saccades, sway
  const breath = Math.sin((frame + phase * 13) / 16.5);
  const blinkCycle = (frame + Math.round(phase * 37)) % 110;
  const wideEyed = expr === 'wow' || expr === 'scared' || expr === 'fearfulSad';
  const blink = (blinkCycle < 8 ? Math.sin((blinkCycle / 8) * Math.PI) : 0) * (wideEyed ? 0.35 : 1);
  // saccades used to teleport every 45 frames; now the glance glides between
  // fixations over the last few frames of each cycle
  const sacVal = (step) => (((step * 2654435761) % 100) / 100 - 0.5) * 0.85;
  const sacPos = (frame + phase * 20) / 45;
  const sacStep = Math.floor(sacPos);
  const sacFrac = sacPos - sacStep;
  const sacGlide = sacFrac > 0.86 ? smooth01((sacFrac - 0.86) / 0.14) : 0;
  const saccade = lerp(sacVal(sacStep), sacVal(sacStep + 1), sacGlide) * idleAmt;
  const pupilX = clamp01(lookX + lookAt * 0.65 + saccade) * 2.4;
  const sway = Math.sin(frame / 13 + phase) * 1.3 + (moving ? Math.sin(TAU * 2 * Math.PI - 0.8) * 2.1 : 0);

  // ---- body motion (τ-table walk, Ch.3 — see header). moveBlend eases the
  // cycle in/out so starts/stops flow instead of jumping mid-stride.
  const mv = Math.max(0, Math.min(1, moveBlend));
  const mvF = moving || mode === 'search' ? mv : 0;
  // wrapped gaussian (periodic on the τ circle — loop closure is exact).
  const wrapGauss = (t, c, w) => { const d = Math.min(Math.abs(t - c), 1 - Math.abs(t - c)); return Math.exp(-(d * d) / (2 * w * w)); };
  // dual-lobe knee: stance-absorption dip τ≈0.075 (8°) + swing-flexion
  // peak τ≈0.73 (36° walk / 52° run). Base 3° = knee never locks under load.
  const kneeAt = (t) => 3 + 8 * wrapGauss(t, 0.075, 0.035) + (mode === 'run' ? 52 : 36) * wrapGauss(t, 0.73, 0.09);
  const kneeL = (moving || mode === 'search' ? kneeAt(TAU) : 0) * mvF;
  const kneeR = (moving || mode === 'search' ? kneeAt((TAU + 0.5) % 1) : 0) * mvF;
  // thigh swing: near-sinusoid + 4th harmonic (never one pure cosine).
  const legAmp = (mode === 'run' ? 42 : moving || mode === 'search' ? 29 : 0) * (moving || mode === 'search' ? mv : 1);
  const swing = Math.sin(TAU * 2 * Math.PI) * legAmp + Math.sin(TAU * 4 * Math.PI) * legAmp * 0.14;
  // pelvis bobs TWICE per cycle; lowest at double support (τ=0, 0.5).
  const walkBob = -Math.abs(Math.sin(TAU * 2 * Math.PI)) * (mode === 'run' ? 6 : 4.2);
  const bob = moving || mode === 'search' ? walkBob * mv + breath * 0.7 * (1 - mv) : breath * 0.7;
  const lean = (mode === 'run' ? 7 : moving ? 3.5 : 0) * (moving ? mv : 1);
  // posture crossfade: every field is numeric, so blend them all
  const postB = POSTURES[posture] || POSTURES.upright;
  const postA = POSTURES[prevPosture || posture] || postB;
  const pt = smooth01(postureT);
  const post = {
    bodyDy: lerp(postA.bodyDy, postB.bodyDy, pt),
    headDy: lerp(postA.headDy, postB.headDy, pt),
    headDx: lerp(postA.headDx, postB.headDx, pt),
    tilt: lerp(postA.tilt, postB.tilt, pt),
    shoulderDrop: lerp(postA.shoulderDrop, postB.shoulderDrop, pt),
  };
  // expression crossfade: tilt/pupil/eye-geometry blend numerically, the
  // brow + mouth drawings crossfade by opacity (see head render below)
  const exB = EXPR[expr] || EXPR.neutral;
  const exA = EXPR[prevExpr || expr] || exB;
  const et = smooth01(exprT);
  const ex = {
    tilt: lerp(exA.tilt, exB.tilt, et),
    pupilY: lerp(exA.pupilY, exB.pupilY, et),
  };
  const eyeFor = (cx) => {
    const pa = eyeParams(exA.eye, cx);
    const pb = eyeParams(exB.eye, cx);
    return {ry: lerp(pa.ry, pb.ry, et), pr: lerp(pa.pr, pb.pr, et), lid: lerp(pa.lid, pb.lid, et)};
  };
  const eyeL = eyeFor(51);
  const eyeR = eyeFor(69);

  // ---- arms: base swing/hang, overridden (blended by gestureAmt) by gestures
  // elbow lags the shoulder by ≈0.05τ (Ch.3) — arms use the lagged phase.
  const armTau = (((TAU - 0.05) % 1) + 1) % 1;
  const swingArm = Math.sin(armTau * 2 * Math.PI) * legAmp + Math.sin(armTau * 4 * Math.PI) * legAmp * 0.14;
  const g = gestureAmt;
  const armSwingF = moving || mode === 'search' ? -swingArm * 0.8 : 2.5 + breath * 1.2;
  const armSwingB = moving || mode === 'search' ? swingArm * 0.8 : -2.5 - breath * 1.2;
  let fS = armSwingF, fE = -7 - Math.max(0, -Math.sin(armTau * 2 * Math.PI)) * 9 * (moving ? mv : 0);
  let bS = armSwingB, bE = 7 + Math.max(0, Math.sin(armTau * 2 * Math.PI)) * 9 * (moving ? mv : 0);
  if (mode === 'run') { fE = -30; bE = 30; }
  const blend = (cur, target, amt) => cur + (target - cur) * amt;
  const holdBox = prop === 'box' || carryBox;
  if (holdBox) { fS = blend(fS, -36, g); fE = blend(fE, -56, g); bS = blend(bS, 36, g); bE = blend(bE, 56, g); }
  if (mode === 'search' || prop === 'flashlight') {
    const scan = Math.sin(frame / 21 + phase) * 7;
    fS = blend(fS, -76 + scan, Math.max(g, 0.85)); fE = blend(fE, -14, Math.max(g, 0.85));
  }
  if (gesture === 'point') { fS = blend(fS, -116, g); fE = blend(fE, -7, g); }
  if (gesture === 'wave') { fS = blend(fS, -156, g); fE = blend(fE, -16 + Math.sin(frame / 4.2) * 17 * g, g); }
  if (gesture === 'holdUp') { fS = blend(fS, -64, g); fE = blend(fE, -56, g); }
  if (gesture === 'shrug') {
    fS = blend(fS, -34, g); fE = blend(fE, -40, g);
    bS = blend(bS, 34, g); bE = blend(bE, 40, g);
  }
  if (gesture === 'shock') { fS = blend(fS, 52, g); fE = blend(fE, 122, g); bS = blend(bS, 16, g); bE = blend(bE, 20, g); }

  const headTilt = ex.tilt + post.tilt + lookAt * 4;
  const headDx = lookAt * 3.2 + post.headDx;
  const sqX = 1 + 0.055 * squash;
  const sqY = 1 - 0.075 * squash;
  const shadowRx = 38 - Math.abs(Math.sin(TAU * 2 * Math.PI)) * (moving ? 3.5 : 0) - squash * 2;
  const frontHold = prop === 'flashlight' || mode === 'search' ? 'flashlight' : prop === 'phone' ? 'phone' : null;

  return (
    <div style={{position: 'absolute', left: x, top: y + (bob + post.bodyDy) * s, width: 120 * s, height: 248 * s, transform: `scaleX(${flip ? -1 : 1}) rotate(${lean}deg)`, transformOrigin: '50% 88%', zIndex: 3}}>
      <div style={{transform: `scale(${sqX}, ${sqY})`, transformOrigin: '50% 100%', width: '100%', height: '100%'}}>
        <svg width={120 * s} height={248 * s} viewBox="0 0 120 248" style={{overflow: 'visible'}}>
          <defs>
            <linearGradient id={`j${uid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={jacketL} /><stop offset="45%" stopColor={jacketC} /><stop offset="100%" stopColor={jacketD} />
            </linearGradient>
            <radialGradient id={`s${uid}`} cx="0.42" cy="0.34" r="0.85">
              <stop offset="0%" stopColor={shade(skinC.startsWith('#') ? skinC : '#cccccc', 0.13)} /><stop offset="100%" stopColor={skinD} />
            </radialGradient>
            <linearGradient id={`p${uid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={shade(pantsC.startsWith('#') ? pantsC : '#555555', 0.1)} /><stop offset="100%" stopColor={pantsD} />
            </linearGradient>
          </defs>

          {/* soft shadow that follows the body */}
          <ellipse cx="60" cy="240" rx={shadowRx + 9} ry="8" fill="rgba(0,0,0,0.16)" />
          <ellipse cx="60" cy="240" rx={shadowRx} ry="6" fill="rgba(0,0,0,0.3)" />

          {/* backpack (behind everything) */}
          {prop === 'backpack' && (
            <g>
              <rect x="14" y="88" width="24" height="46" rx="9" fill={jacketD} />
              <rect x="18" y="98" width="16" height="14" rx="4" fill="rgba(255,255,255,0.13)" />
            </g>
          )}

          {/* legs */}
          <Leg hx={51} thigh={swing} knee={kneeL} pants={`url(#p${uid})`} pantsDark={pantsD} shoe="#232a33" />
          <Leg hx={69} thigh={-swing} knee={kneeR} pants={`url(#p${uid})`} pantsDark={pantsD} shoe="#1b2129" />

          {/* back arm */}
          <Arm sx={40} sy={88 + post.shoulderDrop} shoulder={bS} elbow={bE} sleeve={jacketD} sleeveDark={jacketD} skin={skinD} hold={null} frame={frame} />

          {/* torso (breathing scale around the hips) */}
          <g transform={`translate(60 138) scale(1 ${1 + breath * 0.009 * (moving ? 0.4 : 1)}) translate(-60 -138)`}>
            {/* jacket tail flap, lagged sway */}
            <g transform={`rotate(${sway * 1.5} 60 132)`}>
              <path d="M45 130 L75 130 L73 147 Q60 152 47 147 Z" fill={jacketD} />
            </g>
            <path d="M40 86 Q60 79 80 86 L77 136 Q60 142.5 43 136 Z" fill={`url(#j${uid})`} />
            <path d="M66 84 Q76 86 77 100 L76.5 134 Q70 136 67 135 Q69 108 66 84 Z" fill="rgba(0,0,0,0.16)" />
            <path d="M43 92 Q41 112 43.5 132 Q46.5 133 48.5 132.5 Q45.5 110 46.5 93 Z" fill="rgba(255,255,255,0.10)" />
            {/* folds */}
            <path d="M48 112 Q58 116 68 112.5" fill="none" stroke="rgba(0,0,0,0.15)" strokeWidth="2" strokeLinecap="round" />
            <path d="M50 122 Q59 125.5 67 122.5" fill="none" stroke="rgba(0,0,0,0.12)" strokeWidth="1.8" strokeLinecap="round" />
            {/* collar + zipper */}
            <polygon points="49,83 60,93 54,96 46,86" fill={jacketD} />
            <polygon points="71,83 60,93 66,96 74,86" fill={jacketD} />
            <line x1="60" y1="93" x2="60" y2="128" stroke="rgba(0,0,0,0.28)" strokeWidth="2" />
            {/* belt / hem */}
            <path d="M43.5 128.5 Q60 134 76.5 128.5 L77 136 Q60 142.5 43 136 Z" fill={jacketD} opacity="0.85" />
            <rect x="56" y="129.5" width="8" height="6" rx="1.6" fill="rgba(255,255,255,0.35)" />
            {/* backpack straps */}
            {prop === 'backpack' && (
              <g stroke={jacketD} strokeWidth="4.5" fill="none" opacity="0.9">
                <path d="M47 85 Q44 106 47 130" /><path d="M73 85 Q76 106 73 130" />
              </g>
            )}
          </g>

          {/* carried box (in front of torso, between the bent arms) */}
          {holdBox && (
            <g opacity={g}>
              <rect x="42" y="106" width="37" height="29" rx="3" fill="#8a6a42" stroke="#5d4526" strokeWidth="2.4" />
              <line x1="42" y1="116" x2="79" y2="116" stroke="#5d4526" strokeWidth="2" />
              <line x1="60.5" y1="106" x2="60.5" y2="135" stroke="#5d4526" strokeWidth="1.6" opacity="0.7" />
            </g>
          )}

          {/* front arm */}
          <Arm sx={80} sy={88 + post.shoulderDrop} shoulder={fS} elbow={fE} sleeve={jacketC} sleeveDark={jacketD} skin={skinC} hold={frontHold} frame={frame} />

          {/* neck + head */}
          <rect x="52" y="58" width="16" height="28" rx="6" fill={skinD} />
          <ellipse cx="60" cy="71" rx="10.5" ry="3.2" fill="rgba(0,0,0,0.13)" />
          <g transform={`translate(${headDx} ${post.headDy + breath * 0.5 + 2.5}) rotate(${headTilt} 60 70)`}>
            <circle cx="39" cy="47" r="4.2" fill={skinD} />
            <circle cx="81" cy="47" r="4.2" fill={skinD} />
            <ellipse cx="60" cy="45" rx="20.5" ry="22.5" fill={`url(#s${uid})`} />
            {/* nose hint */}
            <path d="M60.5 47 L62.2 53 Q60.3 55 58.4 53.4" fill="none" stroke="rgba(0,0,0,0.20)" strokeWidth="1.6" strokeLinecap="round" />
            {/* brows — crossfaded between the previous and current expression */}
            {et < 1 && (
              <g opacity={1 - et}>
                <path d={exA.browL} fill="none" stroke={dark ? '#05080c' : '#3a2a1c'} strokeWidth="2.5" strokeLinecap="round" />
                <path d={exA.browR} fill="none" stroke={dark ? '#05080c' : '#3a2a1c'} strokeWidth="2.5" strokeLinecap="round" />
              </g>
            )}
            <g opacity={et}>
              <path d={exB.browL} fill="none" stroke={dark ? '#05080c' : '#3a2a1c'} strokeWidth="2.5" strokeLinecap="round" />
              <path d={exB.browR} fill="none" stroke={dark ? '#05080c' : '#3a2a1c'} strokeWidth="2.5" strokeLinecap="round" />
            </g>
            {/* eyes — geometry (ry/pr/lid) pre-blended per eye */}
            <Eye cx={51} cy={44} ry={eyeL.ry} pr={eyeL.pr} lid={eyeL.lid} px={pupilX} py={ex.pupilY} blink={blink} skinDark={skinC} />
            <Eye cx={69} cy={44} ry={eyeR.ry} pr={eyeR.pr} lid={eyeR.lid} px={pupilX} py={ex.pupilY} blink={blink} skinDark={skinC} />
            {/* mouth — crossfaded between expressions; when `speak` > 0 the
                face-kit speaking mouth (open/closed on phrase beats, Ch.2)
                takes over, fading the expression mouth out. */}
            {et < 1 && <MouthShape m={exA.mouth} opacity={(1 - et) * (1 - speak)} />}
            <MouthShape m={exB.mouth} opacity={et * (1 - speak)} />
            {speak > 0.02 && (
              <ellipse cx="60" cy="59.5" rx={3.2 + speak} ry={1 + speak * 3.8} fill="#5a3428" opacity={Math.min(1, speak)} />
            )}
            <Hair style={hairStyle} hair={hairC} beanie={beanie} cap={cap} sway={sway} />
          </g>
        </svg>
      </div>
    </div>
  );
};

export default PersonV2;
