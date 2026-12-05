import React from 'react';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame, interpolate, spring, Easing} from 'remotion';
import TOKENS from './tokens-ep16.json';

// EP16 — THE ANTIKYTHERA MECHANISM (first full-length gaya-3D episode).
// Grammar (DEMO-GAYA3D-PLAN.md): split cross-section of the corroded
// lump, constant-velocity travelling camera diving INTO the object,
// macro hero gears, scale reveal vs a shoebox, grade shift teal ->
// warm bronze -> X-ray blue -> teal, loop-back final frame = frame 1
// framing (camera ends at B1's opening transform: scale 1.30, origin
// 50% 40%). Captions: Ricky's final v2 spec (copied from Iceberg.jsx).
// Beat boundaries derive from the shipped whisper tokens
// (TOKENS.sentenceBounds), never hand-shifted.
// Stage is 720x1280, scaled 1.5 -> 1080x1920 (house convention).
const SB = TOKENS.sentenceBounds; // [[start,end] x12] seconds
const F = (sec) => Math.round(sec * 30);
export const EP16_FRAMES = F(SB[SB.length - 1][1] + 0.9);
const FONT = "'Montserrat', Arial, Helvetica, sans-serif";
const FONT_URL = staticFile('fonts/Montserrat-ExtraBold.ttf');
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'};
const pop = (frame, start, damping = 11) => spring({frame: frame - start, fps: 30, config: {damping, stiffness: 170, mass: 0.7}});
const ramp = (frame, at, len = 12) => {
  const t = Math.min(1, Math.max(0, (frame - at) / len));
  return t * t * (3 - 2 * t);
};
const normW = (s) => s.toLowerCase().replace(/[^a-z0-9'-]/g, '');
const wordAt = (w) => {
  const hit = TOKENS.words.find((x) => normW(x.word) === normW(w));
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
  <AbsoluteFill style={{overflow: 'hidden', backgroundColor: '#04141d'}}>
    <div style={{position: 'absolute', inset: 0, transform: camT(frame, dur, from, to, panX, panY, panYFrom), transformOrigin: origin}}>{scene}</div>
    <div style={{position: 'absolute', inset: 0}}>{children}</div>
    {fg}
  </AbsoluteFill>
);
const Particles = ({frame, count = 14, mode = 'snow', area = [40, 680, 200, 1200], speed = 1}) => (
  <div style={{position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', zIndex: 3}}>
    {Array.from({length: count}).map((_, i) => {
      const span = area[3] - area[2];
      const drift = (frame * (0.5 + (i % 4) * 0.22) * speed + i * 151) % span;
      const y = mode === 'bubbles' ? area[3] - drift : area[2] + drift;
      const x = area[0] + ((i * 197) % (area[1] - area[0])) + Math.sin(frame / 19 + i * 2.3) * 9;
      const r = mode === 'bubbles' ? 2.5 + (i % 3) * 1.8 : 1.8 + (i % 3);
      const o = 0.3 + 0.45 * Math.abs(Math.sin(frame / 13 + i * 1.9));
      return <div key={i} style={{position: 'absolute', left: x, top: y, width: r, height: r, borderRadius: '50%', background: mode === 'bubbles' ? 'rgba(200,235,255,0.85)' : 'rgba(230,242,250,0.7)', boxShadow: '0 0 5px rgba(160,210,240,0.6)', opacity: o}} />;
    })}
  </div>
);
const Grain = ({frame}) => (
  <div style={{position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', zIndex: 8, opacity: 0.75}}>
    {Array.from({length: 420}).map((_, i) => {
      const x = ((i * 373 + frame * 197) % 733) - 6;
      const y = ((i * 619 + frame * 311) % 1293) - 6;
      const dark = (i + frame) % 2 === 0;
      return <div key={i} style={{position: 'absolute', left: x, top: y, width: 2.4, height: 2.4, background: dark ? 'rgba(0,0,0,0.16)' : 'rgba(255,255,255,0.13)'}} />;
    })}
  </div>
);
const Haze = ({frame, cold = true}) => (
  <div style={{position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', zIndex: 2}}>
    <div style={{position: 'absolute', left: -220 + Math.sin(frame / 51) * 48, top: -280 + Math.cos(frame / 63) * 30, width: 920, height: 720, borderRadius: '50%', background: `radial-gradient(circle, ${cold ? 'rgba(110,170,210,0.18)' : 'rgba(255,170,90,0.20)'} 0%, rgba(0,0,0,0) 70%)`}} />
    <div style={{position: 'absolute', right: -260 + Math.cos(frame / 57) * 54, bottom: -320 + Math.sin(frame / 43) * 36, width: 980, height: 780, borderRadius: '50%', background: 'radial-gradient(circle, rgba(30,80,120,0.16) 0%, rgba(0,0,0,0) 70%)'}} />
  </div>
);
const Chip = ({frame, f, children, left, top, color = '#ffd76a'}) => {
  const p = pop(frame, f, 12);
  if (p <= 0) return null;
  return (
    <div style={{position: 'absolute', left, top, zIndex: 6, background: 'rgba(10,22,16,0.93)', color, fontFamily: FONT, fontWeight: 800, fontSize: 25, padding: '9px 17px', borderRadius: 10, border: '2px solid rgba(220,190,120,0.75)', opacity: Math.min(1, p), transform: `scale(${0.6 + 0.4 * p})`, whiteSpace: 'nowrap'}}>{children}</div>
  );
};
// scrolling caustic web — a bright arc pattern (screen blend) panning
// diagonally over the seabed plates. Added after run 6: soft pools
// and bands still left dark plates under the frozen gate; a moving
// high-contrast texture is the carrier that actually registers.
const CausticWeb = ({frame, opacity = 0.30}) => {
  const off = (frame * 1.7) % 720;
  const offX = (frame * 0.9) % 720;
  return (
    <div style={{position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', zIndex: 2, mixBlendMode: 'screen', opacity}}>
      {[0, 1, 2].map((r) => (
        [0, 1].map((c) => (
          <img key={`${r}${c}`} src={staticFile('bgimg-ep16/caustic-tile.png')} alt=""
            style={{position: 'absolute', left: -720 + c * 720 + offX, top: -720 + r * 720 + off, width: 720, height: 720}} />
        ))
      ))}
    </div>
  );
};
// translating light bands + a dust current — high-contrast large-area
// carriers for dark smooth plates (Ep16 run-2 audit: soft pulsing
// pools alone left the seabed beats under the frozen gate).
const CurrentBands = ({frame, tint = '170,225,250'}) => (
  <div style={{position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', zIndex: 2}}>
    {[0, 1, 2].map((i) => {
      const x = ((frame * (2.6 + i * 0.7) + i * 420) % 1240) - 260;
      return <div key={i} style={{position: 'absolute', left: x, top: 240 + i * 300, width: 300, height: 560, background: `linear-gradient(96deg, rgba(${tint},0) 0%, rgba(${tint},0.20) 50%, rgba(${tint},0) 100%)`, transform: 'rotate(8deg)', opacity: 0.75}} />;
    })}
    {Array.from({length: 34}).map((_, i) => {
      const sp = ((i * 37 + 11) % 13) / 13;
      const x = ((frame * (1.4 + sp * 2.2) + sp * 900) % 760) - 20;
      const y = 260 + sp * 900 + Math.sin(frame / 9 + i) * 14;
      const s = 2.5 + sp * 4;
      return <div key={i} style={{position: 'absolute', left: x, top: y, width: s * 2.6, height: s, borderRadius: '50%', background: `rgba(${tint},${0.25 + sp * 0.3})`}} />;
    })}
  </div>
);
// large-area light play — the demo's proven motion carrier for smooth
// plates: three broad drifting light pools (pulsing) + one slow
// rotating sweep band. Particles alone do NOT carry a beat (audit
// lesson, Ep16 run 1: seabed beats measured under the frozen gate).
const LightPlay = ({frame, tint = '150,215,245', top = 300}) => (
  <div style={{position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', zIndex: 2}}>
    {[0, 1, 2].map((i) => {
      const cx = 130 + i * 220 + Math.sin(frame / 23 + i * 2.2) * 52;
      const cy = top + 120 + i * 190 + Math.cos(frame / 29 + i * 1.6) * 36;
      const o = 0.16 + 0.13 * (0.5 + 0.5 * Math.sin(frame / 8 + i * 2.7));
      return <div key={i} style={{position: 'absolute', left: cx - 280, top: cy - 210, width: 560, height: 420, borderRadius: '50%', background: `radial-gradient(circle, rgba(${tint},0.5) 0%, rgba(${tint},0) 68%)`, opacity: o / 0.29}} />;
    })}
    <div style={{position: 'absolute', left: -160, top: 200, width: 1040, height: 900, background: `linear-gradient(100deg, rgba(${tint},0) 30%, rgba(${tint},0.16) 50%, rgba(${tint},0) 70%)`, transform: `rotate(${Math.sin(frame / 23) * 6}deg)`, transformOrigin: '50% 0%'}} />
  </div>
);
// light shafts slanting from the surface (seabed beats) — sway + breathe
const Shafts = ({frame}) => (
  <div style={{position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', zIndex: 2}}>
    <div style={{position: 'absolute', left: 60 + Math.sin(frame / 12) * 22, top: -40, width: 210, height: 760, background: 'linear-gradient(180deg, rgba(170,225,250,0.38) 0%, rgba(170,225,250,0) 88%)', clipPath: 'polygon(30% 0, 74% 0, 100% 100%, 0 100%)', opacity: 0.6 + 0.35 * Math.sin(frame / 7)}} />
    <div style={{position: 'absolute', left: 330 + Math.cos(frame / 10) * 20, top: -40, width: 150, height: 700, background: 'linear-gradient(180deg, rgba(170,225,250,0.32) 0%, rgba(170,225,250,0) 88%)', clipPath: 'polygon(30% 0, 74% 0, 100% 100%, 0 100%)', opacity: 0.55 + 0.35 * Math.cos(frame / 8)}} />
    <div style={{position: 'absolute', left: 480 + Math.sin(frame / 9 + 2) * 18, top: -40, width: 120, height: 640, background: 'linear-gradient(180deg, rgba(170,225,250,0.28) 0%, rgba(170,225,250,0) 88%)', clipPath: 'polygon(30% 0, 74% 0, 100% 100%, 0 100%)', opacity: 0.5 + 0.35 * Math.sin(frame / 6 + 1)}} />
  </div>
);
// an SVG gear: teeth as rotated rects around a spoked body. Styled to
// sit IN the painted plates (scene-integration pass): radial bronze
// gradient, dark offset shadow copy behind — never a flat sticker.
const Gear = ({cx, cy, r, teeth, angle, grad = 'bronzeGrad'}) => {
  const toothW = (2 * Math.PI * r / teeth) * 0.46;
  const body = (off, dark, op) => {
    const fill = dark ? 'rgba(15,9,3,0.55)' : `url(#${grad})`;
    const stroke = dark ? 'rgba(15,9,3,0.55)' : '#3a2a10';
    return (
      <g transform={`rotate(${angle} ${cx} ${cy})`} opacity={op}>
        {Array.from({length: teeth}).map((_, i) => (
          <rect key={i} x={cx - toothW / 2 + off} y={cy - r - r * 0.14 + off} width={toothW} height={r * 0.2} fill={fill} stroke={stroke} strokeWidth="1.2" transform={`rotate(${(360 / teeth) * i} ${cx + off} ${cy + off})`} />
        ))}
        {/* open ring body — the plate shows through between the spokes */}
        <circle cx={cx + off} cy={cy + off} r={r * 0.86} fill="none" stroke={fill} strokeWidth={r * 0.26} />
        <circle cx={cx + off} cy={cy + off} r={r * 0.86} fill="none" stroke={stroke} strokeWidth="2.5" opacity="0.7" />
        {[0, 72, 144, 216, 288].map((a) => (
          <rect key={a} x={cx - r * 0.075 + off} y={cy - r * 0.82 + off} width={r * 0.15} height={r * 0.68} fill={fill} stroke={stroke} strokeWidth="1.2" transform={`rotate(${a} ${cx + off} ${cy + off})`} />
        ))}
        {!dark && [0.3, 1.5, 2.9, 4.4].map((a, i) => (
          <ellipse key={i} cx={cx + Math.cos(a) * r * 0.6} cy={cy + Math.sin(a) * r * 0.6} rx={r * 0.16} ry={r * 0.09} fill="rgba(96,148,116,0.38)" transform={`rotate(${a * 40} ${cx + Math.cos(a) * r * 0.6} ${cy + Math.sin(a) * r * 0.6})`} />
        ))}
        <circle cx={cx + off} cy={cy + off} r={r * 0.17} fill={fill} stroke={stroke} strokeWidth="2.5" />
        <circle cx={cx + off} cy={cy + off} r={r * 0.06} fill="#241806" />
      </g>
    );
  };
  return (
    <>
      {body(7, true, 0.5)}
      {body(0, false, 0.97)}
    </>
  );
};
const GearDefs = () => (
  <defs>
    <radialGradient id="bronzeGrad" cx="38%" cy="34%" r="80%">
      <stop offset="0%" stopColor="#a37f3c" />
      <stop offset="55%" stopColor="#7d5f2a" />
      <stop offset="100%" stopColor="#4c3814" />
    </radialGradient>
    <radialGradient id="bronzeGrad2" cx="38%" cy="34%" r="80%">
      <stop offset="0%" stopColor="#96742f" />
      <stop offset="55%" stopColor="#6e5226" />
      <stop offset="100%" stopColor="#42300f" />
    </radialGradient>
  </defs>
);

// ---------- beat boundaries from sentence starts ----------
const BS = SB.map((s) => F(s[0])); // start frame of each sentence
const TOTAL = EP16_FRAMES;
const WG = wordAt('gears');       // S1 hook landing
const WSPLIT = wordAt('split');   // S3
const WCRANK = wordAt('crank-turn') ?? wordAt('crank'); // S5
const W365 = wordAt('365-day') ?? wordAt('365');        // S6
const WECL = wordAt('eclipses');  // S7
const WBOX = wordAt('shoebox');   // S8
const WMAN = wordAt('manual');    // S9
const WPLAN = wordAt('planetarium'); // S10

// ---------- B1 HOOK (S1): seabed, the lump, gear glint in the crack.
// Camera: scale 1.30 -> 1.15 at origin 50% 40% (B8 must END here).
const BeatB1 = ({frame}) => {
  const dur = BS[1];
  const glint = WG != null ? ramp(frame, F(WG) - 6, 10) : 0;
  const glintPulse = glint * (0.75 + 0.25 * Math.sin(frame / 4));
  return (
    <Stage frame={frame} dur={dur} from={1.30} to={1.15} origin="50% 40%"
      scene={<Bg src="bgimg-ep16/plate-seabed.jpg" />}>
      <Shafts frame={frame} />
      <CausticWeb frame={frame} />
      <LightPlay frame={frame} top={420} />
      <CurrentBands frame={frame} />
      {/* warm glint flaring inside the crack on 'gears' (plate coords
          ~ (452, 512): the painted gear in the lump's crack) */}
      <div style={{position: 'absolute', left: 452 - 90, top: 512 - 90, width: 180, height: 180, borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,190,90,0.85) 0%, rgba(255,150,50,0.25) 45%, rgba(255,150,50,0) 72%)', opacity: 0.25 + 0.75 * glintPulse, zIndex: 2, pointerEvents: 'none'}} />
      <Particles frame={frame} count={26} mode="snow" area={[30, 690, 150, 1150]} speed={1.0} />
      <Particles frame={frame} count={16} mode="bubbles" area={[380, 560, 700, 1200]} speed={1.6} />
      <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(120,200,230,0.08) 0%, rgba(0,0,0,0) 40%)', zIndex: 2, pointerEvents: 'none'}} />
    </Stage>
  );
};

// ---------- B2 FOUND + SPLIT (S2-S3): seabed wide, then the lump
// splits and we punch INTO the cross-section; camera dives down the
// gear stack at constant velocity for the rest of the beat.
const BeatB2 = ({frame}) => {
  const start = BS[1];
  const f = frame - start;
  const dur = BS[3] - start;
  const splitF = WSPLIT != null ? F(WSPLIT) - start : Math.round(dur * 0.55);
  const after = f - splitF;
  if (after < 0) {
    return (
      <Stage frame={f} dur={dur} from={1.02} to={1.18} origin="50% 44%"
        scene={<Bg src="bgimg-ep16/plate-seabed.jpg" />}>
        <Shafts frame={f} />
        <CausticWeb frame={f} />
        <LightPlay frame={f} top={420} />
        <CurrentBands frame={f} />
        <Particles frame={f} count={24} mode="snow" area={[30, 690, 150, 1150]} speed={1.0} />
        <Particles frame={f} count={14} mode="bubbles" area={[380, 560, 700, 1200]} speed={1.5} />
      </Stage>
    );
  }
  const diveDur = dur - splitF;
  const flash = Math.max(0, 1 - after / 9);
  return (
    <Stage frame={after} dur={Math.max(1, diveDur)} from={1.5} to={1.28} origin="50% 8%" panY={-215}
      scene={<Bg src="bgimg-ep16/plate-cross.jpg" />}>
      <Haze frame={after} cold={false} />
      <Particles frame={after} count={12} mode="snow" area={[60, 660, 200, 1150]} speed={0.5} />
      {/* split flash — the crust gives way */}
      <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(circle at 50% 42%, rgba(255,220,160,0.9) 0%, rgba(255,190,110,0.35) 45%, rgba(0,0,0,0) 75%)', opacity: flash, zIndex: 4, pointerEvents: 'none'}} />
      <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(255,160,70,0.10) 0%, rgba(255,160,70,0) 45%)', zIndex: 2, pointerEvents: 'none'}} />
    </Stage>
  );
};

// ---------- B3 MECHANISM (S4-S5): macro gears. SVG gear pair rotates
// IN the scene plane over the painted gears; on 'crank-turn' the train
// speeds up and the crank (right edge) turns one full revolution.
const BeatB3 = ({frame}) => {
  const start = BS[3];
  const f = frame - start;
  const dur = BS[5] - start;
  const crankF = WCRANK != null ? F(WCRANK) - start : Math.round(dur * 0.55);
  const speed = 0.55 + 1.5 * ramp(f, crankF, 26); // deg/frame of gear A
  // integrate speed deterministically: angle = base + ramp-shaped growth
  const t1 = Math.min(f, crankF + 26);
  const rampFrames = Math.max(0, t1 - crankF);
  const angleA = 0.55 * f + (rampFrames > 0 ? 1.5 * (rampFrames * rampFrames) / (2 * 26) + 1.5 * Math.max(0, f - crankF - 26) : 0);
  const angleB = -angleA * (150 / 105) + 9; // meshing ratio + phase
  const crankAngle = 360 * ramp(f, crankF, 30);
  return (
    <Stage frame={f} dur={dur} from={1.16} to={1.32} origin="44% 44%" panX={-34}
      scene={(
        <>
          <Bg src="bgimg-ep16/plate-gears.jpg" />
          <svg width="720" height="1280" viewBox="0 0 720 1280" style={{position: 'absolute', left: 0, top: 0}}>
            <GearDefs />
            <Gear cx={255} cy={560} r={138} teeth={24} angle={angleA} />
            <Gear cx={255 + 138 + 96} cy={560 + 118} r={96} teeth={17} angle={angleB} grad="bronzeGrad2" />
            <Gear cx={150} cy={330} r={58} teeth={13} angle={-angleA * (138 / 58) + 20} grad="bronzeGrad2" />
          </svg>
          {/* the crank, right side — turns on 'crank-turn' */}
          <svg width="720" height="1280" viewBox="0 0 720 1280" style={{position: 'absolute', left: 0, top: 0}}>
            <g transform={`rotate(${crankAngle} 548 902)`}>
              <line x1="548" y1="902" x2="548" y2="836" stroke="#caa050" strokeWidth="12" strokeLinecap="round" />
              <line x1="548" y1="836" x2="590" y2="836" stroke="#caa050" strokeWidth="12" strokeLinecap="round" />
              <circle cx="598" cy="836" r="12" fill="#3a2a10" stroke="#caa050" strokeWidth="4" />
            </g>
            <circle cx="548" cy="902" r="16" fill="#2c1e0a" stroke="#caa050" strokeWidth="5" />
          </svg>
        </>
      )}>
      <Haze frame={f} cold={false} />
      <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(255,160,70,0.07) 0%, rgba(0,0,0,0) 50%, rgba(4,10,8,0.35) 100%)', zIndex: 2, pointerEvents: 'none'}} />
    </Stage>
  );
};

// ---------- B4 FRONT DIAL (S6): pointers' world. A rotating dashed
// ring + a light sweep travel the rings; the moon ball (painted,
// lower-left on the plate) gets a glow pulse; chip on '365-day'.
const BeatB4 = ({frame}) => {
  const start = BS[5];
  const f = frame - start;
  const dur = BS[6] - start;
  const chipF = W365 != null ? F(W365) - start : 30;
  return (
    <Stage frame={f} dur={dur} from={1.10} to={1.26} origin="50% 44%"
      scene={(
        <>
          <Bg src="bgimg-ep16/plate-dial.jpg" />
          <svg width="720" height="1280" viewBox="0 0 720 1280" style={{position: 'absolute', left: 0, top: 0}}>
            <circle cx="360" cy="565" r="252" fill="none" stroke="rgba(255,215,120,0.5)" strokeWidth="3" strokeDasharray="26 18" transform={`rotate(${f * 0.55} 360 565)`} />
            <circle cx="360" cy="565" r="178" fill="none" stroke="rgba(255,235,190,0.35)" strokeWidth="2.5" strokeDasharray="10 14" transform={`rotate(${-f * 0.8} 360 565)`} />
          </svg>
          {/* light sweep travelling the rings */}
          <div style={{position: 'absolute', left: 360 - 300, top: 565 - 300, width: 600, height: 600, borderRadius: '50%', background: `conic-gradient(from ${f * 1.4}deg, rgba(255,220,150,0.20) 0deg, rgba(255,220,150,0) 70deg, rgba(255,220,150,0) 360deg)`, pointerEvents: 'none'}} />
          {/* moon-ball glow (painted ball sits ~ (255, 800) on the plate) */}
          <div style={{position: 'absolute', left: 255 - 62, top: 800 - 62, width: 124, height: 124, borderRadius: '50%', background: 'radial-gradient(circle, rgba(235,240,255,0.55) 0%, rgba(200,215,255,0) 68%)', opacity: 0.35 + 0.4 * Math.abs(Math.sin(f / 12)), pointerEvents: 'none'}} />
        </>
      )}>
      <Chip frame={f} f={chipF} left={398} top={150}>365-DAY CALENDAR</Chip>
      <Haze frame={f} cold={false} />
    </Stage>
  );
};

// ---------- B5 BACK DIAL (S7): the eclipse spiral. A follower dot
// travels the painted spiral (scene plane); glyph cells light in
// sequence; a moon-shadow disc sweeps across on 'eclipses'.
const BeatB5 = ({frame}) => {
  const start = BS[6];
  const f = frame - start;
  const dur = BS[7] - start;
  const chipF = 26;
  const eclF = WECL != null ? F(WECL) - start : Math.round(dur * 0.6);
  // Archimedean spiral matched to the plate (centre ~(362,585), r 30->248)
  const prog = Math.min(1, f / (dur * 0.92));
  const th = prog * Math.PI * 2 * 4.6;
  const rr = 30 + (248 - 30) * prog;
  const dotX = 362 + rr * Math.cos(th - Math.PI / 2);
  const dotY = 585 + rr * Math.sin(th - Math.PI / 2);
  const shadow = ramp(f, eclF - 8, 16) - ramp(f, eclF + 34, 22);
  return (
    <Stage frame={f} dur={dur} from={1.06} to={1.30} origin="50% 46%"
      scene={(
        <>
          <Bg src="bgimg-ep16/plate-spiral.jpg" />
          <svg width="720" height="1280" viewBox="0 0 720 1280" style={{position: 'absolute', left: 0, top: 0}}>
            {/* glyph cells lighting in sequence along the spiral */}
            {[0.18, 0.34, 0.5, 0.66, 0.82].map((p, i) => {
              const t2 = p * Math.PI * 2 * 4.6;
              const r2 = 30 + (248 - 30) * p;
              const x = 362 + r2 * Math.cos(t2 - Math.PI / 2);
              const y = 585 + r2 * Math.sin(t2 - Math.PI / 2);
              const on = ramp(f, Math.round(p * dur * 0.92), 8);
              return <circle key={i} cx={x} cy={y} r={15} fill="rgba(255,205,95,0.85)" opacity={on * 0.85} style={{filter: 'blur(2px)'}} />;
            })}
            <circle cx={dotX} cy={dotY} r={11} fill="#ffe9b0" stroke="#8a652c" strokeWidth="3" />
          </svg>
          {/* the moon's shadow sweeping over the dial on 'eclipses' */}
          <div style={{position: 'absolute', left: -160 + shadow * 480, top: 240, width: 560, height: 760, borderRadius: '50%', background: 'radial-gradient(circle, rgba(2,6,12,0.88) 0%, rgba(2,6,12,0.55) 55%, rgba(2,6,12,0) 74%)', pointerEvents: 'none'}} />
        </>
      )}>
      <Chip frame={f} f={chipF} left={424} top={168}>223 MONTHS</Chip>
      <LightPlay frame={f} tint="255,190,110" top={200} />
      <Haze frame={f} cold={false} />
    </Stage>
  );
};

// ---------- B6 SCALE (S8): pull-back — device vs shoebox on the dark
// table; dashed comparison bracket draws over both on 'shoebox'.
const BeatB6 = ({frame}) => {
  const start = BS[7];
  const f = frame - start;
  const dur = BS[8] - start;
  // WBOX lands at the beat cut (tokens put "shoebox." at 38.9s = BS[8]),
  // so the unclamped trigger never fired: the chip never appeared and the
  // bracket only drew ~57%. Clamp so both finish well before the cut.
  const boxF = Math.min(WBOX != null ? F(WBOX) - start : Math.round(dur * 0.5), dur - 36);
  const bracket = ramp(f, boxF - 14, 22);
  return (
    <Stage frame={f} dur={dur} from={1.55} to={1.04} origin="46% 66%"
      scene={<Bg src="bgimg-ep16/plate-scale.jpg" />}>
      <svg width="720" height="1280" viewBox="0 0 720 1280" style={{position: 'absolute', left: 0, top: 0, zIndex: 5}}>
        <line x1="40" y1={838} x2={40 + 660 * bracket} y2={838} stroke="#ffd76a" strokeWidth="4" strokeDasharray="12 9" opacity={bracket} />
        <line x1="40" y1={822} x2="40" y2={854} stroke="#ffd76a" strokeWidth="4" opacity={bracket} />
        <line x1="700" y1={822} x2="700" y2={854} stroke="#ffd76a" strokeWidth="4" opacity={bracket} />
      </svg>
      <Chip frame={f} f={boxF} left={452} top={726} color="#ffd76a">SHOEBOX-SIZED</Chip>
      <LightPlay frame={f} tint="255,180,100" top={520} />
      <Haze frame={f} cold={false} />
      <Particles frame={f} count={16} mode="snow" area={[60, 660, 200, 900]} speed={0.8} />
    </Stage>
  );
};

// ---------- B7 SCANS (S9): X-ray plate; inscription rows light one
// by one; a scan band sweeps down once. Cold blue grade.
const BeatB7 = ({frame}) => {
  const start = BS[8];
  const f = frame - start;
  const dur = BS[9] - start;
  const band = (f % Math.ceil(dur / 2)) / (dur / 2); // two constant-speed passes, never parks
  return (
    <Stage frame={f} dur={dur} from={1.08} to={1.22} origin="50% 44%" ease={(t) => t}
      scene={(
        <>
          <Bg src="bgimg-ep16/plate-xray.jpg" />
          {/* inscription rows lighting sequentially (right plate zone) */}
          <svg width="720" height="1280" viewBox="0 0 720 1280" style={{position: 'absolute', left: 0, top: 0}}>
            {[0, 1, 2, 3, 4, 5].map((i) => {
              const on = ramp(f, 10 + i * Math.max(6, (dur - 30) / 6), 9);
              return <rect key={i} x={508} y={452 + i * 47} width={86 - (i % 3) * 14} height={15} rx={4} fill="rgba(160,235,255,0.95)" opacity={on * 0.9} style={{filter: 'blur(1px)'}} />;
            })}
          </svg>
          {/* scan band — two passes per beat so the plate never rests */}
          <div style={{position: 'absolute', left: 0, top: -120 + band * 1420, width: 720, height: 130, background: 'linear-gradient(180deg, rgba(140,225,255,0) 0%, rgba(140,225,255,0.28) 55%, rgba(190,245,255,0.5) 100%)', pointerEvents: 'none'}} />
          {/* breathing core glow at the gear heart — the scan never rests */}
          <div style={{position: 'absolute', left: 360 - 190, top: 585 - 190, width: 380, height: 380, borderRadius: '50%', background: 'radial-gradient(circle, rgba(150,225,255,0.5) 0%, rgba(120,200,255,0) 65%)', opacity: 0.45 + 0.4 * Math.abs(Math.sin(f / 7)), pointerEvents: 'none'}} />
        </>
      )}>
      <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(40,110,190,0.10) 0%, rgba(0,0,0,0) 45%, rgba(2,8,20,0.4) 100%)', zIndex: 2, pointerEvents: 'none'}} />
      <Particles frame={f} count={18} mode="snow" area={[60, 660, 200, 1100]} speed={0.9} />
    </Stage>
  );
};

// ---------- B8 PAYOFF + QUESTION (S10-S12): back on the seabed. The
// lump glows warm once on 'planetarium'; the camera travels OUT to
// frame 1's exact opening framing (scale 1.30, origin 50% 40%).
const BeatB8 = ({frame}) => {
  const start = BS[9];
  const f = frame - start;
  const dur = TOTAL - start;
  const planF = WPLAN != null ? F(WPLAN) - start : 40;
  const glow = ramp(f, planF - 4, 16) - ramp(f, planF + 44, 30) * 0.8;
  return (
    <Stage frame={f} dur={dur} from={1.13} to={1.30} origin="50% 40%" ease={(t) => t}
      scene={<Bg src="bgimg-ep16/plate-seabed.jpg" />}>
      <Shafts frame={f} />
      <CausticWeb frame={f} />
      <LightPlay frame={f} top={420} />
      <CurrentBands frame={f} />
      <div style={{position: 'absolute', left: 452 - 150, top: 512 - 150, width: 300, height: 300, borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,180,80,0.8) 0%, rgba(255,150,50,0.22) 48%, rgba(255,150,50,0) 74%)', opacity: Math.max(0, glow) * (0.8 + 0.2 * Math.sin(f / 5)), zIndex: 2, pointerEvents: 'none'}} />
      <Particles frame={f} count={26} mode="snow" area={[30, 690, 150, 1150]} speed={1.0} />
      <Particles frame={f} count={16} mode="bubbles" area={[380, 560, 700, 1200]} speed={1.6} />
      <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(120,200,230,0.08) 0%, rgba(0,0,0,0) 40%)', zIndex: 2, pointerEvents: 'none'}} />
    </Stage>
  );
};

// ---------- captions: ONE system (Ricky 2026-12-05 final spec) —
// copied verbatim from Iceberg.jsx: Montserrat ExtraBold 34px, dark
// smoked pill rgba(28,28,32,0.58), luminance frost on the spoken word,
// upcoming words 82% white, pop spring, no outline.
const normWord = (s) => s.toLowerCase().replace(/[^a-z0-9']/g, '');
const DISPLAY_WORDS = (() => {
  const disp = [];
  TOKENS.chunks.forEach((c, ci) => {
    c.text.split(' ').forEach((w) => disp.push({text: w, chunk: ci, start: 0, end: 0}));
  });
  const ww = TOKENS.words;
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

export const Antikythera = () => {
  const frame = useCurrentFrame();
  let beat = null;
  if (frame < BS[1]) beat = <BeatB1 frame={frame} />;
  else if (frame < BS[3]) beat = <BeatB2 frame={frame} />;
  else if (frame < BS[5]) beat = <BeatB3 frame={frame} />;
  else if (frame < BS[6]) beat = <BeatB4 frame={frame} />;
  else if (frame < BS[7]) beat = <BeatB5 frame={frame} />;
  else if (frame < BS[8]) beat = <BeatB6 frame={frame} />;
  else if (frame < BS[9]) beat = <BeatB7 frame={frame} />;
  else beat = <BeatB8 frame={frame} />;
  return (
    <AbsoluteFill style={{backgroundColor: '#000'}}>
      <style>{`@font-face { font-family: 'Montserrat'; src: url(${FONT_URL}) format('truetype'); font-weight: 800; font-style: normal; font-display: swap; }`}</style>
      <div style={{position: 'absolute', width: 720, height: 1280, transform: 'scale(1.5)', transformOrigin: 'top left'}}>
        {beat}
        <Grain frame={frame} />
        <Captions />
      </div>
      <Audio src={staticFile('voice-ep16/mix-final.wav')} volume={1} />
    </AbsoluteFill>
  );
};
