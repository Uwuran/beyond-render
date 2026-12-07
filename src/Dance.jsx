import React from 'react';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame, interpolate, spring, Easing} from 'remotion';
import TOKENS from './tokens-ep18.json';

// EP18 — THE DANCING PLAGUE OF 1518 (day-ladder escalation).
// Grammar (DEMO-GAYA3D-PLAN.md): medieval street + square plates, macro
// hero (rye-loaf cross-section), scale reveal (crowd counter 30 -> 400),
// grade shift warm dawn -> hot noon -> cold dusk -> warm dawn, loop-back
// final frame = frame 1 framing (camera ends at B1's opening transform:
// scale 1.08, origin 50% 70%). Captions: Ricky's final v2 spec (copied
// from Nazca.jsx). Beat boundaries derive from the shipped whisper
// tokens (TOKENS.sentenceBounds), never hand-shifted.
// Camera modes per beat (playbook 2026-12-05 correction + Ricky
// 2026-12-05 "komplex, dinamis, teratur, kamera mengikuti voiceover"):
// B1 push-in slow | B2 pull-back fast | B3 lateral pan (const scale) |
// B4 orbit-arc | B5 dive/selam + hard cut | B6 push-in fast |
// B7 pull-back slow | B8 macro locked (settle to frame-1 framing).
// Modes used: push-in slow, pull-back fast, lateral, orbit, dive,
// push-in fast, pull-back slow, macro locked = 7 distinct, no two
// consecutive beats share mode + speed class.
// Camera follows the VO (playbook 2026-12-05): on every keyword the
// camera is already on the spoken subject (dancing->the lone dancer,
// thirty->the growing crowd, hot->the doctor, collapsed->the fallen
// dancer, LSD->the fungus arrow, fear->the chain, terror->the whole
// square, answer->the empty street).
// ACTING CHARACTERS RETURN (vs Ep16-Ep17, none): a named-bone vector
// dancer rig — one foreground witness in B1 (gone in B8: the street is
// empty again) and three foreground silhouettes in B7. The painted
// crowds in the plates carry the mass; the rig carries the foreground.
// Lighting passport (PIL-sampled from the plates): low warm amber sun
// from the LEFT on every plate; vector elements take a warm amber rim
// from the left + teal-navy shadow (#16242e). keyColor #e8a54a.
const SB = TOKENS.sentenceBounds; // [[start,end] x13] seconds
const F = (sec) => Math.round(sec * 30);
export const EP18_FRAMES = F(SB[SB.length - 1][1] + 0.9);
const FONT = "'Montserrat', Arial, Helvetica, sans-serif";
const FONT_URL = staticFile('fonts/Montserrat-ExtraBold.ttf');
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'};
const pop = (frame, start, damping = 11) => spring({frame: frame - start, fps: 30, config: {damping, stiffness: 170, mass: 0.7}});
const ramp = (frame, at, len = 12) => {
  const t = Math.min(1, Math.max(0, (frame - at) / len));
  return t * t * (3 - 2 * t);
};
const normW = (s) => s.toLowerCase().replace(/[^a-z0-9'-]/g, '');
// word lookups use alignedWords (script words with whisper timings):
// raw whisper words normalise numbers to digits ("four hundred" -> "400").
const WORDS = TOKENS.alignedWords || TOKENS.words;
const wordAt = (w) => {
  const hit = WORDS.find((x) => normW(x.word) === normW(w));
  return hit ? hit.start : null;
};
// sentence-scoped lookup (words like 'hundred' repeat across sentences)
const wordAtS = (sent, w) => {
  const [s0, s1] = SB[sent - 1];
  const hit = WORDS.find((x) => normW(x.word) === normW(w) && x.start >= s0 - 0.05 && x.start <= s1 + 0.05);
  return hit ? hit.start : null;
};
const Bg = ({src}) => (
  <img src={staticFile(src)} alt="" style={{position: 'absolute', left: 0, top: 0, width: 720, height: 1280, objectFit: 'cover'}} />
);
const camT = (frame, dur, from, to, panX = 0, panY = 0, panYFrom = 0) => {
  const s = interpolate(frame, [0, dur], [from, to], clamp);
  const tx = interpolate(frame, [0, dur], [0, panX], clamp);
  const ty = interpolate(frame, [0, dur], [panYFrom, panY], clamp);
  return `scale(${s}) translate(${tx}px, ${ty}px)`;
};
const Stage = ({frame, dur, from, to, origin, panX = 0, panY = 0, panYFrom = 0, scene, children, fg}) => (
  <AbsoluteFill style={{overflow: 'hidden', backgroundColor: '#141a20'}}>
    <div style={{position: 'absolute', inset: 0, transform: camT(frame, dur, from, to, panX, panY, panYFrom), transformOrigin: origin}}>{scene}</div>
    <div style={{position: 'absolute', inset: 0}}>{children}</div>
    {fg}
  </AbsoluteFill>
);
// warm dust motes drifting sideways (the city's motion carrier — keeps
// every beat, including the stillness beat, alive)
const Dust = ({frame, count = 22, area = [20, 700, 180, 1220], speed = 1}) => (
  <div style={{position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', zIndex: 3}}>
    {Array.from({length: count}).map((_, i) => {
      const span = area[1] - area[0];
      const x = area[0] + ((i * 173 + frame * (1.1 + (i % 3) * 0.5) * speed) % (span + 120)) - 60;
      const y = area[2] + ((i * 211) % (area[3] - area[2])) + Math.sin(frame / 17 + i * 2.1) * 7;
      const r = 1.6 + (i % 3) * 0.9;
      const o = 0.25 + 0.45 * Math.abs(Math.sin(frame / 12 + i * 1.7));
      return <div key={i} style={{position: 'absolute', left: x, top: y, width: r, height: r, borderRadius: '50%', background: 'rgba(255,224,170,0.85)', boxShadow: '0 0 4px rgba(255,200,120,0.6)', opacity: o}} />;
    })}
  </div>
);
const Grain = ({frame}) => (
  <div style={{position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', zIndex: 8, opacity: 0.55}}>
    {Array.from({length: 420}).map((_, i) => {
      const x = ((i * 373 + frame * 197) % 733) - 6;
      const y = ((i * 619 + frame * 311) % 1293) - 6;
      const dark = (i + frame) % 2 === 0;
      return <div key={i} style={{position: 'absolute', left: x, top: y, width: 2.4, height: 2.4, background: dark ? 'rgba(0,0,0,0.16)' : 'rgba(255,255,255,0.13)'}} />;
    })}
  </div>
);
const Haze = ({frame, warm = true}) => (
  <div style={{position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', zIndex: 2}}>
    <div style={{position: 'absolute', left: -220 + Math.sin(frame / 51) * 48, top: -280 + Math.cos(frame / 63) * 30, width: 920, height: 720, borderRadius: '50%', background: `radial-gradient(circle, ${warm ? 'rgba(255,170,90,0.20)' : 'rgba(110,170,210,0.18)'} 0%, rgba(0,0,0,0) 70%)`}} />
    <div style={{position: 'absolute', right: -260 + Math.cos(frame / 57) * 54, bottom: -320 + Math.sin(frame / 43) * 36, width: 980, height: 780, borderRadius: '50%', background: 'radial-gradient(circle, rgba(30,80,120,0.16) 0%, rgba(0,0,0,0) 70%)'}} />
  </div>
);
// large-area warm light play — the proven motion carrier for smooth plates
const LightPlay = ({frame, tint = '255,190,110', top = 300}) => (
  <div style={{position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', zIndex: 2}}>
    {[0, 1, 2].map((i) => {
      const cx = 130 + i * 220 + Math.sin(frame / 23 + i * 2.2) * 52;
      const cy = top + 120 + i * 190 + Math.cos(frame / 29 + i * 1.6) * 36;
      const o = 0.16 + 0.13 * (0.5 + 0.5 * Math.sin(frame / 12 + i * 2.7));
      return <div key={i} style={{position: 'absolute', left: cx - 280, top: cy - 210, width: 560, height: 420, borderRadius: '50%', background: `radial-gradient(circle, rgba(${tint},0.34) 0%, rgba(${tint},0) 68%)`, opacity: o / 0.29}} />;
    })}
    <div style={{position: 'absolute', left: -160, top: 200, width: 1040, height: 900, background: `linear-gradient(100deg, rgba(${tint},0) 30%, rgba(${tint},0.16) 50%, rgba(${tint},0) 70%)`, transform: `rotate(${Math.sin(frame / 23) * 6}deg)`, transformOrigin: '50% 0%'}} />
  </div>
);
const Chip = ({frame, f, children, left, top, color = '#ffd76a', fadeOutAt = null}) => {
  const p = pop(frame, f, 12);
  const fade = fadeOutAt != null ? 1 - ramp(frame, fadeOutAt, 12) : 1;
  if (p <= 0 || fade <= 0) return null;
  return (
    <div style={{position: 'absolute', left, top, zIndex: 6, background: 'rgba(10,22,16,0.93)', color, fontFamily: FONT, fontWeight: 800, fontSize: 25, padding: '9px 17px', borderRadius: 10, border: '2px solid rgba(220,190,120,0.75)', opacity: Math.min(1, p) * fade, transform: `scale(${0.6 + 0.4 * p})`, whiteSpace: 'nowrap'}}>{children}</div>
  );
};
const CenterChip = ({frame, f, children, top = 150}) => {
  const p = pop(frame, f, 12);
  if (p <= 0) return null;
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top, display: 'flex', justifyContent: 'center', zIndex: 6, pointerEvents: 'none'}}>
      <div style={{background: 'rgba(10,22,16,0.93)', color: '#ffd76a', fontFamily: FONT, fontWeight: 800, fontSize: 23, padding: '10px 18px', borderRadius: 10, border: '2px solid rgba(220,190,120,0.75)', opacity: Math.min(1, p), transform: `scale(${0.6 + 0.4 * p})`, textAlign: 'center', maxWidth: 620, lineHeight: 1.35}}>{children}</div>
    </div>
  );
};
// ---------- vector dancer rig (named bones, closed-loop by construction:
// every joint angle is a sine of frame with a whole-number period, so
// frame 0 == frame 36 == frame 72 — loop closure is exact) ----------
// bones: root -> torso -> head; shoulderL/R -> upperArm -> forearm;
// skirt sways with the step; feet step alternately; contact shadow
// pulses with the step. Palette: dark teal-navy silhouette with a warm
// amber rim on the left edge (lighting passport: warm sun from left).
const Dancer = ({frame, x, groundY, s = 1, phase = 0, dress = '#232d3a', skin = '#d9a06a', hair = '#1a1210'}) => {
  const cyc = (frame * 2 * Math.PI) / 36 + phase; // 1.2 s step cycle
  const swy = Math.sin((frame * 2 * Math.PI) / 72 + phase); // 2.4 s sway
  const stepL = Math.sin(cyc);
  const stepR = Math.sin(cyc + Math.PI);
  // arms stay UP and OUT (sleeves, never crossing the torso): left arm
  // -65..-35 deg, right arm -145..-115 deg; forearm bend only +-10 deg
  const armL = -50 + stepL * 15;
  const armR = -130 - stepR * 15;
  const lean = swy * 4;
  const skirt = swy * 6;
  const footL = Math.max(0, stepL) * -10;
  const footR = Math.max(0, stepR) * -10;
  const shScale = 1 + Math.abs(stepL) * 0.06;
  // arm endpoints (shoulder at (0,-92) local; upper 26, fore 24)
  const a = (deg, len) => {
    const r = (deg * Math.PI) / 180;
    return [Math.sin(r) * len, -Math.cos(r) * len];
  };
  const [eLx, eLy] = a(armL, 26);
  const [fLx, fLy] = [eLx + a(armL + 10, 24)[0], eLy + a(armL + 10, 24)[1]];
  const [eRx, eRy] = a(armR, 26);
  const [fRx, fRy] = [eRx + a(armR - 10, 24)[0], eRy + a(armR - 10, 24)[1]];
  return (
    <div style={{position: 'absolute', left: x, top: groundY, width: 0, height: 0, zIndex: 4, pointerEvents: 'none'}}>
      {/* contact shadow */}
      <div style={{position: 'absolute', left: -34 * s, top: -6, width: 68 * s * shScale, height: 12 * s, borderRadius: '50%', background: 'rgba(8,14,18,0.55)'}} />
      <svg width={220 * s} height={160 * s} viewBox="-110 -150 220 160" style={{position: 'absolute', left: -110 * s, top: -150 * s, overflow: 'visible'}}>
        {/* skirt: sways with the step; fold shading + amber hem */}
        <path d={`M -14 -78 Q ${-30 + skirt} -20 ${-26 + skirt} 0 L ${26 + skirt} 0 Q ${30 + skirt} -20 14 -78 Z`} fill={dress} stroke="#e8a54a" strokeWidth="1.5" strokeOpacity="0.55" />
        <path d={`M -8 -76 Q ${-14 + skirt} -30 ${-12 + skirt} -4`} stroke="rgba(0,0,0,0.30)" strokeWidth="3" fill="none" strokeLinecap="round" />
        <path d={`M 8 -76 Q ${14 + skirt} -30 ${12 + skirt} -4`} stroke="rgba(0,0,0,0.30)" strokeWidth="3" fill="none" strokeLinecap="round" />
        <line x1={-26 + skirt} y1="-2" x2={26 + skirt} y2="-2" stroke="#e8a54a" strokeWidth="1.5" strokeOpacity="0.5" />
        {/* torso */}
        <g transform={`rotate(${lean} 0 -80)`}>
          <path d="M -13 -108 Q 0 -116 13 -108 L 11 -76 Q 0 -72 -11 -76 Z" fill={dress} stroke="#e8a54a" strokeWidth="1.5" strokeOpacity="0.55" />
          {/* head: skin face in profile-back view, hair cap + bun */}
          <circle cx="0" cy="-126" r="14" fill={skin} />
          <circle cx="0" cy="-130" r="13" fill={hair} />
          <circle cx="0" cy="-140" r="5" fill={hair} />
        </g>
        {/* arms as SLEEVES (dress colour, thick) with small skin hands —
            never bare sticks, never crossing the torso */}
        <g stroke={dress} strokeWidth="10" strokeLinecap="round" strokeOpacity="0.98">
          <line x1="-10" y1="-100" x2={-10 + eLx} y2={-100 + eLy} />
          <line x1={-10 + eLx} y1={-100 + eLy} x2={-10 + fLx} y2={-100 + fLy} />
          <line x1="10" y1="-100" x2={10 + eRx} y2={-100 + eRy} />
          <line x1={10 + eRx} y1={-100 + eRy} x2={10 + fRx} y2={-100 + fRy} />
        </g>
        <g fill={skin}>
          <circle cx={-10 + fLx} cy={-100 + fLy} r="4.5" />
          <circle cx={10 + fRx} cy={-100 + fRy} r="4.5" />
        </g>
        {/* stepping feet under the hem */}
        <g fill={hair}>
          <ellipse cx={-12 + footL * 0.4} cy={-4 + footL} rx="7" ry="4" />
          <ellipse cx={12 + footR * 0.4} cy={-4 + footR} rx="7" ry="4" />
        </g>
      </svg>
    </div>
  );
};

// ---------- beat boundaries from sentence starts ----------
const BS = SB.map((s) => F(s[0])); // start frame of each sentence
const TOTAL = EP18_FRAMES;
const WTROFFEA = wordAtS(2, 'Troffea');       // S2 name
const WCOULDNT = wordAtS(2, "couldn't");      // S2 hook landing
const WTHIRTY = wordAtS(3, 'thirty');         // S3 escalation
const WHUNDRED = wordAtS(4, 'hundred');       // S4: 400
const WHOT = wordAtS(5, 'hot');               // S5 diagnosis
const WOPENED = wordAtS(6, 'opened');         // S6 guild halls
const WFED = wordAtS(7, 'fed');               // S7 the turn
const WCOLLAPSED = wordAtS(8, 'collapsed');   // S8 collapse
const WFUNGUS = wordAtS(9, 'fungus');         // S9 ergot
const WLSD = wordAtS(9, 'LSD');               // S9 LSD's cousin
const WFAILS = wordAtS(10, 'fails');          // S10 rebuttal stamp
const WFEAR = wordAtS(11, 'fear');            // S11 re-hook
const WFAMINE = wordAtS(11, 'Famine');        // S11 chain 1
const WPLAGUE = wordAtS(11, 'plague');         // S11 chain 2
const WSAINT = wordAtS(11, 'saint');          // S11 chain 3
const WTERROR = wordAtS(12, 'terror');        // S12 reframe
const WPARTY = wordAtS(12, 'party');          // S12 center chip
const WSEPTEMBER = wordAtS(13, 'September');  // S13 payoff
const WANSWER = wordAtS(13, 'answer');        // S13 closing chip

// ---------- B1 HOOK (S1-S2): plate-street. Frame 1 = empty street at
// dawn, ONE painted woman dancing mid-frame. A foreground vector dancer
// (the witness, back to camera) dances at the bottom edge — she is gone
// in B8, when the street is empty again.
// Camera: push-in slow 1.08 -> 1.30, origin 50% 70% (on the painted
// dancer at ~(360,900)). B8 must END here.
const BeatB1 = ({frame}) => {
  const dur = BS[2];
  const couldF = WCOULDNT != null ? F(WCOULDNT) : 60;
  const troF = WTROFFEA != null ? F(WTROFFEA) : 9999;
  const glow = ramp(frame, couldF - 4, 12) - ramp(frame, couldF + 40, 26) * 0.85;
  return (
    <Stage frame={frame} dur={dur} from={1.08} to={1.30} origin="50% 70%"
      scene={(
        <>
          <Bg src="bgimg-ep18/plate-street.jpg" />
          {/* warm boom glow on the painted dancer on "couldn't stop" (plate ~(360,900)) */}
          <div style={{position: 'absolute', left: 360 - 130, top: 900 - 130, width: 260, height: 260, borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,190,90,0.9) 0%, rgba(255,150,50,0.28) 48%, rgba(255,150,50,0) 74%)', opacity: Math.max(0, glow), zIndex: 2, pointerEvents: 'none'}} />
        </>
      )}>
      <Chip frame={frame} f={6} left={36} top={140}>STRASBOURG, JULY 1518</Chip>
      <Chip frame={frame} f={troF} left={470} top={140}>FRAU TROFFEA</Chip>
      <Dancer frame={frame} x={520} groundY={1245} s={0.95} phase={0} />
      <Dust frame={frame} count={24} speed={1.0} />
      <LightPlay frame={frame} top={300} />
      <Haze frame={frame} warm />
    </Stage>
  );
};

// ---------- B2 ESCALATION (S3-S4): plate-square. The crowd multiplies
// as the camera pulls back fast; the counter chips count up 30 -> 400.
// Camera: pull-back fast 1.48 -> 1.04, origin 50% 55%.
const BeatB2 = ({frame}) => {
  const start = BS[2];
  const f = frame - start;
  const dur = BS[4] - start;
  const thirtyF = WTHIRTY != null ? F(WTHIRTY) - start : 20;
  const hundF = WHUNDRED != null ? F(WHUNDRED) - start : Math.round(dur * 0.7);
  const crowd = ramp(f, thirtyF - 6, 26); // crowd density swell on 'thirty'
  return (
    <Stage frame={f} dur={dur} from={1.48} to={1.04} origin="50% 55%"
      scene={(
        <>
          <Bg src="bgimg-ep18/plate-square.jpg" />
          {/* crowd swell: warm dust + light thicken as the number grows */}
          <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(circle at 50% 60%, rgba(255,190,110,0.20) 0%, rgba(255,190,110,0) 70%)', opacity: crowd, zIndex: 2, pointerEvents: 'none'}} />
        </>
      )}>
      <Chip frame={f} f={thirtyF} left={36} top={140}>30 IN A WEEK</Chip>
      <Chip frame={f} f={hundF} left={430} top={140}>400 BY AUGUST</Chip>
      <Dust frame={f} count={30} speed={1.3} />
      <LightPlay frame={f} top={380} />
      <Haze frame={f} warm />
    </Stage>
  );
};

// ---------- B3 DOCTORS (S5-S6): plate-hall. Dancers circle in the
// hall; the doctor in dark robes watches from the right.
// Camera: LATERAL PAN at constant scale 1.22 (NOT a push-in — B2
// already pulled back; no two consecutive beats share a mode).
const BeatB3 = ({frame}) => {
  const start = BS[4];
  const f = frame - start;
  const dur = BS[6] - start;
  const hotF = WHOT != null ? F(WHOT) - start : 20;
  const openF = WOPENED != null ? F(WOPENED) - start : Math.round(dur * 0.6);
  const candle = 0.5 + 0.5 * Math.sin(f / 9); // candle flicker
  return (
    <Stage frame={f} dur={dur} from={1.22} to={1.22} origin="50% 62%" panX={90}
      scene={(
        <>
          <Bg src="bgimg-ep18/plate-hall.jpg" />
          {/* candle flicker on the left wall torches (plate x ~60, y ~600) */}
          <div style={{position: 'absolute', left: 0, top: 480, width: 220, height: 320, background: 'radial-gradient(circle, rgba(255,170,70,0.35) 0%, rgba(255,170,70,0) 70%)', opacity: 0.35 + 0.3 * candle, zIndex: 2, pointerEvents: 'none'}} />
        </>
      )}>
      <Chip frame={f} f={hotF} left={36} top={140}>HOT BLOOD</Chip>
      <Chip frame={f} f={openF} left={380} top={140}>GUILD HALLS OPENED</Chip>
      <Dust frame={f} count={22} speed={0.9} />
      <LightPlay frame={f} top={420} />
      <Haze frame={f} warm />
    </Stage>
  );
};

// ---------- B4 THE TURN (S7-S8): plate-collapse. Orbit around the
// fallen dancer in the foreground while the crowd keeps dancing behind
// her. On 'collapsed' a cold vignette closes in — the world dims around
// her, but dust and the crowd keep moving (deliberate stillness beat
// with a moving environment).
// Camera: ORBIT-ARC — pan sweep -70 -> 70 px with a slow scale rise.
const BeatB4 = ({frame}) => {
  const start = BS[6];
  const f = frame - start;
  const dur = BS[8] - start;
  const fedF = WFED != null ? F(WFED) - start : 20;
  const colF = WCOLLAPSED != null ? F(WCOLLAPSED) - start : Math.round(dur * 0.6);
  const dim = ramp(f, colF - 4, 24);
  return (
    <Stage frame={f} dur={dur} from={1.12} to={1.24} origin="50% 74%" panX={140} panYFrom={0} panY={0}
      scene={(
        <>
          <Bg src="bgimg-ep18/plate-collapse.jpg" />
          {/* cold vignette closing on the fallen dancer on 'collapsed' */}
          <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(circle at 50% 74%, rgba(10,20,30,0) 30%, rgba(10,20,30,0.55) 100%)', opacity: dim * 0.9, zIndex: 2, pointerEvents: 'none'}} />
        </>
      )}>
      <Chip frame={f} f={fedF} left={36} top={140}>THE MUSIC FED IT</Chip>
      <Chip frame={f} f={colF} left={400} top={140}>SOME COLLAPSED</Chip>
      <Dust frame={f} count={26} speed={1.1} />
      <LightPlay frame={f} tint="150,190,220" top={420} />
      <Haze frame={f} warm={false} />
    </Stage>
  );
};

// ---------- B5 MECHANISM 1 — ERGOT (S9-S10): plate-loaf (hero). The
// fungus spots bloom on 'fungus'; an arrow draws to the LSD'S COUSIN
// chip. Then a HARD CUT at S10: the plate desaturates cold and a red
// stamp lands — "CAN'T DANCE FOR DAYS".
// Camera: DIVE/selam into the loaf 1.14 -> 1.36, origin 50% 55%, then
// the hard cut to the stamp (a deliberate cut, not a travel).
const BeatB5 = ({frame}) => {
  const start = BS[8];
  const f = frame - start;
  const dur = BS[10] - start;
  const funF = WFUNGUS != null ? F(WFUNGUS) - start : 20;
  const lsdF = WLSD != null ? F(WLSD) - start : Math.round(dur * 0.45);
  const failF = WFAILS != null ? F(WFAILS) - start : Math.round(dur * 0.7);
  const cutAt = BS[9] - start; // S10 starts: hard cut to the stamp
  const bloom = ramp(f, funF - 4, 18);
  const arrow = ramp(f, lsdF - 14, 20);
  const stamp = pop(frame, start + failF, 10);
  const cold = ramp(f, cutAt, 16);
  if (f >= cutAt) {
    return (
      // Post-cut rebuttal shot: the CUT stays hard, but the shot itself
      // now drifts in slowly (1.36 -> 1.44) — the locked 1.36 scale read
      // as frozen (rolling-1s 0.10 at 39.5 s on run 1; Ep19 B6 precedent).
      <Stage frame={f - cutAt} dur={dur - cutAt} from={1.36} to={1.44} origin="50% 55%"
        scene={(
          <>
            <Bg src="bgimg-ep18/plate-loaf.jpg" />
            {/* cold desaturation wash on the rebuttal */}
            <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(40,60,80,0.35) 0%, rgba(20,30,45,0.45) 100%)', opacity: Math.max(0.55, cold), zIndex: 2, pointerEvents: 'none'}} />
          </>
        )}>
        {stamp > 0 && (
          <div style={{position: 'absolute', left: 0, right: 0, top: '42%', display: 'flex', justifyContent: 'center', zIndex: 6, pointerEvents: 'none'}}>
            <div style={{fontFamily: FONT, fontWeight: 800, fontSize: 34, color: '#ff7a6a', background: 'rgba(20,6,6,0.90)', padding: '12px 20px', borderRadius: 10, border: '3px solid rgba(255,110,90,0.9)', transform: `rotate(-4deg) scale(${0.6 + 0.4 * Math.min(1, stamp)})`, opacity: Math.min(1, stamp), textAlign: 'center', lineHeight: 1.3}}>CAN'T DANCE<br />FOR DAYS</div>
          </div>
        )}
        <Dust frame={f} count={30} speed={1.0} />
        <Haze frame={f} warm={false} />
      </Stage>
    );
  }
  return (
    <Stage frame={f} dur={cutAt} from={1.14} to={1.36} origin="50% 55%"
      scene={(
        <>
          <Bg src="bgimg-ep18/plate-loaf.jpg" />
          {/* fungus spots blooming on the cut face (plate ~(200-380, 650-860)) */}
          {[[210, 700, 26], [285, 765, 32], [335, 685, 24], [255, 825, 28], [375, 780, 22]].map(([cx, cy, r], i) => (
            <div key={i} style={{position: 'absolute', left: cx - r, top: cy - r, width: r * 2, height: r * 2, borderRadius: '50%', background: 'radial-gradient(circle, rgba(40,20,70,0.85) 0%, rgba(60,30,90,0.45) 60%, rgba(60,30,90,0) 100%)', opacity: bloom * (0.6 + 0.4 * Math.sin(f / 7 + i)), zIndex: 2, pointerEvents: 'none'}} />
          ))}
          {/* arrow from the loaf to the LSD chip */}
          <svg width="720" height="1280" viewBox="0 0 720 1280" style={{position: 'absolute', left: 0, top: 0, zIndex: 2}}>
            <line x1="380" y1="640" x2={380 + 130 * arrow} y2={640 - 300 * arrow} stroke="#ffd76a" strokeWidth="4" strokeDasharray="12 9" opacity={arrow} />
            <circle cx={380 + 130 * arrow} cy={640 - 300 * arrow} r="7" fill="#ffd76a" opacity={arrow} />
          </svg>
        </>
      )}>
      <Chip frame={f} f={funF} left={36} top={140}>ERGOT — RYE FUNGUS</Chip>
      <Chip frame={f} f={lsdF} left={430} top={140}>LSD'S COUSIN</Chip>
      <Dust frame={f} count={20} speed={0.9} />
      <LightPlay frame={f} top={420} />
      <Haze frame={f} warm />
    </Stage>
  );
};

// ---------- B6 MECHANISM 2 — FEAR (S11): plate-shrine. The stress
// chain lights node by node as spoken: FAMINE -> PLAGUE -> ST. VITUS,
// over the dusk hillside chapel.
// Camera: push-in fast 1.10 -> 1.34, origin 50% 35% (on the chapel).
const BeatB6 = ({frame}) => {
  const start = BS[10];
  const f = frame - start;
  const dur = BS[11] - start;
  const fearF = WFEAR != null ? F(WFEAR) - start : 10;
  const famF = WFAMINE != null ? F(WFAMINE) - start : 30;
  const plaF = WPLAGUE != null ? F(WPLAGUE) - start : Math.round(dur * 0.5);
  const saiF = WSAINT != null ? F(WSAINT) - start : Math.round(dur * 0.75);
  const glow = ramp(f, fearF - 4, 16) - ramp(f, fearF + 44, 30) * 0.8;
  const chain = [famF, plaF, saiF];
  return (
    <Stage frame={f} dur={dur} from={1.10} to={1.34} origin="50% 35%"
      scene={(
        <>
          <Bg src="bgimg-ep18/plate-shrine.jpg" />
          {/* cold fear glow over the chapel on 'fear' */}
          <div style={{position: 'absolute', left: 300 - 200, top: 420 - 200, width: 400, height: 400, borderRadius: '50%', background: 'radial-gradient(circle, rgba(140,170,220,0.55) 0%, rgba(140,170,220,0.18) 55%, rgba(140,170,220,0) 75%)', opacity: Math.max(0, glow), zIndex: 2, pointerEvents: 'none'}} />
          {/* stress chain: vertical line drawing down the left side */}
          <svg width="720" height="1280" viewBox="0 0 720 1280" style={{position: 'absolute', left: 0, top: 0, zIndex: 2}}>
            <line x1="120" y1="420" x2="120" y2={420 + 280 * ramp(f, famF - 8, Math.max(20, saiF - famF))} stroke="#ffd76a" strokeWidth="4" strokeDasharray="10 8" opacity={ramp(f, famF - 8, 10)} />
            {chain.map((cf, i) => (
              <circle key={i} cx="120" cy={420 + i * 140} r="9" fill="#ffd76a" opacity={ramp(f, cf - 4, 8)} />
            ))}
          </svg>
        </>
      )}>
      <Chip frame={f} f={famF} left={150} top={400}>FAMINE</Chip>
      <Chip frame={f} f={plaF} left={150} top={540}>PLAGUE</Chip>
      <Chip frame={f} f={saiF} left={150} top={680}>ST. VITUS</Chip>
      <Dust frame={f} count={20} speed={0.9} />
      <LightPlay frame={f} tint="150,190,220" top={300} />
      <Haze frame={f} warm={false} />
    </Stage>
  );
};

// ---------- B7 REFRAME (S12): plate-square, cold grade. The whole
// square dancing under a cold dusk light; three foreground dancer
// silhouettes sway at the bottom edge.
// Camera: pull-back slow 1.30 -> 1.12, origin 50% 55%.
const BeatB7 = ({frame}) => {
  const start = BS[11];
  const f = frame - start;
  const dur = BS[12] - start;
  const partyF = WPARTY != null ? F(WPARTY) - start : 20;
  const terrorF = WTERROR != null ? F(WTERROR) - start : Math.round(dur * 0.6);
  const cold = ramp(f, 0, 30);
  const glow = ramp(f, terrorF - 4, 16) - ramp(f, terrorF + 40, 30) * 0.8;
  return (
    <Stage frame={f} dur={dur} from={1.30} to={1.12} origin="50% 55%"
      scene={(
        <>
          <Bg src="bgimg-ep18/plate-square.jpg" />
          {/* cold dusk grade wash */}
          <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(30,50,80,0.28) 0%, rgba(15,25,45,0.35) 100%)', opacity: cold, zIndex: 2, pointerEvents: 'none'}} />
          {/* cold glow over the crowd on 'terror' */}
          <div style={{position: 'absolute', left: 360 - 240, top: 700 - 240, width: 480, height: 480, borderRadius: '50%', background: 'radial-gradient(circle, rgba(140,170,220,0.5) 0%, rgba(140,170,220,0.15) 55%, rgba(140,170,220,0) 75%)', opacity: Math.max(0, glow), zIndex: 2, pointerEvents: 'none'}} />
        </>
      )}>
      <CenterChip frame={f} f={partyF} top={150}>NOT A PARTY</CenterChip>
      <Dancer frame={f} x={120} groundY={1250} s={0.85} phase={0} dress="#1c2733" />
      <Dancer frame={f} x={300} groundY={1255} s={0.95} phase={2.1} dress="#232d3a" />
      <Dancer frame={f} x={600} groundY={1250} s={0.85} phase={4.2} dress="#1c2733" />
      <Dust frame={f} count={26} speed={1.1} />
      <LightPlay frame={f} tint="150,190,220" top={380} />
      <Haze frame={f} warm={false} />
    </Stage>
  );
};

// ---------- B8 PAYOFF + LOOP-BACK (S13): plate-street. The street is
// empty again at dawn; the camera settles onto frame 1's exact opening
// framing (scale 1.08, origin 50% 70%). The foreground witness is gone.
// Camera: macro locked — settle 1.30 -> 1.08.
const BeatB8 = ({frame}) => {
  const start = BS[12];
  const f = frame - start;
  const dur = TOTAL - start;
  const sepF = WSEPTEMBER != null ? F(WSEPTEMBER) - start : 10;
  const ansF = WANSWER != null ? F(WANSWER) - start : 50;
  const dawn = ramp(f, ansF - 4, 20);
  return (
    <Stage frame={f} dur={dur} from={1.30} to={1.08} origin="50% 70%"
      scene={(
        <>
          <Bg src="bgimg-ep18/plate-street.jpg" />
          {/* soft dawn bloom on 'answer' — the street, empty, unchanged */}
          <div style={{position: 'absolute', left: 360 - 220, top: 900 - 220, width: 440, height: 440, borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,205,130,0.5) 0%, rgba(255,190,110,0.15) 55%, rgba(255,190,110,0) 75%)', opacity: Math.max(0, dawn), zIndex: 2, pointerEvents: 'none'}} />
        </>
      )}>
      {/* SEPTEMBER fades out as the closing CenterChip pops (Ep20 B8
          collision fix: two chips must never share a zone) — the fade
          STARTS 12 frames before the pop so the handoff has zero overlap */}
      <Chip frame={f} f={sepF} fadeOutAt={ansF - 12} left={36} top={140}>SEPTEMBER 1518</Chip>
      <CenterChip frame={f} f={ansF} top={150}>500 YEARS. STILL NO ANSWER.</CenterChip>
      <Dust frame={f} count={22} speed={0.9} />
      <LightPlay frame={f} top={300} />
      <Haze frame={f} warm />
    </Stage>
  );
};

// ---------- captions: ONE system (Ricky 2026-12-05 final spec) —
// copied verbatim from Nazca.jsx: Montserrat ExtraBold 34px, dark
// smoked pill rgba(28,28,32,0.58), luminance frost on the spoken word,
// upcoming words 82% white, pop spring, no outline.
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
    a: (c.startMs / 1000) * 30, b: (c.endMs / 1000) * 30,
  }));
  const idx = chunks.findIndex(({a, b}) => frame >= a && frame < b);
  if (idx < 0) return null;
  const words = DISPLAY_WORDS.filter((w) => w.chunk === idx);
  const p = spring({frame: frame - chunks[idx].a, fps: 30, config: {damping: 12, stiffness: 200, mass: 0.6}});
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: '81.5%', display: 'flex', justifyContent: 'center', pointerEvents: 'none', zIndex: 9}}>
      <div style={{fontFamily: FONT, fontWeight: 800, fontSize: 34, color: '#ffffff', textAlign: 'center', padding: '7px 16px', backgroundColor: 'rgba(28,28,32,0.58)', borderRadius: 12, boxShadow: '0 2px 12px rgba(0,0,0,0.45)', maxWidth: 560, transform: `scale(${0.85 + 0.21 * Math.min(1, p)})`}}>
        {words.map((w, i) => {
          const isCurrent = tSec >= w.start && tSec < w.end;
          const isUpcoming = tSec < w.start;
          return (
            <span key={i}>
              {i > 0 ? ' ' : ''}
              <span style={{padding: '0 5px', borderRadius: 6, backgroundColor: isCurrent ? 'rgba(255,255,255,0.20)' : 'transparent', color: isUpcoming ? 'rgba(255,255,255,0.82)' : '#ffffff'}}>{w.text}</span>
            </span>
          );
        })}
      </div>
    </div>
  );
};

export const Dance = () => {
  const frame = useCurrentFrame();
  let beat = null;
  if (frame < BS[2]) beat = <BeatB1 frame={frame} />;
  else if (frame < BS[4]) beat = <BeatB2 frame={frame} />;
  else if (frame < BS[6]) beat = <BeatB3 frame={frame} />;
  else if (frame < BS[8]) beat = <BeatB4 frame={frame} />;
  else if (frame < BS[10]) beat = <BeatB5 frame={frame} />;
  else if (frame < BS[11]) beat = <BeatB6 frame={frame} />;
  else if (frame < BS[12]) beat = <BeatB7 frame={frame} />;
  else beat = <BeatB8 frame={frame} />;
  return (
    <AbsoluteFill style={{backgroundColor: '#000'}}>
      <style>{`@font-face { font-family: 'Montserrat'; src: url(${FONT_URL}) format('truetype'); font-weight: 800; font-style: normal; font-display: swap; }`}</style>
      <div style={{position: 'absolute', width: 720, height: 1280, transform: 'scale(1.5)', transformOrigin: 'top left'}}>
        {beat}
        <Grain frame={frame} />
        <Captions />
      </div>
      <Audio src={staticFile('voice-ep18/mix-final.wav')} volume={1} />
    </AbsoluteFill>
  );
};
