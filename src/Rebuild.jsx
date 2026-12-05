import React from 'react';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame, interpolate, spring, Easing} from 'remotion';
import {PersonV2} from './PersonV2';
import TOKENS from './tokens-rebuild.json';

// EP15 OPENING REBUILD — proof demo for the 2026-12-05 quality audit.
// Same opening lines (sentences 1-4), rebuilt to the fixed standard:
// one HERO ACTION per beat, per-take VO, word-anchored accents (premix
// public/voice-rebuild/mix.wav), full scene-integration pass, and NEW
// rich plates (bgimg-rebuild/) instead of the original flat plates.
//
// LIGHTING PASSPORTS (sampled from the plates with PIL before staging):
//  plate-station: key = the bulb itself, amber #ffb45e at stage (323,318),
//    cone falling down-centre; ambient deep teal #101c22; shadows pool
//    below objects; foreground hose silhouettes near-black.
//  plate-socket: pre-snap key = oil lantern #ff9d4d from lower-right
//    (out of frame), fill = moon #7fa8c9 upper-left window; post-snap
//    key = the installed bulb #ffd76a at stage (395,485); cast shadows
//    fall lower-left from both sources.
//  plate-journal (FIELD JOURNAL scene card): key = lantern #ffb45e
//    upper-right (590,90); page parchment mid-tone; route corridor
//    follows the painted river.
// Stage is 720x1280, scaled 1.5 -> 1080x1920 (same convention as Video.jsx).
export const REBUILD_FRAMES = 540;
const FONT = "'Montserrat', Arial, Helvetica, sans-serif";
const FONT_URL = staticFile('fonts/Montserrat-ExtraBold.ttf');
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'};
const easeInOut = Easing.inOut(Easing.cubic);
const easeOut = Easing.out(Easing.cubic);
const pop = (frame, start, damping = 11) => spring({frame: frame - start, fps: 30, config: {damping, stiffness: 170, mass: 0.7}});
const ramp = (frame, at, len = 12) => {
  const t = Math.min(1, Math.max(0, (frame - at) / len));
  return t * t * (3 - 2 * t);
};
const hexA = (hex, a) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${(n >> 0) & 255},${a})`;
};
const Bg = ({src}) => (
  <img src={staticFile(src)} alt="" style={{position: 'absolute', left: 0, top: 0, width: 720, height: 1280, objectFit: 'cover'}} />
);
// Camera moves at CONSTANT velocity (linear): easeInOut endpoints were
// the recurring cause of sub-gate motion windows in the audit — a camera
// that decelerates into a hold reads as a frozen frame. Actions ease;
// cameras drift.
const camT = (frame, dur, from, to, panX = 0, panY = 0, depth = 1) => {
  const s = interpolate(frame, [0, dur], [1 + (from - 1) * depth, 1 + (to - 1) * depth], clamp);
  const tx = interpolate(frame, [0, dur], [0, panX * depth], clamp);
  const ty = interpolate(frame, [0, dur], [0, panY * depth], clamp);
  return `scale(${s}) translate(${tx}px, ${ty}px)`;
};
const Stage = ({frame, dur, from, to, origin, panX = 0, panY = 0, scene, fg, children}) => (
  <AbsoluteFill style={{overflow: 'hidden', backgroundColor: '#0a141a'}}>
    <div style={{position: 'absolute', inset: 0, transform: camT(frame, dur, from, to, panX, panY, 1), transformOrigin: origin}}>{scene}</div>
    <div style={{position: 'absolute', inset: 0, transform: camT(frame, dur, from, to, panX, panY, 0.55), transformOrigin: origin}}>{children}</div>
    {fg && <div style={{position: 'absolute', inset: 0, transform: camT(frame, dur, from, to, panX, panY, 0.3), transformOrigin: origin, pointerEvents: 'none'}}>{fg}</div>}
  </AbsoluteFill>
);
// dust motes — bigger and brighter inside the light cone (fix: FX must READ)
const Motes = ({frame, count = 12, cx = 360, cy = 300, spread = 300, bright = 1}) => (
  <div style={{position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', zIndex: 3}}>
    {Array.from({length: count}).map((_, i) => {
      const x = cx + ((i * 173) % spread) - spread / 2 + Math.sin(frame / 22 + i * 1.7) * 16;
      const y = cy + ((i * 241) % 700) - 100 + ((frame * (0.35 + (i % 3) * 0.12) + i * 97) % 700);
      const o = (0.25 + 0.55 * Math.abs(Math.sin(frame / 15 + i * 2.9))) * bright;
      const r = 3 + (i % 3) * 1.6;
      return <div key={i} style={{position: 'absolute', left: x, top: y % 1150, width: r, height: r, borderRadius: '50%', background: hexA('#ffd76a', 0.95), boxShadow: '0 0 9px rgba(255,215,106,0.9)', opacity: o}} />;
    })}
  </div>
);
const Chip = ({frame, f, children, left = 40, top = 116, color = '#ffd76a', border = '#c9a227'}) => {
  const p = pop(frame, f, 12);
  if (p <= 0) return null;
  return (
    <div style={{position: 'absolute', left, top, zIndex: 6, background: 'rgba(8,26,40,0.93)', color, fontFamily: FONT, fontWeight: 800, fontSize: 25, padding: '9px 17px', borderRadius: 10, border: `2px solid ${border}`, opacity: Math.min(1, p), transform: `scale(${0.6 + 0.4 * p})`, whiteSpace: 'nowrap'}}>{children}</div>
  );
};


// atmosphere carrier — two oversized soft gradients drifting against
// each other; guarantees genuine pixel motion in dark/held windows
// (audit fix #3: no beat may rest on a held frame).
const Haze = ({frame, warm = '#ffb45e'}) => (
  <div style={{position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', zIndex: 2}}>
    <div style={{position: 'absolute', left: -200 + Math.sin(frame / 47) * 46, top: -260 + Math.cos(frame / 59) * 30, width: 900, height: 700, borderRadius: '50%', background: `radial-gradient(circle, ${hexA(warm, 0.16)} 0%, rgba(0,0,0,0) 70%)`}} />
    <div style={{position: 'absolute', right: -240 + Math.cos(frame / 53) * 52, bottom: -300 + Math.sin(frame / 41) * 34, width: 950, height: 760, borderRadius: '50%', background: 'radial-gradient(circle, rgba(127,168,201,0.13) 0%, rgba(0,0,0,0) 70%)'}} />
  </div>
);

// ---------- BEAT A (f0-104): the light SWITCHES ON — hero action = flare.
// Bulb at stage (360,165) in plate-station (passport). Filament sparks
// f0-10, main flare ramps f28-48 peaking on the word "burning" (f38),
// hook text pops on the word "1901" (f54). No channel sting anywhere.
const BeatA = ({frame}) => {
  const spark = frame < 10 ? (0.25 + 0.5 * Math.abs(Math.sin(frame * 2.7))) : 0;
  const flare = ramp(frame, 18, 30); // filament warms from f18, full by f48
  const settle = 0.62 + 0.38 * flare;
  const glowR = 90 + 300 * flare + spark * 150;
  const glowO = Math.max(spark, 0.18 + 0.75 * flare) * (frame < 10 ? 1 : settle / settle);
  const hookP = pop(frame, 54, 10);
  return (
    <Stage frame={frame} dur={104} from={1.68} to={1.33} origin="45% 25%"
      scene={<Bg src="bgimg-rebuild/plate-station.jpg" />}>
      {/* volumetric cone brightening with the flare */}
      <div style={{position: 'absolute', left: 323 - 330, top: 300, width: 660, height: 900, background: 'linear-gradient(180deg, rgba(255,190,90,0.34) 0%, rgba(255,190,90,0.05) 75%, rgba(255,190,90,0) 100%)', clipPath: 'polygon(44% 0, 56% 0, 92% 100%, 8% 100%)', opacity: 0.25 + 0.75 * flare + (frame < 22 ? spark * 0.38 : 0), zIndex: 2, pointerEvents: 'none'}} />
      <div style={{position: 'absolute', left: 323 - glowR, top: 318 - glowR, width: glowR * 2, height: glowR * 2, borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,215,130,0.85) 0%, rgba(255,180,80,0.28) 42%, rgba(255,180,80,0) 70%)', opacity: Math.min(1, glowO), zIndex: 2, pointerEvents: 'none'}} />
      <Haze frame={frame} />
      <Motes frame={frame} count={16} cx={323} cy={430} spread={340} bright={0.55 + 0.45 * flare} />
      {/* dark vignette that LIFTS as the light comes on */}
      <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(circle at 45% 25%, rgba(0,0,0,0) 30%, rgba(2,6,10,0.88) 100%)', opacity: 1 - 0.45 * flare - (frame < 22 ? spark * 0.20 : 0), zIndex: 4, pointerEvents: 'none'}} />
      {hookP > 0 && (
        <div style={{position: 'absolute', top: 96, width: '100%', textAlign: 'center', fontFamily: FONT, zIndex: 5, opacity: Math.min(1, hookP), transform: `scale(${0.6 + 0.4 * hookP})`}}>
          <div style={{fontSize: 44, fontWeight: 800, textShadow: '3px 3px 0 #000', color: '#fff'}}>SINCE 1901.</div>
          <div style={{fontSize: 44, fontWeight: 800, color: '#ffd76a', textShadow: '3px 3px 0 #000', marginTop: 4}}>STILL ON.</div>
        </div>
      )}
    </Stage>
  );
};

// ---------- BEAT B (f105-246): the years SLAM past — counter as an EVENT.
// Years tick 1901->2025 across f112-158 (accelerating ease), LOCK at f160
// (overshoot + ring + chime in mix), then a FAST pull-out reveal
// f165-240 (scale 1.32->1.00) with foreground parallax + dust burst.
const BeatB = ({frame}) => {
  const t = Math.min(1, Math.max(0, (frame - 108) / 50));
  const year = Math.round(1901 + 124 * Math.pow(t, 1.6));
  const lockP = pop(frame, 160, 9);
  const ringR = 60 + 130 * ramp(frame, 160, 26);
  const ringO = frame >= 160 ? (1 - ramp(frame, 160, 26)) * 0.85 : 0;
  const localDur = 142;
  return (
    <Stage frame={frame - 105} dur={localDur} from={1.33} to={1.0} origin="50% 30%"
      scene={(
        <>
          <Bg src="bgimg-rebuild/plate-station.jpg" />
          {/* glow + lock ring live in the SCENE plane so they track the
              painted bulb exactly (children plane parallax detached them) */}
          <div style={{position: 'absolute', left: 323 - 300, top: 318 - 300, width: 600, height: 600, borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,205,110,0.5) 0%, rgba(255,180,80,0) 65%)', opacity: 0.55 + 0.2 * Math.sin(frame / 9), pointerEvents: 'none'}} />
          {ringO > 0 && (
            <div style={{position: 'absolute', left: 323 - ringR, top: 318 - ringR, width: ringR * 2, height: ringR * 2, borderRadius: '50%', border: '4px solid rgba(255,215,106,0.9)', opacity: ringO, pointerEvents: 'none'}} />
          )}
        </>
      )}
      fg={(
        <>
          {/* foreground hose silhouettes — near-black blobs, parallax plane */}
          <div style={{position: 'absolute', left: -60, bottom: -70, width: 420, height: 190, borderRadius: '50%', background: 'rgba(3,7,10,0.92)'}} />
          <div style={{position: 'absolute', right: -80, bottom: -90, width: 460, height: 210, borderRadius: '50%', background: 'rgba(3,7,10,0.94)'}} />
          <div style={{position: 'absolute', left: 190, bottom: -110, width: 380, height: 170, borderRadius: '50%', background: 'rgba(3,7,10,0.9)'}} />
        </>
      )}>
      <Haze frame={frame} />
      <Motes frame={frame} count={14} cx={323} cy={440} spread={380} bright={frame < 130 ? 1.7 - (frame - 105) * 0.03 : 0.9} />
      <div style={{position: 'absolute', top: 620, width: '100%', textAlign: 'center', fontFamily: FONT, zIndex: 5}}>
        <div style={{fontSize: 21, fontWeight: 800, color: '#aee2ff', letterSpacing: 5, textShadow: '2px 2px 0 #000'}}>THE YEARS TICK BY</div>
        <div style={{fontSize: 96, fontWeight: 800, color: '#ffd76a', textShadow: '4px 4px 0 #000', marginTop: 2, transform: `scale(${frame >= 160 ? 0.82 + 0.18 * Math.min(1, lockP) : 1})`}}>{frame < 108 ? 1901 : year}</div>
        {frame >= 160 && (
          <div style={{fontSize: 30, fontWeight: 800, color: '#fff', textShadow: '3px 3px 0 #000', marginTop: 6, opacity: Math.min(1, lockP), transform: `scale(${0.6 + 0.4 * lockP})`}}>124 YEARS</div>
        )}
      </div>
    </Stage>
  );
};

// ---------- BEAT C (f247-360): a man HANGS the bulb — anticipation,
// reach, TWIST (bulb rotates +-16deg x3), SNAP-ON at "Livermore" (f304).
// Vector actor ON the plate's painted ladder; cast shadow lower-left
// (passport), rim from the active key (lantern pre-snap, bulb post).
const BeatC = ({frame}) => {
  const f = frame - 247;
  const squash = f < 21 ? ramp(f, 6, 15) * 0.55 : (1 - ramp(f, 21, 10)) * 0.55;
  const reach = pop(f, 21, 14); // gestureAmt with overshoot (spring)
  const twist = (f >= 41 && f < 57 ? Math.sin((f - 41) / 16 * Math.PI * 3) * 16 : 0) + (f >= 57 ? Math.sin((f - 57) / 30) * 1.6 * Math.exp(-(f - 57) / 90) : 0);
  const snap = f >= 57;
  const flash = snap ? Math.max(0, 1 - (f - 57) / 4) : 0;
  const bloom = ramp(f, 57, 14);
  const exStops = [[0, 'neutral'], [63, 'wow']];
  let expr = 'neutral', prevExpr = 'neutral', exprT = 1;
  for (let i = 1; i < exStops.length; i++) {
    if (f >= exStops[i][0]) { prevExpr = exStops[i - 1][1]; expr = exStops[i][1]; exprT = ramp(f, exStops[i][0], 12); }
  }
  const rim = snap
    ? 'drop-shadow(-3px -2px 7px rgba(255,215,106,0.55))'
    : 'drop-shadow(3px 0 7px rgba(255,157,77,0.5))';
  return (
    <Stage frame={f} dur={113} from={1.04} to={1.30} origin="45% 38%"
      scene={<Bg src="bgimg-rebuild/plate-socket.jpg" />}>
      <Haze frame={f} />
      {/* lantern glow lower-right (pre-snap key), breathes +-20% */}
      <div style={{position: 'absolute', right: -140, bottom: -120, width: 560, height: 560, borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,157,77,0.5) 0%, rgba(255,157,77,0) 70%)', opacity: snap ? 0.35 : 0.55 + 0.22 * Math.sin(f / 7), zIndex: 2, pointerEvents: 'none'}} />
      {/* cast shadow of man+ladder on the wall, lower-left of the key */}
      <div style={{position: 'absolute', left: 120, top: 740, width: 320, height: 450, background: 'rgba(2,6,10,0.48)', borderRadius: '50%', transform: 'rotate(20deg)', filter: 'blur(7px)', zIndex: 2, pointerEvents: 'none'}} />
      {/* ambient-occlusion blob directly behind the actor — seats him
          against the wall instead of floating in front of it */}
      <div style={{position: 'absolute', left: 185, top: 350, width: 300, height: 570, background: 'rgba(2,6,10,0.34)', borderRadius: '50%', filter: 'blur(10px)', zIndex: 2, pointerEvents: 'none'}} />
      {/* contact shadow under his boots on the rung */}
      <div style={{position: 'absolute', left: 235, top: 898, width: 200, height: 20, borderRadius: '50%', background: 'rgba(0,0,0,0.62)', zIndex: 2, pointerEvents: 'none'}} />
      {/* the actor, wrapped in the key's rim light */}
      <div style={{position: 'absolute', left: 0, top: 0, zIndex: 3, filter: rim}}>
        <PersonV2 x={200} y={355} s={2.2} frame={f} mode="stand"
          jacket="#1f3a5f" pants="#22303a" skin="#e8b98a" hair="#3a2a1c"
          hairStyle="cap" cap="#c9a227"
          gesture="holdUp" gestureAmt={Math.max(0, Math.min(1.15, reach))}
          squash={squash} expr={expr} prevExpr={prevExpr} exprT={exprT} lookAt={snap ? -0.4 + 0.15 * Math.sin((f - 57) / 25) : -0.4} />
      </div>
      {/* warm light wash over the foreground plane after snap-on */}
      {snap && (
        <div style={{position: 'absolute', left: 395 - 420, top: 485 - 420, width: 840, height: 840, borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,205,110,0.34) 0%, rgba(255,205,110,0) 62%)', opacity: bloom * (0.85 + 0.15 * Math.sin((f - 57) / 9)), zIndex: 4, pointerEvents: 'none'}} />
      )}
      {/* the bulb he is screwing in — drawn glass only, seated in the
          plate's OWN painted brass socket at stage (395,455); the group
          rotates around the socket axis during the twist */}
      <div style={{position: 'absolute', left: 395, top: 455, zIndex: 5, transform: `rotate(${twist}deg)`, transformOrigin: '0px 0px'}}>
        <svg width="64" height="76" viewBox="0 0 64 76" style={{position: 'absolute', left: -32, top: -2, overflow: 'visible'}}>
          <ellipse cx="32" cy="38" rx="24" ry="30" fill={snap ? '#ffe9a8' : '#9aa4a8'} stroke={snap ? '#ffb300' : '#5a6a76'} strokeWidth="3" />
          <path d="M23 28 Q32 16 41 28 Q32 44 23 28 Z" fill="none" stroke={snap ? '#ff9d00' : '#4a545a'} strokeWidth="3" />
        </svg>
      </div>
      {/* bulb glow after snap */}
      {snap && (
        <div style={{position: 'absolute', left: 395 - 300 * bloom - 40, top: 485 - 300 * bloom - 40, width: (300 * bloom + 40) * 2, height: (300 * bloom + 40) * 2, borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,215,130,0.8) 0%, rgba(255,180,80,0) 65%)', opacity: 0.92 + 0.08 * Math.sin((f - 57) / 6), zIndex: 4, pointerEvents: 'none'}} />
      )}
      {/* spark burst on the snap frame */}
      {snap && f < 72 && Array.from({length: 14}).map((_, i) => {
        const ang = (i / 14) * Math.PI * 2 + 0.3;
        const d = 30 + (f - 57) * 9 * (0.6 + ((i * 37) % 10) / 14);
        const o = Math.max(0, 1 - (f - 57) / 15);
        return <div key={i} style={{position: 'absolute', left: 395 + Math.cos(ang) * d - 3, top: 485 + Math.sin(ang) * d - 3, width: 6, height: 6, borderRadius: '50%', background: '#ffd76a', boxShadow: '0 0 8px #ffb300', opacity: o, zIndex: 6, pointerEvents: 'none'}} />;
      })}
      {flash > 0 && <div style={{position: 'absolute', inset: 0, background: '#fff3c4', opacity: flash * 0.26, zIndex: 7, pointerEvents: 'none'}} />}
      <Motes frame={f} count={8} cx={300} cy={500} spread={380} bright={0.5 + 0.5 * bloom} />
      <Chip frame={f} f={71} left={40} top={116}>LIVERMORE, CALIFORNIA — 1901</Chip>
    </Stage>
  );
};

// ---------- BEAT D (f361-539): the journey across the FIELD JOURNAL.
// A LARGE glowing bulb travels the painted route; trail draws behind it;
// four year stamps POP at the houses (f365/387/424/438, ping-anchored);
// tail holds with a glow pulse + ring at f500 (shimmer in mix).
const ROUTE = [[221, 315], [395, 408], [448, 469], [179, 659]];
const ARRIVE = [361, 382, 424, 438];
const STAMPS = [
  {year: '1901', x: 221, y: 315, f: 365},
  {year: '1906', x: 395, y: 408, f: 387},
  {year: '1937', x: 448, y: 469, f: 424},
  {year: '1976', x: 179, y: 659, f: 438},
];
const routePos = (frame) => {
  if (frame <= ARRIVE[0]) return ROUTE[0];
  for (let i = 1; i < ROUTE.length; i++) {
    if (frame <= ARRIVE[i]) {
      const t = (frame - ARRIVE[i - 1]) / (ARRIVE[i] - ARRIVE[i - 1]);
      const e = t * t * (3 - 2 * t);
      return [ROUTE[i - 1][0] + (ROUTE[i][0] - ROUTE[i - 1][0]) * e,
              ROUTE[i - 1][1] + (ROUTE[i][1] - ROUTE[i - 1][1]) * e];
    }
  }
  return ROUTE[ROUTE.length - 1];
};
const BeatD = ({frame}) => {
  const f = frame - 361;
  const [bx, by] = routePos(frame);
  const trailPts = [];
  for (let fr = 361; fr <= Math.min(frame, 438); fr += 3) trailPts.push(routePos(fr));
  const trail = trailPts.map((p) => p.join(',')).join(' ');
  const pulse = frame >= 474 ? 1 + 0.09 * Math.sin((frame - 474) / 5) : 1;
  const ringR = 26 + 90 * ramp(frame, 500, 30);
  const ringO = frame >= 500 ? (1 - ramp(frame, 500, 30)) * 0.8 : 0;
  return (
    <Stage frame={f} dur={179} from={1.04} to={1.24} origin="50% 55%"
      scene={<Bg src="bgimg-rebuild/plate-journal.jpg" />}>
      {/* drawn trail along the route */}
      <svg width="720" height="1280" viewBox="0 0 720 1280" style={{position: 'absolute', left: 0, top: 0, zIndex: 3}}>
        <polyline points={trail} fill="none" stroke="#ffb300" strokeWidth="5" strokeLinecap="round" opacity="0.85" style={{filter: 'drop-shadow(0 0 6px rgba(255,179,0,0.8))'}} />
      </svg>
      {/* year stamps popping at the houses */}
      {STAMPS.map((s) => {
        const p = pop(frame, s.f, 10);
        if (p <= 0) return null;
        return (
          <div key={s.year} style={{position: 'absolute', left: s.x - 54, top: s.y - 86, zIndex: 5, opacity: Math.min(1, p), transform: `scale(${0.5 + 0.5 * p}) rotate(-4deg)`}}>
            <div style={{background: 'rgba(8,26,40,0.94)', border: '2px solid #c9a227', borderRadius: 8, padding: '6px 13px'}}>
              <span style={{fontFamily: FONT, fontSize: 26, fontWeight: 800, color: '#ffd76a'}}>{s.year}</span>
            </div>
          </div>
        );
      })}
      {/* the travelling bulb — LARGE, the brightest thing in frame */}
      <div style={{position: 'absolute', left: bx, top: by, zIndex: 6, transform: `scale(${pulse})`}}>
        <div style={{position: 'absolute', left: -95, top: -95, width: 190, height: 190, borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,205,110,0.75) 0%, rgba(255,180,80,0) 65%)', pointerEvents: 'none'}} />
        <svg width="72" height="92" viewBox="0 0 72 92" style={{position: 'absolute', left: -36, top: -46, overflow: 'visible'}}>
          <ellipse cx="36" cy="42" rx="27" ry="34" fill="#ffe9a8" stroke="#ffb300" strokeWidth="3" />
          <path d="M27 32 Q36 20 45 32 Q36 48 27 32 Z" fill="none" stroke="#ff9d00" strokeWidth="3.5" />
          <rect x="26" y="74" width="20" height="14" rx="3" fill="#c9a227" />
        </svg>
      </div>
      {ringO > 0 && (
        <div style={{position: 'absolute', left: ROUTE[3][0] - ringR, top: ROUTE[3][1] - ringR, width: ringR * 2, height: ringR * 2, borderRadius: '50%', border: '4px solid rgba(255,215,106,0.9)', opacity: ringO, zIndex: 5, pointerEvents: 'none'}} />
      )}
      <Haze frame={f} />
      {frame >= 520 && (1 - ramp(frame, 520, 26)) > 0 && (
        <div style={{position: 'absolute', left: ROUTE[3][0] - (26 + 90 * ramp(frame, 520, 26)), top: ROUTE[3][1] - (26 + 90 * ramp(frame, 520, 26)), width: (26 + 90 * ramp(frame, 520, 26)) * 2, height: (26 + 90 * ramp(frame, 520, 26)) * 2, borderRadius: '50%', border: '4px solid rgba(255,215,106,0.9)', opacity: (1 - ramp(frame, 520, 26)) * 0.8, zIndex: 5, pointerEvents: 'none'}} />
      )}
      <Motes frame={f} count={9} cx={400} cy={300} spread={420} bright={0.6} />
      <Chip frame={f} f={9} left={150} top={116} color="#ffd76a" border="#c9a227">MOVED HOUSE FOUR TIMES</Chip>
    </Stage>
  );
};

// ---------- captions: ONE system, yellow pill, phrase highlight ----------
const Captions = () => {
  const frame = useCurrentFrame();
  const chunks = TOKENS.chunks.map((c) => ({
    text: c.text, a: (c.startMs / 1000) * 30, b: (c.endMs / 1000) * 30,
  }));
  const idx = chunks.findIndex(({a, b}) => frame >= a && frame < b);
  if (idx < 0) return null;
  const p = spring({frame: frame - chunks[idx].a, fps: 30, config: {damping: 12, stiffness: 200, mass: 0.6}});
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: '81.5%', display: 'flex', justifyContent: 'center', pointerEvents: 'none', zIndex: 9}}>
      <div style={{fontFamily: FONT, fontWeight: 800, fontSize: 46, color: '#14181d', textAlign: 'center', padding: '6px 18px', backgroundColor: '#ffd500', borderRadius: 10, boxShadow: '0 3px 12px rgba(0,0,0,0.55)', maxWidth: 640, transform: `scale(${0.85 + 0.21 * Math.min(1, p)})`}}>{chunks[idx].text}</div>
    </div>
  );
};

export const Rebuild = () => {
  const frame = useCurrentFrame();
  let beat = null;
  if (frame < 105) beat = <BeatA frame={frame} />;
  else if (frame < 247) beat = <BeatB frame={frame} />;
  else if (frame < 361) beat = <BeatC frame={frame} />;
  else beat = <BeatD frame={frame} />;
  return (
    <AbsoluteFill style={{backgroundColor: '#000'}}>
      <style>{`@font-face { font-family: 'Montserrat'; src: url(${FONT_URL}) format('truetype'); font-weight: 800; font-style: normal; font-display: swap; }`}</style>
      <div style={{position: 'absolute', width: 720, height: 1280, transform: 'scale(1.5)', transformOrigin: 'top left'}}>
        {beat}
        <Captions />
      </div>
      <Audio src={staticFile('voice-rebuild/mix.wav')} volume={1} />
    </AbsoluteFill>
  );
};
