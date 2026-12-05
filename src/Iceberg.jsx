import React from 'react';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame, interpolate, spring, Easing} from 'remotion';
import TOKENS from './tokens-gaya3d.json';

// GAYA-3D GRAMMAR DEMO — iceberg cross-section (candidate Beyond visual
// direction, imitating the laron reference's GRAMMAR in our 2D pipeline):
// signature split cross-section plate, camera travel connecting beats,
// macro hero wall, scale reveal with a ship, loop-back to frame 1.
// Built to the 2026-12-05 audit fix list: one HERO ACTION per beat
// (>=15% frame travel), constant-velocity cameras, per-take VO, word-
// anchored accents (premix public/voice-gaya3d/mix-comp.wav), blend pass,
// one text system per zone.
//
// LIGHTING PASSPORT (PIL samples from the plates before staging):
//  all plates share ONE setup: warm key = low sun upper-left, surface
//  amber ~#c08855; underwater lit only from above, teal mid ~#1d4a5f,
//  deep shadow near-black blue (#02090f-#090d19). Ship element carries
//  the same warm key (painted) + gets a cold wash + contact shadow +
//  waterline reflection here so it sits IN plate-wide, not on it.
// Stage is 720x1280, scaled 1.5 -> 1080x1920 (house convention).
export const ICEBERG_FRAMES = 624;
const FONT = "'Montserrat', Arial, Helvetica, sans-serif";
const FONT_URL = staticFile('fonts/Montserrat-ExtraBold.ttf');
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'};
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
// constant-velocity camera (audit lesson: easing endpoints read as freezes)
const camT = (frame, dur, from, to, panX = 0, panY = 0, panYFrom = 0) => {
  const s = interpolate(frame, [0, dur], [from, to], clamp);
  const tx = interpolate(frame, [0, dur], [0, panX], clamp);
  const ty = interpolate(frame, [0, dur], [panYFrom, panY], clamp);
  return `scale(${s}) translate(${tx}px, ${ty}px)`;
};
const Stage = ({frame, dur, from, to, origin, panX = 0, panY = 0, panYFrom = 0, scene, children, fg}) => (
  <AbsoluteFill style={{overflow: 'hidden', backgroundColor: '#04121e'}}>
    <div style={{position: 'absolute', inset: 0, transform: camT(frame, dur, from, to, panX, panY, panYFrom), transformOrigin: origin}}>{scene}</div>
    <div style={{position: 'absolute', inset: 0}}>{children}</div>
    {fg}
  </AbsoluteFill>
);
// deterministic particle field: bubbles rise, snow sinks (seeded by index)
const Particles = ({frame, count = 14, mode = 'bubbles', area = [40, 680, 500, 1180], speed = 1}) => (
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
// cinematic grain — the finishing texture our smooth plates lack (the
// reference's CGI carries surface texture everywhere); deterministic
// per frame, subtle, identical across beats so the film feels one object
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
// underwater caustics — broad light blobs drifting + pulsing in the
// submerged half; large-area luminance motion (a real carrier, not grain)
const Caustics = ({frame, top = 560}) => (
  <div style={{position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', zIndex: 2}}>
    {[0, 1, 2].map((i) => {
      const cx = 150 + i * 210 + Math.sin(frame / 23 + i * 2.2) * 46;
      const cy = top + 130 + i * 170 + Math.cos(frame / 29 + i * 1.6) * 30;
      const o = 0.10 + 0.09 * (0.5 + 0.5 * Math.sin(frame / 13 + i * 2.7));
      return <div key={i} style={{position: 'absolute', left: cx - 260, top: cy - 200, width: 520, height: 400, borderRadius: '50%', background: 'radial-gradient(circle, rgba(150,215,245,0.32) 0%, rgba(150,215,245,0) 68%)', opacity: o / 0.19}} />;
    })}
  </div>
);
// perpetual wave bands at the waterline — two soft bands oscillating
// out of phase; large-area luminance motion that never rests
const WaveBands = ({frame, base = 520, amp = 13}) => (
  <div style={{position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', zIndex: 2}}>
    <div style={{position: 'absolute', left: -40, top: base + Math.sin(frame / 11) * amp, width: 800, height: 92, background: 'linear-gradient(180deg, rgba(240,250,255,0) 0%, rgba(195,228,242,0.34) 55%, rgba(140,195,220,0.42) 100%)', borderRadius: '48% 52% 0 0 / 100% 100% 0 0'}} />
    <div style={{position: 'absolute', left: -40, top: base + 16 + Math.cos(frame / 13) * amp * 0.7, width: 800, height: 80, background: 'linear-gradient(180deg, rgba(240,250,255,0) 0%, rgba(205,235,248,0.26) 60%, rgba(150,205,228,0.34) 100%)', borderRadius: '48% 52% 0 0 / 100% 100% 0 0'}} />
  </div>
);
// surface foam flecks drifting with the swell (in-scene motion carrier)
const FoamDrift = ({frame, count = 12, y = 522}) => (
  <div style={{position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', zIndex: 3}}>
    {Array.from({length: count}).map((_, i) => {
      const x = ((i * 211 + frame * (1.1 + (i % 3) * 0.5)) % 860) - 80;
      const w = 16 + (i % 4) * 9;
      const o = 0.25 + 0.4 * Math.abs(Math.sin(frame / 11 + i * 2.1));
      return <div key={i} style={{position: 'absolute', left: x, top: y + ((i * 37) % 26) - 13 + Math.sin(frame / 16 + i) * 4, width: w, height: 5, borderRadius: '50%', background: 'rgba(240,250,255,0.85)', filter: 'blur(1px)', opacity: o}} />;
    })}
  </div>
);
// drifting haze — atmosphere carrier so no window ever rests (fix #3)
const Haze = ({frame, cold = true}) => (
  <div style={{position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', zIndex: 2}}>
    <div style={{position: 'absolute', left: -220 + Math.sin(frame / 51) * 48, top: -280 + Math.cos(frame / 63) * 30, width: 920, height: 720, borderRadius: '50%', background: `radial-gradient(circle, ${cold ? 'rgba(110,170,210,0.18)' : 'rgba(255,170,90,0.20)'} 0%, rgba(0,0,0,0) 70%)`}} />
    <div style={{position: 'absolute', right: -260 + Math.cos(frame / 57) * 54, bottom: -320 + Math.sin(frame / 43) * 36, width: 980, height: 780, borderRadius: '50%', background: 'radial-gradient(circle, rgba(30,80,120,0.16) 0%, rgba(0,0,0,0) 70%)'}} />
  </div>
);
const Chip = ({frame, f, children, left, top, color = '#aee2ff'}) => {
  const p = pop(frame, f, 12);
  if (p <= 0) return null;
  return (
    <div style={{position: 'absolute', left, top, zIndex: 6, background: 'rgba(6,24,38,0.93)', color, fontFamily: FONT, fontWeight: 800, fontSize: 25, padding: '9px 17px', borderRadius: 10, border: '2px solid rgba(140,200,235,0.75)', opacity: Math.min(1, p), transform: `scale(${0.6 + 0.4 * p})`, whiteSpace: 'nowrap'}}>{children}</div>
  );
};

// ---------- BEAT B1 (f0-89): waterline hook. Frame 1 = Half-Reveal:
// the tip above + the submerged shoulder already visible below.
// HERO ACTION: a swell climbs the berg's base and BURSTS into foam
// (particles arc >200px), then recedes. Camera drifts down slightly,
// handing the motion to B2's descent.
const BeatB1 = ({frame}) => {
  const swell = ramp(frame, 16, 26) - ramp(frame, 58, 24); // 0->1->0
  const burst = frame >= 42 && frame < 84 ? (frame - 42) / 42 : 0;
  return (
    <Stage frame={frame} dur={90} from={1.34} to={1.16} origin="50% 38%" panY={26}
      scene={<Bg src="bgimg-gaya3d/plate-waterline.jpg" />}>
      <Haze frame={frame} cold={false} />
      {/* swell band climbing the base (waterline sits ~y538 on stage) */}
      <div style={{position: 'absolute', left: -40, top: 500 - swell * 120, width: 800, height: 130, zIndex: 2, pointerEvents: 'none',
        background: 'linear-gradient(180deg, rgba(240,250,255,0.0) 0%, rgba(190,225,240,0.35) 45%, rgba(140,195,220,0.5) 100%)',
        borderRadius: '48% 52% 0 0 / 100% 100% 0 0', opacity: 0.35 + 0.65 * swell}} />
      {/* foam burst at the crest of the swell */}
      {burst > 0 && Array.from({length: 22}).map((_, i) => {
        const ang = -Math.PI * (0.15 + 0.7 * ((i * 37) % 13) / 13);
        const vx = Math.cos(ang) * (2.2 + ((i * 53) % 10) / 4);
        const vy = Math.sin(ang) * (5.2 + ((i * 29) % 10) / 3.4);
        const t = burst * 42;
        const x = 330 + vx * t * 3.1;
        const y = 428 - swell * 0 + vy * t + 0.055 * t * t * 3.4;
        const o = Math.max(0, 1 - burst * 1.15);
        const r = 4.5 + (i % 3) * 2.8;
        return <div key={i} style={{position: 'absolute', left: x, top: y, width: r, height: r, borderRadius: '50%', background: '#f4fbff', boxShadow: '0 0 7px rgba(220,245,255,0.9)', opacity: o, zIndex: 3, pointerEvents: 'none'}} />;
      })}
      <FoamDrift frame={frame} count={18} y={524} />
      <WaveBands frame={frame} base={516} amp={16} />
      <Caustics frame={frame} top={560} />
      <Particles frame={frame} count={16} mode="bubbles" area={[90, 640, 620, 1200]} speed={1.5} />
      {/* warm surface grade */}
      <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(255,150,60,0.10) 0%, rgba(255,150,60,0) 42%)', zIndex: 2, pointerEvents: 'none'}} />
    </Stage>
  );
};
const BeatB5 = ({frame}) => {
  const f = frame - 466;
  const fade = ramp(f, 64, 14); // deep rise crossfades up to the surface
  return (
    <>
      {fade < 1 && (
        <div style={{position: 'absolute', inset: 0, opacity: 1 - fade}}>
          <BeatB5Deep frame={frame} />
        </div>
      )}
      {fade > 0 && (
        <div style={{position: 'absolute', inset: 0, opacity: fade}}>
          <BeatB5Surface frame={frame} />
        </div>
      )}
    </>
  );
};

// ---------- BEAT B2 (f90-202): the descent along the cross-section.
// ONE continuous downward travel: plate pans down at constant velocity,
// near bubble layer rises faster (parallax), rays die, grade cools.
// L2: fraction bracket draws on the right; chip lands on 'tenth' (f158).
const BeatB2 = ({frame}) => {
  const f = frame - 90;
  const bracket = ramp(f, 30, 40); // draws f120-160 global
  return (
    <Stage frame={f} dur={113} from={1.45} to={1.45} origin="50% 12%" panY={-330}
      scene={<Bg src="bgimg-gaya3d/plate-cross.jpg" />}>
      {/* god rays dying as we sink */}
      <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(105deg, rgba(170,220,245,0.20) 0%, rgba(170,220,245,0) 45%)', opacity: 1 - ramp(f, 20, 80), zIndex: 2, pointerEvents: 'none'}} />
      <Haze frame={f} />
      <Particles frame={f} count={16} mode="bubbles" area={[30, 690, 300, 1240]} speed={1.5} />
      <Particles frame={f} count={8} mode="snow" area={[30, 690, 200, 1100]} speed={0.55} />
      {/* fraction bracket (right zone; captions live at the bottom) */}
      <svg width="720" height="1280" viewBox="0 0 720 1280" style={{position: 'absolute', left: 0, top: 0, zIndex: 5}}>
        {/* above-water segment: short, at the surface band */}
        <line x1="648" y1={196} x2="648" y2={196 + 54 * bracket} stroke="#ffd76a" strokeWidth="5" strokeLinecap="round" />
        <line x1="630" y1={196} x2="648" y2={196} stroke="#ffd76a" strokeWidth="5" strokeLinecap="round" />
        {/* below-water segment: the long truth */}
        <line x1="648" y1={262} x2="648" y2={262 + 640 * bracket} stroke="#7fc4e8" strokeWidth="5" strokeLinecap="round" opacity="0.9" />
        <line x1="630" y1={262 + 640 * bracket} x2="648" y2={262 + 640 * bracket} stroke="#7fc4e8" strokeWidth="5" strokeLinecap="round" opacity={bracket} />
      </svg>
      <Chip frame={f} f={68} left={430} top={120} color="#ffd76a">JUST 1/10 ABOVE</Chip>
      {/* cooling grade as we descend */}
      <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(8,30,54,0) 30%, rgba(8,30,54,0.35) 100%)', opacity: ramp(f, 30, 70), zIndex: 2, pointerEvents: 'none'}} />
    </Stage>
  );
};

// ---------- BEAT B3 (f203-339): macro hero — the frozen wall.
// Camera keeps travelling (slide down-right along the wall).
// HERO ACTION: the crack PROPAGATES — a lit line grows ~700px across
// the wall on 'sinks' (f254), shedding ice shards. L2: depth gauge
// draws during 'two hundred feet' (f266-312), chip on 'feet' (f286).
// polyline traced along the plate's OWN painted crack (plate coords),
// so the lit propagation runs inside the real crack, not beside it
const CRACK = [[150, 430], [250, 505], [350, 560], [460, 650], [560, 790]];
const crackPath = (pts) => pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0]},${p[1]}`).join(' ');
const BeatB3 = ({frame}) => {
  const f = frame - 203;
  const crack = ramp(f, 44, 52); // grows f247-299 global
  const gauge = ramp(f, 62, 48); // draws f265-313 global
  // crack tip position along the polyline for the travelling pulse
  const segLens = CRACK.slice(1).map((p, i) => Math.hypot(p[0] - CRACK[i][0], p[1] - CRACK[i][1]));
  const total = segLens.reduce((a, b) => a + b, 0);
  let d = crack * total, tip = CRACK[CRACK.length - 1];
  for (let i = 0; i < segLens.length; i++) {
    if (d <= segLens[i]) {
      const t = segLens[i] ? d / segLens[i] : 0;
      tip = [CRACK[i][0] + (CRACK[i + 1][0] - CRACK[i][0]) * t, CRACK[i][1] + (CRACK[i + 1][1] - CRACK[i][1]) * t];
      break;
    }
    d -= segLens[i];
  }
  const dash = total * (1 - crack);
  return (
    <Stage frame={f} dur={137} from={1.22} to={1.45} origin="42% 40%" panX={-70} panY={55}
      scene={(
        <>
          <Bg src="bgimg-gaya3d/plate-deep.jpg" />
          {/* the crack lives in the SCENE plane so it tracks the plate
              under the camera move (blend pass) — dark core inside the
              painted crack, thin lit edge as the propagation front */}
          <svg width="720" height="1280" viewBox="0 0 720 1280" style={{position: 'absolute', left: 0, top: 0}}>
            <path d={crackPath(CRACK)} fill="none" stroke="rgba(4,12,20,0.9)" strokeWidth="13" strokeLinecap="round" strokeDasharray={total} strokeDashoffset={dash} />
            <path d={crackPath(CRACK)} fill="none" stroke="rgba(190,235,255,0.85)" strokeWidth="3.5" strokeLinecap="round" strokeDasharray={total} strokeDashoffset={dash} style={{filter: 'drop-shadow(0 0 6px rgba(150,220,255,0.9))'}} />
          </svg>
          {crack > 0 && crack < 1 && (
            <div style={{position: 'absolute', left: tip[0] - 42, top: tip[1] - 42, width: 84, height: 84, borderRadius: '50%', background: 'radial-gradient(circle, rgba(210,240,255,0.8) 0%, rgba(150,210,250,0) 68%)', pointerEvents: 'none'}} />
          )}
          {/* shards shedding along the crack as it runs (scene plane) */}
          {crack > 0.05 && Array.from({length: 10}).map((_, i) => {
            const born = 44 + i * 5;
            if (f < born) return null;
            const t = (f - born) / 46;
            if (t > 1) return null;
            const base = CRACK[Math.min(CRACK.length - 1, 1 + (i % 4))];
            return <div key={i} style={{position: 'absolute', left: base[0] + ((i * 67) % 90) - 45 + t * 14, top: base[1] + t * t * 190, width: 5 + (i % 3) * 2.5, height: 4 + (i % 3) * 2, background: 'rgba(205,235,250,0.9)', transform: `rotate(${t * 160 + i * 40}deg)`, opacity: 1 - t, pointerEvents: 'none'}} />;
          })}
        </>
      )}>
      <Haze frame={f} />
      <Particles frame={f} count={20} mode="bubbles" area={[30, 690, 260, 1240]} speed={1.5} />
      <Particles frame={f} count={14} mode="snow" area={[30, 690, 160, 1150]} speed={0.9} />
      {/* depth gauge (right zone) */}
      <svg width="720" height="1280" viewBox="0 0 720 1280" style={{position: 'absolute', left: 0, top: 0, zIndex: 5}}>
        <line x1="652" y1={300} x2="652" y2={300 + 400 * gauge} stroke="#aee2ff" strokeWidth="4" strokeLinecap="round" opacity="0.95" />
        {[0, 100, 200, 300, 400].map((dy) => (
          <line key={dy} x1="636" y1={300 + dy} x2="652" y2={300 + dy} stroke="#aee2ff" strokeWidth="4" opacity={gauge * 400 >= dy ? 0.95 : 0} />
        ))}
      </svg>
      <Chip frame={f} f={82} left={452} top={212}>200 FT DEEP</Chip>
      <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(4,16,30,0) 55%, rgba(4,16,30,0.42) 100%)', zIndex: 2, pointerEvents: 'none'}} />
    </Stage>
  );
};

// ---------- BEAT B4 (f340-465): scale reveal. Pull-back on plate-wide;
// the SHIP (own alpha layer) sails in from the right and parks beside
// the berg — tiny. Contact shadow + reflection seat it (blend pass).
// Dashed comparison line + chip land on 'toy' (f437).
const BeatB4 = ({frame}) => {
  const f = frame - 340;
  const sail = Math.min(1, Math.max(0, (f - 8) / 78)); // f348-426 global
  const sailE = sailEasing(sail);
  const shipX = 760 - sailE * 400; // enters right edge -> parks x~360
  const bob = Math.sin(f / 8.5) * 4;
  const cmp = ramp(f, 88, 26); // comparison line f428-454
  return (
    <Stage frame={f} dur={126} from={1.38} to={1.00} origin="42% 42%"
      scene={<Bg src="bgimg-gaya3d/plate-wide.jpg" />}>
      <Haze frame={f} />
      {/* cloud shadows drifting across the sky/surface (motion carrier) */}
      <div style={{position: 'absolute', left: -260 + f * 1.15, top: 30, width: 430, height: 150, borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,190,120,0.20) 0%, rgba(255,190,120,0) 70%)', zIndex: 2, pointerEvents: 'none'}} />
      <div style={{position: 'absolute', left: 420 - f * 0.8, top: 90, width: 380, height: 130, borderRadius: '50%', background: 'radial-gradient(circle, rgba(20,50,80,0.22) 0%, rgba(20,50,80,0) 70%)', zIndex: 2, pointerEvents: 'none'}} />
      {/* ship reflection on the surface band (seats the element) */}
      <img src={staticFile('bgimg-gaya3d/ship.png')} alt="" style={{position: 'absolute', left: shipX, top: 352 + bob * 0.4, width: 330, opacity: 0.16, transform: 'scaleY(-0.55)', transformOrigin: 'top center', filter: 'blur(1.5px) brightness(0.8)', zIndex: 2}} />
      {/* contact shadow under the hull */}
      <div style={{position: 'absolute', left: shipX + 18, top: 388 + bob * 0.5, width: 296, height: 20, borderRadius: '50%', background: 'rgba(2,10,18,0.5)', filter: 'blur(5px)', zIndex: 2, pointerEvents: 'none'}} />
      {/* the ship */}
      <img src={staticFile('bgimg-gaya3d/ship.png')} alt="" style={{position: 'absolute', left: shipX, top: 268 + bob, width: 330, zIndex: 3, filter: 'brightness(0.94) saturate(0.88)'}} />
      {/* wake at the stern — trails while sailing, then keeps breathing */}
      <div style={{position: 'absolute', left: shipX + 300, top: 372 + bob * 0.5, width: sail < 1 ? 210 * (1 - sail * 0.4) : 150, height: 15, borderRadius: '50%', background: 'rgba(235,248,255,0.5)', filter: 'blur(4px)', opacity: sail < 1 ? 1 : 0.55 + 0.3 * Math.sin(f / 6), zIndex: 2, pointerEvents: 'none'}} />
      {/* comparison: dashed line from the ship's mast-top to the berg */}
      <svg width="720" height="1280" viewBox="0 0 720 1280" style={{position: 'absolute', left: 0, top: 0, zIndex: 5}}>
        <line x1={shipX + 250} y1={282} x2={shipX + 250 - 300 * cmp} y2={282} stroke="#ffd76a" strokeWidth="4" strokeDasharray="12 9" opacity={cmp} />
      </svg>
      <Chip frame={f} f={97} left={428} top={196} color="#ffd76a">A TOY.</Chip>
      <FoamDrift frame={f} count={10} y={392} />
      <Particles frame={f} count={12} mode="bubbles" area={[60, 420, 700, 1200]} speed={1.0} />
    </Stage>
  );
};
const sailEasing = (t) => t * t * (3 - 2 * t);

// ---------- BEAT B5 (f466-623): payoff + LOOP. Two movements: first we
// RISE along the submerged mass (plate-cross, B2's travel reversed —
// the reframe sentence plays over the hidden bulk), then crossfade up
// to the waterline plate and land on frame 1's exact framing (camera
// ends at scale 1.34 / panY 0 = B1's opening transform).
// HERO ACTION: on 'hiding' (f574) the submerged mass GLOWS — the thing
// that was hiding lights up (>=40% opacity swing), bubbles burst up.
const BeatB5Deep = ({frame}) => {
  const f = frame - 466;
  return (
    <Stage frame={f} dur={80} from={1.5} to={1.5} origin="50% 12%" panY={-330} panYFrom={-580}
      scene={<Bg src="bgimg-gaya3d/plate-cross.jpg" />}>
      <Haze frame={f} />
      <Particles frame={f} count={22} mode="bubbles" area={[30, 690, 300, 1240]} speed={2.2} />
      <Particles frame={f} count={10} mode="snow" area={[30, 690, 200, 1100]} speed={0.8} />
      <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(8,30,54,0) 30%, rgba(8,30,54,0.3) 100%)', zIndex: 2, pointerEvents: 'none'}} />
    </Stage>
  );
};
const BeatB5Surface = ({frame}) => {
  const f = frame - 466;
  const bf = Math.max(0, f - 70);
  const glowPulse = ramp(f, 104, 22) - ramp(f, 140, 18) * 0.55; // rises on 'hiding', settles low
  const glow = f > 104 ? glowPulse * (0.72 + 0.28 * Math.sin(f / 5)) : glowPulse; // breathes from the rise
  const burst = f >= 104 && f < 146 ? (f - 104) / 42 : 0;
  const swell2 = ramp(f, 18, 30) - ramp(f, 66, 30); // a smaller echo of B1's swell
  const shaftO = 0.13 + 0.13 * Math.sin(f / 9); // ±50% swing (amplitude floor)
  return (
    <Stage frame={bf} dur={88} from={1.06} to={1.34} origin="50% 38%" panY={0} panYFrom={-12}
      scene={<Bg src="bgimg-gaya3d/plate-waterline.jpg" />}>
      <Haze frame={f} cold={false} />
      {/* light shafts breathing + swaying in the underwater half */}
      <div style={{position: 'absolute', left: 120 + Math.sin(f / 17) * 20, top: 520, width: 190, height: 640, background: 'linear-gradient(180deg, rgba(170,225,250,0.30) 0%, rgba(170,225,250,0) 85%)', clipPath: 'polygon(28% 0, 72% 0, 100% 100%, 0 100%)', opacity: shaftO / 0.26, zIndex: 2, pointerEvents: 'none'}} />
      <div style={{position: 'absolute', left: 400 + Math.cos(f / 19) * 20, top: 520, width: 150, height: 600, background: 'linear-gradient(180deg, rgba(170,225,250,0.26) 0%, rgba(170,225,250,0) 85%)', clipPath: 'polygon(28% 0, 72% 0, 100% 100%, 0 100%)', opacity: (0.26 - shaftO) / 0.26, zIndex: 2, pointerEvents: 'none'}} />
      <Caustics frame={f} top={560} />
      {/* echo swell at the waterline */}
      <div style={{position: 'absolute', left: -40, top: 506 - swell2 * 74, width: 800, height: 110, zIndex: 2, pointerEvents: 'none',
        background: 'linear-gradient(180deg, rgba(240,250,255,0.0) 0%, rgba(190,225,240,0.32) 45%, rgba(140,195,220,0.45) 100%)',
        borderRadius: '48% 52% 0 0 / 100% 100% 0 0', opacity: 0.3 + 0.7 * swell2}} />
      <FoamDrift frame={f} count={18} y={524} />
      <WaveBands frame={f} base={516} amp={22} />
      {/* arrival swell — carries the crossfade window until the glow */}
      <div style={{position: 'absolute', left: -40, top: 514 - (ramp(f, 74, 18) - ramp(f, 104, 18)) * 58, width: 800, height: 100, zIndex: 2, pointerEvents: 'none',
        background: 'linear-gradient(180deg, rgba(240,250,255,0.0) 0%, rgba(190,225,240,0.30) 45%, rgba(140,195,220,0.44) 100%)',
        borderRadius: '48% 52% 0 0 / 100% 100% 0 0', opacity: 0.3 + 0.7 * (ramp(f, 74, 18) - ramp(f, 104, 18))}} />
      {/* second swell echo so the waterline never rests before the payoff */}
      <div style={{position: 'absolute', left: -40, top: 512 - (ramp(f, 96, 26) - ramp(f, 138, 26)) * 64, width: 800, height: 104, zIndex: 2, pointerEvents: 'none',
        background: 'linear-gradient(180deg, rgba(240,250,255,0.0) 0%, rgba(190,225,240,0.30) 45%, rgba(140,195,220,0.42) 100%)',
        borderRadius: '48% 52% 0 0 / 100% 100% 0 0', opacity: 0.3 + 0.7 * (ramp(f, 96, 26) - ramp(f, 138, 26))}} />
      {/* third swell across the payoff window — the waterline answers 'hiding' */}
      <div style={{position: 'absolute', left: -40, top: 510 - (ramp(f, 112, 20) - ramp(f, 146, 20)) * 70, width: 800, height: 108, zIndex: 2, pointerEvents: 'none',
        background: 'linear-gradient(180deg, rgba(240,250,255,0.0) 0%, rgba(190,225,240,0.32) 45%, rgba(140,195,220,0.46) 100%)',
        borderRadius: '48% 52% 0 0 / 100% 100% 0 0', opacity: 0.3 + 0.7 * (ramp(f, 112, 20) - ramp(f, 146, 20))}} />
      {/* slow light sweep rotating through the underwater half */}
      <div style={{position: 'absolute', left: -160, top: 480, width: 1040, height: 860, background: 'linear-gradient(100deg, rgba(160,220,250,0) 30%, rgba(160,220,250,0.17) 50%, rgba(160,220,250,0) 70%)', transform: `rotate(${Math.sin(f / 23) * 5}deg)`, transformOrigin: '50% 0%', zIndex: 2, pointerEvents: 'none'}} />
      {/* the hidden mass lights up */}
      <div style={{position: 'absolute', left: 130, top: 560, width: 470, height: 560, borderRadius: '50%', background: 'radial-gradient(circle, rgba(120,215,255,0.55) 0%, rgba(80,170,230,0.18) 55%, rgba(80,170,230,0) 75%)', opacity: glow, filter: 'blur(6px)', zIndex: 2, pointerEvents: 'none'}} />
      {burst > 0 && Array.from({length: 12}).map((_, i) => {
        const t = burst * 42;
        const x = 200 + ((i * 173) % 320) + Math.sin(t / 9 + i) * 7;
        const y = 1080 - t * (5.4 + ((i * 41) % 10) / 3.2);
        const o = Math.max(0, 1 - burst * 1.1);
        const r = 3.5 + (i % 3) * 2;
        return <div key={i} style={{position: 'absolute', left: x, top: y, width: r, height: r, borderRadius: '50%', background: 'rgba(205,240,255,0.95)', boxShadow: '0 0 7px rgba(160,220,255,0.9)', opacity: o, zIndex: 3, pointerEvents: 'none'}} />;
      })}
      <Particles frame={f} count={30} mode="bubbles" area={[90, 640, 620, 1200]} speed={2.0} />
      {/* final breath: a last small bubble release into the loop point */}
      {f >= 146 && Array.from({length: 10}).map((_, i) => {
        const t = (f - 146) / 12;
        const x = 180 + ((i * 149) % 380) + Math.sin(f / 3 + i * 2) * 5;
        const y = 1080 - t * 260 - (i % 4) * 22;
        return <div key={i} style={{position: 'absolute', left: x, top: y, width: 5 + (i % 3) * 2.4, height: 5 + (i % 3) * 2.4, borderRadius: '50%', border: '1.6px solid rgba(215,242,255,0.9)', background: 'rgba(190,230,250,0.14)', zIndex: 3, pointerEvents: 'none'}} />;
      })}
      <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(255,150,60,0.10) 0%, rgba(255,150,60,0) 42%)', zIndex: 2, pointerEvents: 'none'}} />
    </Stage>
  );
};

// ---------- captions: ONE system (Ricky 2026-12-05 final spec) —
// Montserrat ExtraBold 34px (was 46, −25%), white text on a DARK
// smoked-gray pill rgba(28,28,32,0.58); spoken-word emphasis by
// luminance (frost layer rgba(255,255,255,0.20) on the word being
// spoken, upcoming words at 82% white); pop spring; no text outline —
// the pill carries the contrast. Built from the shipped whisper tokens
// (word-level timings in TOKENS.words).
const normWord = (s) => s.toLowerCase().replace(/[^a-z0-9']/g, '');
// Display words come from the chunk texts (canonical caption text);
// timings come from TOKENS.words (whisper). Sequential alignment —
// needed because whisper merges "two hundred" into one token '200'
// and its stream drifts across chunk boundaries late in the file.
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
      // digit token covers the display words up to the next whisper
      // match; split its span among them by character length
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

export const Iceberg = () => {
  const frame = useCurrentFrame();
  let beat = null;
  if (frame < 90) beat = <BeatB1 frame={frame} />;
  else if (frame < 203) beat = <BeatB2 frame={frame} />;
  else if (frame < 340) beat = <BeatB3 frame={frame} />;
  else if (frame < 466) beat = <BeatB4 frame={frame} />;
  else beat = <BeatB5 frame={frame} />;
  return (
    <AbsoluteFill style={{backgroundColor: '#000'}}>
      <style>{`@font-face { font-family: 'Montserrat'; src: url(${FONT_URL}) format('truetype'); font-weight: 800; font-style: normal; font-display: swap; }`}</style>
      <div style={{position: 'absolute', width: 720, height: 1280, transform: 'scale(1.5)', transformOrigin: 'top left'}}>
        {beat}
        <Grain frame={frame} />
        <Captions />
      </div>
      <Audio src={staticFile('voice-gaya3d/mix-comp.wav')} volume={1} />
    </AbsoluteFill>
  );
};
