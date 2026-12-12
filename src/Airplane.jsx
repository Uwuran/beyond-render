import React from 'react';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame, interpolate, spring} from 'remotion';
import TOKENS from './tokens-airplane.json';

// AIRPLANE REBUILD — "How an Airplane Flies" (737-800), 7 scenes, one
// per verified step. Rebuild of the Visualize walkthrough (Ricky's
// verdict 2026-12-12: one floating wing for all 7 steps, pale arrows,
// no emotion, no scenes). Grammar: gaya-3D (teal-navy + amber).
// VO: reused Kokoro am_adam clips (voice.json), silence-trimmed,
// final UI sentence ("Open Tune below and fly it yourself.") cut at a
// clean sentence boundary (whisper: "weight." ends 102.86s, "Open"
// starts 103.14s; cut at 103.00s). No new VO.
// MUSIC: "Anabasis I" by Scott Buckley (CC-BY 4.0), unused by Ep24-30.
// PLATES: 7 painted portrait backgrounds (bgimg-airplane/) + the 4
// verified Visualize QA shots as insets (step0-light, mid-focus,
// final-step, step0-dark) — proof of the mechanism, never the whole
// scene. On-screen text English only.
// BEATS (clip bounds, J-CUT +15f like Ep30): B1 Overview, B2 Airfoil,
// B3 Lift equation, B4 Angle of attack, B5 Stall (freeze), B6 Flaps,
// B7 Takeoff & cruise (loop-back to B1 frame-0 framing).
// CAMERA (Ricky 2026-12-12: "berjalan seperti film"): one planned
// move per scene, never static; a punch on each scene's hero word;
// B5 FREEZE + slow re-scan at the breaking second (TEMUKAN DETIK
// RUSAKNYA); B7 loop-back snap to the opening shot.
// CAPTIONS (kinetic, not static): every word pops/springs in on its
// whisper timestamp; hero words (numbers, forces, "stall", "79
// tonnes") grow amber and lift; caption zone follows the action
// (B5 rides higher, away from the approaching ground); phrase exits
// slide/pop, never a hard cut or crossfade.
const SB = TOKENS.sentenceBounds; // [[start,end] x7] seconds (clip bounds)
const F = (sec) => Math.round(sec * 30);
export const AIRPLANE_FRAMES = 3131; // round((102.86 + 1.5) * 30)
const TOTAL = AIRPLANE_FRAMES;
const FONT = "'Montserrat', Arial, Helvetica, sans-serif";
const FONT_URL = staticFile('fonts/Montserrat-ExtraBold.ttf');
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'};
const ramp = (frame, at, len = 12) => {
  const t = Math.min(1, Math.max(0, (frame - at) / len));
  return t * t * (3 - 2 * t);
};
const mapRange = (frame, a, b, x, y) => interpolate(frame, [a, b], [x, y], clamp);
const normW = (s) => s.toLowerCase().replace(/[^a-z0-9'-]/g, '');
const WORDS = TOKENS.alignedWords || TOKENS.words;
const wordAtS = (clip, w) => {
  const [s0, s1] = SB[clip - 1];
  const hit = WORDS.find((x) => normW(x.word) === normW(w) && x.start >= s0 - 0.05 && x.start <= s1 + 0.05);
  return hit ? hit.start : null;
};
const punch = (frame, at, len = 8, amp = 0.12) => 1 + amp * ramp(frame, at, len);
const fOf = (w, fb) => (w != null ? F(w) : fb);
const lf = (w, fb, start) => Math.max(0, fOf(w, fb) - start);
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
// Airflow ribbons over the wing (B2): curved amber/teal streams that
// bend down behind the trailing edge (downwash), transform-only.
const FlowRibbons = ({frame, frozenFrame = null}) => {
  const fr = frozenFrame !== null ? frozenFrame : frame;
  return (
    <div style={{position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', zIndex: 3}}>
      {[0, 1, 2, 3].map((i) => {
        const y0 = 480 + i * 46;
        const x = ((fr * (7 + i) + i * 260) % 900) - 90;
        const bend = i < 2 ? 26 : 8; // upper streamlines bend down (downwash)
        return (
          <div key={i} style={{position: 'absolute', left: 0, top: 0, width: 150, height: 3,
            background: i < 2 ? 'rgba(245,198,107,0.75)' : 'rgba(143,216,201,0.75)',
            borderRadius: 2, opacity: 0.7,
            transform: `translate(${x}px, ${y0 + Math.sin(fr / 18 + i) * 6 + (x > 380 ? bend : 0)}px) rotate(${i < 2 ? -8 : -2}deg)`,
            boxShadow: '0 0 8px rgba(245,198,107,0.4)'}} />
        );
      })}
    </div>
  );
};
const Marker = ({frame, atF, left = 360, top = 620}) => {
  if (frame < atF) return null;
  const pulse = 0.6 + 0.4 * Math.sin(frame / 6);
  const r = 26 + 6 * Math.sin(frame / 6);
  return (
    <div style={{position: 'absolute', left: left - r, top: top - r, width: r * 2, height: r * 2, zIndex: 5, pointerEvents: 'none'}}>
      <div style={{width: '100%', height: '100%', borderRadius: '50%', border: `3px solid rgba(255,107,94,${0.75 * pulse})`, boxShadow: '0 0 14px rgba(255,107,94,0.6)'}} />
      <div style={{position: 'absolute', left: '50%', top: '50%', width: 10, height: 10, borderRadius: '50%', background: '#FF6B5E', transform: 'translate(-50%,-50%)'}} />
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
// Step title card: banner across the top for the first 2 s of the
// scene (60f), slides down in, fades out. Narration runs underneath.
const StepCard = ({frame, step, title}) => {
  const enter = ramp(frame, -6, 10);
  const exit = 1 - ramp(frame, 48, 12);
  const op = enter * exit;
  if (op <= 0) return null;
  const y = -8 + 8 * enter;
  return (
    <div style={{position: 'absolute', left: 36, right: 36, top: 36 + y, zIndex: 7, opacity: op,
      background: 'rgba(6,18,31,0.94)', border: '2px solid rgba(245,198,107,0.9)', borderRadius: 12,
      padding: '12px 18px', fontFamily: FONT, fontWeight: 800, fontSize: 27, color: '#F5C66B',
      textAlign: 'center', letterSpacing: 1, boxShadow: '0 4px 18px rgba(0,0,0,0.5)'}}>
      STEP {step} — {title}
    </div>
  );
};
// Verified-model inset: a framed QA plate + label. Proof, not the scene.
const Inset = ({frame, f, src, label, top = 330}) => {
  const op = ramp(frame, f, 10);
  if (op <= 0) return null;
  return (
    <div style={{position: 'absolute', left: 60, top, width: 600, zIndex: 4, opacity: op}}>
      <img src={staticFile(src)} alt="" style={{width: 600, height: 375, objectFit: 'cover', borderRadius: 12, border: '3px solid rgba(245,198,107,0.85)', boxShadow: '0 6px 24px rgba(0,0,0,0.55)', display: 'block'}} />
      <div style={{marginTop: 8, textAlign: 'center', fontFamily: FONT, fontWeight: 800, fontSize: 20, color: '#8FD8C9', background: 'rgba(6,18,31,0.9)', borderRadius: 8, padding: '6px 10px', border: '1px solid rgba(143,216,201,0.5)'}}>{label}</div>
    </div>
  );
};

// ---------- beat boundaries from clip starts + J-CUT (+15f) ----------
const BS = SB.map((s) => F(s[0]));
const C2 = BS[1] + 15, C3 = BS[2] + 15, C4 = BS[3] + 15, C5 = BS[4] + 15, C6 = BS[5] + 15, C7 = BS[6] + 15;
const W79 = wordAtS(1, '79-tonne');
const WLIFT = wordAtS(1, 'lift');
const WTHRUST = wordAtS(1, 'thrust');
const WAIRFOIL = wordAtS(2, 'airfoil');
const WDOWN = wordAtS(2, 'downward');
const WEQ = wordAtS(3, 'equation');
const WQUAD = wordAtS(3, 'quadruples');
const W14 = wordAtS(4, 'fourteen');
const WTENTH = wordAtS(4, 'tenth');
const W16 = wordAtS(5, 'sixteen');
const WBREAKS = wordAtS(5, 'breaks');
const WCOLLAPSE = wordAtS(5, 'collapses');
const WSURGES = wordAtS(5, 'surges');
const WFLAPS = wordAtS(6, 'flaps');
const W18 = wordAtS(6, '1.8');
const W135 = wordAtS(6, '135');
const W145 = wordAtS(7, '145');
const WROT = wordAtS(7, 'rotates');
const WMACH = wordAtS(7, 'Mach');
const W35K = wordAtS(7, '35,000');

// ---------- B1 OVERVIEW (clip 1): plate-overview. Camera: ARC/ORBIT
// (pan -30 -> 30) + DOLLY-IN 1.30 -> 1.55. Punch on "79-tonne".
const BeatB1 = ({frame}) => {
  const dur = C2;
  const arc = mapRange(frame, 0, dur, -30, 30);
  return (
    <Stage frame={frame} dur={dur} from={1.30} to={1.55} origin="50% 45%" panFn={() => arc}
      scaleFn={(fr) => punch(fr, fOf(W79, 7), 8)}
      scene={<Bg src="bgimg-airplane/plate-overview.jpg" />}>
      <WindStreaks frame={frame} count={14} speed={1.0} />
      <Dust frame={frame} count={20} speed={0.5} />
      <StepCard frame={frame} step={1} title="OVERVIEW" />
      <Chip frame={frame} f={-6} left={36} top={140}>79 TONNES IN THIN AIR</Chip>
      <Chip frame={frame} f={fOf(WLIFT, 259)} left={36} top={200} color="#8FD8C9">LIFT = WEIGHT</Chip>
      <Chip frame={frame} f={fOf(WTHRUST, 297)} left={36} top={260} color="#8FD8C9">THRUST = DRAG</Chip>
      <Grade color="rgba(245,166,35,0.08)" opacity={1} />
    </Stage>
  );
};
// ---------- B2 AIRFOIL (clip 2): plate-windtunnel + mid-focus inset.
// Camera: TRACKING following the airflow (pan 30 -> -30) + slow push.
// Punch on "airfoil".
const BeatB2 = ({frame}) => {
  const start = C2; const f = frame - start; const dur = C3 - start;
  return (
    <Stage frame={f} dur={dur} from={1.25} to={1.45} origin="50% 50%" panX={0}
      panFn={() => mapRange(f, 0, dur, 30, -30)}
      scaleFn={(fr) => punch(fr, lf(WAIRFOIL, 20, start), 8)}
      scene={<Bg src="bgimg-airplane/plate-windtunnel.jpg" />}>
      <FlowRibbons frame={f} />
      <Dust frame={f} count={18} speed={0.5} />
      <StepCard frame={f} step={2} title="AIRFOIL" />
      <Inset frame={f} f={30} src="shots/mid-focus.png" label="VERIFIED MODEL — NACA 2412 AIRFOIL" top={330} />
      <Chip frame={f} f={lf(WAIRFOIL, 20, start)} left={36} top={140}>AIRFOIL — NACA 2412</Chip>
      <Chip frame={f} f={lf(WDOWN, 300, start)} left={36} top={200} color="#8FD8C9">THE WING BENDS AIR DOWN</Chip>
      <Grade color="rgba(245,166,35,0.06)" opacity={1} />
    </Stage>
  );
};
// ---------- B3 LIFT EQUATION (clip 3): plate-equation + step0-light
// inset (cruise telemetry). Camera: DOLLY-IN to the open sky 1.15 ->
// 1.50. Punch on "equation".
const BeatB3 = ({frame}) => {
  const start = C3; const f = frame - start; const dur = C4 - start;
  return (
    <Stage frame={f} dur={dur} from={1.15} to={1.50} origin="50% 40%"
      scaleFn={(fr) => punch(fr, lf(WEQ, 10, start), 8)}
      scene={<Bg src="bgimg-airplane/plate-equation.jpg" />}>
      <WindStreaks frame={f} count={10} speed={0.7} opacity={0.2} />
      <Dust frame={f} count={18} speed={0.45} />
      <StepCard frame={f} step={3} title="LIFT EQUATION" />
      <Inset frame={f} f={30} src="shots/step0-light.png" label="VERIFIED MODEL — CRUISE: LIFT 760.4 kN" top={330} />
      <Chip frame={f} f={lf(WEQ, 10, start)} left={36} top={140}>LIFT = ½ρv² · S · CL</Chip>
      <Chip frame={f} f={lf(WQUAD, 280, start)} left={36} top={200} color="#8FD8C9">DOUBLE SPEED → 4× LIFT</Chip>
      <Grade color="rgba(245,200,120,0.06)" opacity={1} />
    </Stage>
  );
};
// ---------- B4 ANGLE OF ATTACK (clip 4): plate-aoa. Camera: CRANE /
// TILT following the wing rising (panY 30 -> -30) + push 1.20 -> 1.45.
// Punch on "fourteen".
const BeatB4 = ({frame}) => {
  const start = C4; const f = frame - start; const dur = C5 - start;
  return (
    <Stage frame={f} dur={dur} from={1.20} to={1.45} origin="50% 55%" panYFrom={30} panY={-30}
      scaleFn={(fr) => punch(fr, lf(W14, 60, start), 8)}
      scene={<Bg src="bgimg-airplane/plate-aoa.jpg" />}>
      <WindStreaks frame={f} count={12} speed={1.0} />
      <Dust frame={f} count={18} speed={0.5} />
      <StepCard frame={f} step={4} title="ANGLE OF ATTACK" />
      <Inset frame={f} f={30} src="shots/mid-focus.png" label="VERIFIED MODEL — 14°: CL 1.6, L/W 2.61" top={330} />
      <Chip frame={f} f={lf(WTENTH, 40, start)} left={36} top={140}>CL +0.1 PER DEGREE</Chip>
      <Chip frame={f} f={lf(W14, 60, start)} left={36} top={200} color="#8FD8C9">AT 14° — TWICE THE LIFT</Chip>
      <Grade color="rgba(245,166,35,0.08)" opacity={1} />
    </Stage>
  );
};
// ---------- B5 STALL (clip 5): plate-stall. NO inset here: no stall plate exists;
// TEMUKAN DETIK RUSAKNYA: at "breaks" the picture FREEZES 30f —
// camera holds, streaks/dust pin, the red marker pulses on the wing
// and "THE BREAKING SECOND" lands — then a slow push-in re-scan.
// Camera: PUSH-IN FAST + FREEZE + slow replay.
const BeatB5 = ({frame}) => {
  const start = C5; const f = frame - start; const dur = C6 - start;
  const breaksF = lf(WBREAKS, 130, start);
  const freezeEnd = breaksF + 30;
  const frozen = f >= breaksF;
  const scaleAt = (fr) => {
    if (fr < breaksF) return 1.15 + 0.20 * ramp(fr, 0, breaksF);
    if (fr < freezeEnd) return 1.35;
    return 1.35 + 0.10 * ramp(fr, freezeEnd, dur - freezeEnd);
  };
  return (
    <Stage frame={f} dur={dur} from={1.0} to={1.0} origin="50% 45%"
      scaleFn={scaleAt}
      scene={<Bg src="bgimg-airplane/plate-stall.jpg" />}>
      <WindStreaks frame={f} count={16} speed={1.4} frozenFrame={frozen ? breaksF : null} />
      <Dust frame={f} count={16} speed={0.4} frozenFrame={frozen ? breaksF : null} tint="pale" />
      <Marker frame={f} atF={breaksF} left={360} top={600} />
      <StepCard frame={f} step={5} title="STALL" />

      <Chip frame={f} f={lf(W16, 20, start)} left={36} top={140} color="#FF6B5E">16° — CRITICAL ANGLE</Chip>
      <Chip frame={f} f={breaksF} left={36} top={200} color="#FF6B5E">THE BREAKING SECOND</Chip>
      <Chip frame={f} f={lf(WCOLLAPSE, 200, start)} left={36} top={260} color="#FF6B5E">LIFT −36% · DRAG +75%</Chip>
      <Grade color="rgba(180,30,20,0.14)" opacity={1} />
    </Stage>
  );
};
// ---------- B6 FLAPS (clip 6): plate-runway + step0-dark inset.
// Camera: CRANE-DOWN / TRACKING the approaching runway, then PULL-OUT
// (1.45 -> 1.15) the moment the flaps drop. Punch on "flaps".
// The VO says "Switch to Landing below" — a lesson-UI artefact:
// the visual reinterprets it as a LANDING chip + the flap folding
// down (no UI is shown, no words are cut).
const BeatB6 = ({frame}) => {
  const start = C6; const f = frame - start; const dur = C7 - start;
  const flapsF = lf(WFLAPS, 200, start);
  const scaleAt = (fr) => {
    if (fr < flapsF) return 1.30 + 0.15 * ramp(fr, 0, flapsF);
    return 1.45 - 0.30 * ramp(fr, flapsF, dur - flapsF);
  };
  return (
    <Stage frame={f} dur={dur} from={1.0} to={1.0} origin="50% 60%"
      scaleFn={(fr) => scaleAt(fr) * punch(fr, flapsF, 8, 0.06)}
      scene={<Bg src="bgimg-airplane/plate-runway.jpg" />}>
      <WindStreaks frame={f} count={10} speed={0.8} opacity={0.2} />
      <Dust frame={f} count={18} speed={0.5} />
      <StepCard frame={f} step={6} title="FLAPS" />
      <Inset frame={f} f={30} src="shots/step0-dark.png" label="VERIFIED MODEL — 737-800 WING SECTION" top={330} />
      <Chip frame={f} f={-15} left={36} top={140} color="#8FD8C9">LANDING</Chip>
      <Chip frame={f} f={flapsF} left={36} top={200}>CLmax 1.8 → 2.8</Chip>
      <Chip frame={f} f={lf(W135, 500, start)} left={36} top={260} color="#8FD8C9">VAT 135–140 KT</Chip>
      <Grade color="rgba(143,216,201,0.08)" opacity={1} />
    </Stage>
  );
};
// ---------- B7 TAKEOFF & CRUISE (clip 7): plate-takeoff. Camera:
// CRANE UP as the wheels leave the runway (panY 40 -> -40) + push
// 1.15 -> 1.40. Punch on "rotates". LOOP-BACK: the last 45f snap to
// plate-overview at B1's exact frame-0 framing (scale 1.30, origin
// 50% 45%) — the final frame IS the first frame.
const BeatB7 = ({frame}) => {
  const start = C7; const f = frame - start; const dur = TOTAL - start;
  const loopAt = dur - 45;
  if (f >= loopAt) {
    const lf = f - loopAt;
    const op = ramp(lf, 0, 8);
    return (
      <AbsoluteFill style={{overflow: 'hidden', backgroundColor: '#0A1E2A'}}>
        <div style={{position: 'absolute', inset: 0, transform: 'scale(1.30)', transformOrigin: '50% 45%', opacity: op}}>
          <Bg src="bgimg-airplane/plate-overview.jpg" />
        </div>
        <Dust frame={f} count={20} speed={0.5} />
        <Grade color="rgba(245,166,35,0.08)" opacity={1} />
      </AbsoluteFill>
    );
  }
  return (
    <Stage frame={f} dur={dur} from={1.15} to={1.40} origin="50% 55%" panYFrom={40} panY={-40}
      scaleFn={(fr) => punch(fr, lf(WROT, 60, start), 8)}
      scene={<Bg src="bgimg-airplane/plate-takeoff.jpg" />}>
      <WindStreaks frame={f} count={14} speed={1.2} />
      <Dust frame={f} count={20} speed={0.5} />
      <StepCard frame={f} step={7} title="TAKEOFF & CRUISE" />
      <Chip frame={f} f={lf(W145, 10, start)} left={36} top={140}>ROTATION — 145 KT</Chip>
      <Chip frame={f} f={lf(WMACH, 300, start)} left={36} top={200} color="#8FD8C9">CRUISE — MACH 0.78</Chip>
      <Chip frame={f} f={lf(W35K, 250, start)} left={36} top={260} color="#8FD8C9">35,000 FT</Chip>
      <Grade color="rgba(245,200,120,0.08)" opacity={1} />
    </Stage>
  );
};

// ---------- kinetic captions ----------
// One system: Montserrat ExtraBold, dark smoked pill, 38px in the
// 720-stage = 57px at 1080p (RS7 5.28%). Every word pops/springs in
// on its whisper timestamp; hero words grow amber and lift; the
// caption zone follows the action (B5 rides higher, away from the
// approaching ground). Outgoing phrase exits over 4f overlapping the
// next entry (slide/pop, never a hard cut).
const normWord = (s) => s.toLowerCase().replace(/[^a-z0-9']/g, '');
const HERO = new Set(['79-tonne', '79', 'tonnes', 'lift', 'weight', 'thrust', 'drag',
  'airfoil', 'equation', 'quadruples', 'stall', 'stalls', 'flaps', '145', 'mach',
  '35000', 'sixteen', 'fourteen', '18', '28', '107', '140', '16', '14', '78', '1246', '6']);
const CAPTION_TOP = ['81.5%', '81.5%', '81.5%', '81.5%', '70.0%', '81.5%', '81.5%'];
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
  const beatIdx = frame < C2 ? 0 : frame < C3 ? 1 : frame < C4 ? 2 : frame < C5 ? 3 : frame < C6 ? 4 : frame < C7 ? 5 : 6;
  const chunks = TOKENS.chunks.map((c) => ({
    a: (c.startMs / 1000) * 30, b: (c.endMs / 1000) * 30,
  }));
  const idx = chunks.findIndex(({a, b}) => frame >= a && frame < b);
  if (idx < 0) return null;
  const renderChunk = (ci, opacity, yOff = 0) => {
    const words = DISPLAY_WORDS.filter((w) => w.chunk === ci);
    return (
      <div style={{fontFamily: FONT, fontWeight: 800, fontSize: 38, color: '#ffffff', textAlign: 'center', padding: '10px 16px', backgroundColor: 'rgba(28,28,32,0.58)', borderRadius: 12, boxShadow: '0 2px 12px rgba(0,0,0,0.45)', maxWidth: 580, opacity, lineHeight: 1.25, transform: `translateY(${yOff}px)`}}>
        {words.map((w, i) => {
          const isCurrent = tSec >= w.start && tSec < w.end;
          const isUpcoming = tSec < w.start;
          const hero = HERO.has(normWord(w.text));
          // kinetic pop: each word springs in at its own whisper start
          const pop = spring({frame: frame - F(w.start), fps: 30, config: {damping: 11, stiffness: 200, mass: 0.6}});
          const sc = hero ? 0.7 + 0.6 * pop : 0.7 + 0.3 * pop;
          const lift = hero ? -8 * pop : 0;
          return (
            <span key={i}>
              {i > 0 ? ' ' : ''}
              <span style={{display: 'inline-block', padding: '0 5px', borderRadius: 6,
                backgroundColor: isCurrent ? 'rgba(255,255,255,0.20)' : 'transparent',
                color: hero ? '#F5C66B' : (isUpcoming ? 'rgba(255,255,255,0.82)' : '#ffffff'),
                textShadow: hero ? '0 0 12px rgba(245,198,107,0.8)' : 'none',
                transform: `scale(${sc}) translateY(${lift}px)`}}>{w.text}</span>
            </span>
          );
        })}
      </div>
    );
  };
  // handoff: outgoing slides UP 40px and fades over 6f while the
  // incoming slides up from +20px — the two phrases never share a
  // position, so no double-print at the boundary (the old 4f overlap
  // ghosted in stills at 58.0s and 73.3s).
  const intoChunk = frame - chunks[idx].a;
  const exitOp = idx > 0 && intoChunk < 6 ? 1 - intoChunk / 6 : 0;
  const entryY = 20 * (1 - ramp(frame, chunks[idx].a, 6));
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: CAPTION_TOP[beatIdx], display: 'flex', justifyContent: 'center', pointerEvents: 'none', zIndex: 9}}>
      {exitOp > 0 && (
        <div style={{position: 'absolute', top: 0, display: 'flex', justifyContent: 'center', width: '100%'}}>
          {renderChunk(idx - 1, exitOp, -40)}
        </div>
      )}
      {renderChunk(idx, 1, entryY)}
    </div>
  );
};

export const Airplane = () => {
  const frame = useCurrentFrame();
  let beat = null;
  if (frame < C2) beat = <BeatB1 frame={frame} />;
  else if (frame < C3) beat = <BeatB2 frame={frame} />;
  else if (frame < C4) beat = <BeatB3 frame={frame} />;
  else if (frame < C5) beat = <BeatB4 frame={frame} />;
  else if (frame < C6) beat = <BeatB5 frame={frame} />;
  else if (frame < C7) beat = <BeatB6 frame={frame} />;
  else beat = <BeatB7 frame={frame} />;
  return (
    <AbsoluteFill style={{backgroundColor: '#000'}}>
      <style>{`@font-face { font-family: 'Montserrat'; src: url(${FONT_URL}) format('truetype'); font-weight: 800; font-style: normal; font-display: swap; }`}</style>
      <div style={{position: 'absolute', width: 720, height: 1280, transform: 'scale(1.5)', transformOrigin: 'top left'}}>
        {beat}
        <Grain frame={frame} />
        <Captions />
      </div>
      <Audio src={staticFile('voice-airplane/mix-final.wav')} volume={1} />
    </AbsoluteFill>
  );
};
