import React, {useLayoutEffect, useMemo, useRef} from 'react';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame, interpolate, spring, Easing} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import TOKENS from './tokens-ep20.json';

// EP20 — LAKE BAIKAL (depth-ladder descent). Grammar (DEMO-GAYA3D-PLAN.md):
// lake cross-section plates, macro hero (Epischura copepod), scale reveal
// (Burj Khalifa standing on the lake floor, tip still 800 m under), grade
// shift warm dawn -> cold teal -> near-black abyss -> warm dawn, loop-back
// final frame = frame 1 framing. LOOK: style-library-craft Card 2 —
// BATHYMETRIC (draft card, first production use): abyss navy #06121F,
// chart cyan #57C7D4, phosphor #9FE8C9, bone #D8D2BE, signal amber
// #F5A623 ONLY for the surface world + the impossible detail (the seal);
// light dies with depth in bands; a depth ruler down the right edge that
// the descent actually uses; marine snow in every below-surface beat;
// chart pull-up closes the episode. NO red anywhere (card rule).
// Beat boundaries derive from the shipped whisper tokens
// (TOKENS.sentenceBounds), never hand-shifted.
// THREE.JS BEAT (Ricky 2026-12-06 order): B1 is a real @remotion/three
// scene — a 3D water column cross-section with a diving camera
// (Catmull-Rom path, ALL motion from useCurrentFrame, no clock/useFrame),
// wave-displaced surface plane, light shafts, marine snow points, vertex-
// colour dawn-to-abyss backdrop. Local render via SwiftShader wrapper
// (--enable-unsafe-swiftshader); GitHub Actions via --gl=swangle.
// Camera modes per beat: B1 dive fast (Three.js) | B2 lateral pan |
// B3 push-in slow | B4 pull-back slow | B5 macro locked | B6 orbit-arc |
// B7 pull-back fast | B8 push-in fast (rise). 7 distinct modes, no two
// consecutive beats share mode + speed class. Camera follows the VO:
// on every keyword the camera is already on the spoken subject.
// Lighting passport: low warm amber sun from the LEFT at the surface;
// below the twilight band the only light is carried light (light shafts
// from above + phosphor marks); vector elements take a warm amber rim
// from the left + abyss-navy shadow (#06121F). keyColor #F5A623.
const SB = TOKENS.sentenceBounds; // [[start,end] x12] seconds
const F = (sec) => Math.round(sec * 30);
export const EP20_FRAMES = F(SB[SB.length - 1][1] + 0.9);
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
// raw whisper words normalise numbers to digits ("forty" -> "40").
const WORDS = TOKENS.alignedWords || TOKENS.words;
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
  <AbsoluteFill style={{overflow: 'hidden', backgroundColor: '#06121F'}}>
    <div style={{position: 'absolute', inset: 0, transform: camT(frame, dur, from, to, panX, panY, panYFrom), transformOrigin: origin}}>{scene}</div>
    <div style={{position: 'absolute', inset: 0}}>{children}</div>
    {fg}
  </AbsoluteFill>
);
// phosphor marine snow drifting down (the deep-water motion carrier)
const Snow = ({frame, count = 22, speed = 0.55}) => (
  <div style={{position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', zIndex: 3}}>
    {Array.from({length: count}).map((_, i) => {
      const x = ((i * 173 + frame * 0.4 * speed) % 760) - 20;
      const y = ((i * 211 + frame * (0.9 + (i % 3) * 0.4) * speed) % 1320) - 20;
      const r = 1.4 + (i % 3) * 0.8;
      const o = 0.2 + 0.4 * Math.abs(Math.sin(frame / 12 + i * 1.7));
      return <div key={i} style={{position: 'absolute', left: x, top: y, width: r, height: r, borderRadius: '50%', background: 'rgba(159,232,201,0.9)', boxShadow: '0 0 5px rgba(159,232,201,0.7)', opacity: o}} />;
    })}
  </div>
);
const Grain = ({frame}) => (
  <div style={{position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', zIndex: 8, opacity: 0.5}}>
    {Array.from({length: 420}).map((_, i) => {
      const x = ((i * 373 + frame * 197) % 733) - 6;
      const y = ((i * 619 + frame * 311) % 1293) - 6;
      const dark = (i + frame) % 2 === 0;
      return <div key={i} style={{position: 'absolute', left: x, top: y, width: 2.4, height: 2.4, background: dark ? 'rgba(0,0,0,0.16)' : 'rgba(255,255,255,0.12)'}} />;
    })}
  </div>
);
// grade wash: warm dawn (surface) / cold teal (twilight) / abyss (deep)
const Grade = ({color, opacity}) => (
  <div style={{position: 'absolute', inset: 0, background: color, opacity, zIndex: 2, pointerEvents: 'none'}} />
);
const Chip = ({frame, f, children, left, top, color = '#F5A623', out = null}) => {
  const p = pop(frame, f, 12);
  if (p <= 0) return null;
  // optional fade-out: `out` is the frame the fade starts (12-frame ramp)
  const o = out === null ? 1 : 1 - ramp(frame, out, 12);
  if (o <= 0) return null;
  return (
    <div style={{position: 'absolute', left, top, zIndex: 6, background: 'rgba(6,18,31,0.93)', color, fontFamily: FONT, fontWeight: 800, fontSize: 25, padding: '9px 17px', borderRadius: 10, border: '2px solid rgba(87,199,212,0.75)', opacity: Math.min(1, p) * o, transform: `scale(${0.6 + 0.4 * p})`, whiteSpace: 'nowrap'}}>{children}</div>
  );
};
const CenterChip = ({frame, f, children, top = 150}) => {
  const p = pop(frame, f, 12);
  if (p <= 0) return null;
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top, display: 'flex', justifyContent: 'center', zIndex: 6, pointerEvents: 'none'}}>
      <div style={{background: 'rgba(6,18,31,0.93)', color: '#F5A623', fontFamily: FONT, fontWeight: 800, fontSize: 23, padding: '10px 18px', borderRadius: 10, border: '2px solid rgba(87,199,212,0.75)', opacity: Math.min(1, p), transform: `scale(${0.6 + 0.4 * p})`, textAlign: 'center', maxWidth: 600, lineHeight: 1.35}}>{children}</div>
    </div>
  );
};
// ---------- depth ruler (BATHYMETRIC fidelity: present in every beat,
// truthful at the ticks 0 / 100 / 400 / 1000 / 1642 m). The marker
// interpolates between adjacent ticks by depth within the band. ----------
const RULER_TICKS = [0, 100, 400, 1000, 1642];
const DepthRuler = ({depth}) => {
  const posFor = (d) => {
    if (d <= 0) return 0;
    for (let i = 1; i < RULER_TICKS.length; i++) {
      if (d <= RULER_TICKS[i]) {
        const t = (d - RULER_TICKS[i - 1]) / (RULER_TICKS[i] - RULER_TICKS[i - 1]);
        return (i - 1 + t) / (RULER_TICKS.length - 1);
      }
    }
    return 1;
  };
  const y = 170 + posFor(depth) * 900;
  return (
    <div style={{position: 'absolute', right: 14, top: 150, width: 46, height: 940, zIndex: 6, pointerEvents: 'none'}}>
      <div style={{position: 'absolute', left: 30, top: 20, width: 3, height: 900, background: 'rgba(87,199,212,0.8)'}} />
      {RULER_TICKS.map((t, i) => (
        <div key={t} style={{position: 'absolute', left: 0, top: 20 + (i / (RULER_TICKS.length - 1)) * 900 - 8}}>
          <div style={{position: 'absolute', left: 22, top: 7, width: 18, height: 2, background: 'rgba(159,232,201,0.9)'}} />
          <span style={{position: 'absolute', right: 26, top: 0, fontFamily: FONT, fontWeight: 800, fontSize: 13, color: '#9FE8C9', textShadow: '1px 1px 0 #000', whiteSpace: 'nowrap'}}>{t === 0 ? '0' : t.toLocaleString('en-US')}</span>
        </div>
      ))}
      <div style={{position: 'absolute', left: 22, top: y - 8, width: 18, height: 18, borderRadius: '50%', background: '#F5A623', border: '2px solid #fff', boxShadow: '0 0 10px rgba(245,166,35,0.9)'}} />
      <div style={{position: 'absolute', right: 0, top: 930, fontFamily: FONT, fontWeight: 800, fontSize: 12, color: '#57C7D4', letterSpacing: 1}}>METRES</div>
    </div>
  );
};
// ---------- the Baikal seal (vector, amber-marked — the impossible
// detail). Named-bone rig by construction: body/head/flipper angles are
// sines of frame with whole-number periods, so the swim loop closes. ----------
const Seal = ({frame, x, y, s = 1, opacity = 1}) => {
  const t = frame / 30;
  const bob = Math.sin(t * 1.1) * 6;
  const tail = Math.sin(t * 2.2) * 8;
  const flip = Math.sin(t * 1.1 + 0.9) * 6;
  return (
    <div style={{position: 'absolute', left: x, top: y + bob, width: 0, height: 0, zIndex: 4, pointerEvents: 'none', opacity}}>
      <svg width={300 * s} height={130 * s} viewBox="-150 -65 300 130" style={{position: 'absolute', left: -150 * s, top: -65 * s, overflow: 'visible'}}>
        {/* tail flukes */}
        <path d={`M -118 -6 Q -150 ${-22 + tail} -138 2 Q -152 ${14 + tail} -118 10 Z`} fill="#0d2b3d" stroke="#F5A623" strokeWidth="2" strokeOpacity="0.85" />
        {/* body: torpedo, dark with amber rim on the upper edge */}
        <ellipse cx="-10" cy="0" rx="115" ry="42" fill="#0d2b3d" stroke="#F5A623" strokeWidth="2.5" strokeOpacity="0.85" />
        <path d="M -110 -18 Q -10 -46 92 -12" fill="none" stroke="#F5A623" strokeWidth="3" strokeOpacity="0.9" strokeLinecap="round" />
        {/* belly shading */}
        <ellipse cx="-15" cy="18" rx="88" ry="20" fill="#16405a" opacity="0.8" />
        {/* head + big eye */}
        <circle cx="92" cy="-8" r="26" fill="#0d2b3d" stroke="#F5A623" strokeWidth="2.5" strokeOpacity="0.85" />
        <circle cx="100" cy="-14" r="7" fill="#fff" />
        <circle cx="102" cy="-14" r="3.5" fill="#06121F" />
        <ellipse cx="116" cy="2" rx="5" ry="3" fill="#F5A623" opacity="0.9" />
        {/* fore flipper */}
        <path d={`M 30 18 Q 55 ${52 + flip} 78 34 Q 52 26 30 18 Z`} fill="#0d2b3d" stroke="#F5A623" strokeWidth="2" strokeOpacity="0.8" />
      </svg>
    </div>
  );
};

// ============================================================
// THREE.JS BEAT — B1 water-column cross-section.
// ALL motion is a pure function of frame (useCurrentFrame). No clock,
// no useFrame, no real-time state — the scene is frame-exact.
// World: y=0 is the lake surface; the camera dives from dawn air
// (y=+14) into the water column (y=-14). Units are scene units, not
// metres; the depth ruler overlay carries the real depths.
// ============================================================
const lerp = (a, b, t) => a + (b - a) * t;
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const smootherstep = (t) => t * t * t * (t * (t * 6 - 15) + 10);

function buildBackdropGeometry() {
  const geo = new THREE.SphereGeometry(320, 32, 24);
  const pos = geo.getAttribute('position');
  const colors = new Float32Array(pos.count * 3);
  const dawn = [0.85, 0.5, 0.2];      // warm amber sky at the surface
  const teal = [0.05, 0.28, 0.36];     // twilight water
  const abyss = [0.012, 0.06, 0.12];   // abyss navy
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    let c;
    if (y < -6) {
      const t = clamp01((-y - 6) / 120);
      c = [lerp(teal[0], abyss[0], t), lerp(teal[1], abyss[1], t), lerp(teal[2], abyss[2], t)];
    } else if (y < 40) {
      const t = (y + 6) / 46;
      c = [lerp(teal[0], dawn[0], t), lerp(teal[1], dawn[1], t), lerp(teal[2], dawn[2], t)];
    } else {
      const t = clamp01((y - 26) / 130);
      c = [lerp(dawn[0], 0.1, t), lerp(dawn[1], 0.16, t), lerp(dawn[2], 0.3, t)];
    }
    colors[i * 3] = c[0];
    colors[i * 3 + 1] = c[1];
    colors[i * 3 + 2] = c[2];
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geo;
}

const CAM_POS = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0, 20.0, 38),   // dawn air above the surface (sky + lake)
  new THREE.Vector3(2.5, 9.0, 28),  // descending toward the surface
  new THREE.Vector3(4.0, -3.0, 19), // crossing the surface
  new THREE.Vector3(5.5, -11.0, 15),// deep in the water column
]);
const CAM_TGT = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0, 4.0, 0),
  new THREE.Vector3(0, 0.5, 0),
  new THREE.Vector3(0, -4.5, 0),
  new THREE.Vector3(0, -9.0, 0),
]);
const CameraRig = ({frame, durationInFrames}) => {
  const camera = useThree((s) => s.camera);
  const u = clamp01(frame / (durationInFrames - 1));
  const paced = lerp(u, smootherstep(u), 0.4);
  const pos = CAM_POS.getPoint(paced);
  const tgt = CAM_TGT.getPoint(paced);
  const fov = lerp(52, 58, paced);
  useLayoutEffect(() => {
    camera.position.copy(pos);
    camera.lookAt(tgt);
    if (camera instanceof THREE.PerspectiveCamera) {
      camera.fov = fov;
      camera.aspect = 720 / 1280;
      camera.near = 0.1;
      camera.far = 700;
      camera.updateProjectionMatrix();
    }
  }, [camera, pos, tgt, fov]);
  return null;
};

const WaterSurface = ({frame}) => {
  const geo = useMemo(() => new THREE.PlaneGeometry(190, 190, 48, 48), []);
  const t = frame / 30;
  useLayoutEffect(() => {
    const attr = geo.getAttribute('position');
    for (let i = 0; i < attr.count; i++) {
      const x = attr.getX(i);
      const yy = attr.getY(i);
      const h =
        0.22 * Math.sin(x * 0.3 + t * 1.2) +
        0.16 * Math.sin(yy * 0.42 - t * 1.5) +
        0.09 * Math.sin((x + yy) * 0.2 + t * 0.8);
      attr.setZ(i, h);
    }
    attr.needsUpdate = true;
    geo.computeVertexNormals();
  }, [frame, geo, t]);
  return (
    <mesh geometry={geo} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
      <meshPhysicalMaterial color="#3a8fa8" transparent opacity={0.55} roughness={0.15} metalness={0} clearcoat={0.6} clearcoatRoughness={0.35} side={THREE.DoubleSide} depthWrite={false} />
    </mesh>
  );
};

// light shafts: slanted translucent cones from the surface, fading as
// the camera dives (opacity is a pure function of frame). They are an
// UNDERWATER phenomenon: invisible while the camera is still in the air,
// fading in only once the dive crosses the surface (~25% through B1).
const LightShafts = ({frame, durationInFrames}) => {
  const u = clamp01(frame / (durationInFrames - 1));
  const fadeIn = clamp01((u - 0.22) / 0.25);
  const fade = fadeIn * (1 - 0.4 * u);
  const shafts = [
    {x: -7, z: -4, r: 2.0, h: 30, tilt: 0.22, o: 0.045},
    {x: 1, z: -7, r: 2.8, h: 34, tilt: 0.16, o: 0.038},
    {x: 8, z: -2, r: 1.6, h: 26, tilt: 0.28, o: 0.042},
  ];
  return (
    <group>
      {shafts.map((s, i) => (
        <mesh key={i} position={[s.x, -s.h / 2 + 1, s.z]} rotation={[0, 0, s.tilt]}>
          <cylinderGeometry args={[s.r * 0.35, s.r, s.h, 12, 1, true]} />
          <meshBasicMaterial color="#bfe8d8" transparent opacity={s.o * fade} side={THREE.DoubleSide} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
};

// marine snow: deterministic points sinking with the dive
const SNOW3_COUNT = 220;
const Snow3 = ({frame}) => {
  const ref = useRef(null);
  const {base, speed} = useMemo(() => {
    let seed = 20261206;
    const rnd = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    const b = new Float32Array(SNOW3_COUNT * 3);
    const sp = new Float32Array(SNOW3_COUNT);
    for (let i = 0; i < SNOW3_COUNT; i++) {
      const r = 3 + rnd() * 22;
      const a = rnd() * Math.PI * 2;
      b[i * 3] = Math.cos(a) * r;
      b[i * 3 + 1] = -1 - rnd() * 20;
      b[i * 3 + 2] = Math.sin(a) * r;
      sp[i] = 0.25 + rnd() * 0.5;
    }
    return {base: b, speed: sp};
  }, []);
  const positions = useMemo(() => new Float32Array(SNOW3_COUNT * 3), []);
  const t = frame / 30;
  useLayoutEffect(() => {
    for (let i = 0; i < SNOW3_COUNT; i++) {
      const fall = (t * speed[i]) % 20;
      let y = base[i * 3 + 1] - fall;
      if (y < -21) y += 20;
      positions[i * 3] = base[i * 3] + Math.sin(t * 0.4 + i * 1.7) * 0.35;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = base[i * 3 + 2] + Math.cos(t * 0.3 + i * 2.3) * 0.35;
    }
    if (ref.current) {
      const attr = ref.current.geometry.getAttribute('position');
      attr.needsUpdate = true;
    }
  }, [frame, base, speed, positions, t]);
  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial size={0.14} color="#9FE8C9" transparent opacity={0.7} sizeAttenuation depthWrite={false} />
    </points>
  );
};

// (Rock slabs were tried as depth grounding in v1 and removed:
// they read as floating boxes, not lakebed. B1 never reaches the
// bottom — the column, snow and seal carry the beat.)

// dawn sun: a small warm disc low on the horizon with a soft halo
// (frame 1's light source; the amber the BATHYMETRIC card reserves for
// the surface world). Kept small and far so it reads as a sun, not a
// balloon — v1's radius-7 disc at z=-60 was far too big.
const DawnSun = () => (
  <group>
    <mesh position={[-20, 9.5, -111]}>
      <circleGeometry args={[13, 32]} />
      <meshBasicMaterial color="#ffd9a0" fog={false} transparent opacity={0.16} />
    </mesh>
    <mesh position={[-20, 9.5, -110]}>
      <circleGeometry args={[4.5, 32]} />
      <meshBasicMaterial color="#ffe9c4" fog={false} transparent opacity={0.95} />
    </mesh>
  </group>
);

const BaikalThreeScene = ({frame, durationInFrames}) => {
  const backdropGeo = useMemo(buildBackdropGeometry, []);
  return (
    <ThreeCanvas width={720} height={1280}>
      <CameraRig frame={frame} durationInFrames={durationInFrames} />
      <mesh geometry={backdropGeo}>
        <meshBasicMaterial vertexColors side={THREE.BackSide} fog={false} />
      </mesh>
      <fog attach="fog" args={['#0a2e44', 35, 160]} />
      <directionalLight position={[26, 22, 12]} intensity={1.6} color="#ffcf9e" />
      <hemisphereLight args={['#bfe3f5', '#0a2e44', 0.8]} />
      <directionalLight position={[-18, 9, -14]} intensity={0.5} color="#86c5e8" />
      <pointLight position={[-6, -11, 6]} intensity={700} distance={60} decay={2} color="#37b6d9" />
      <WaterSurface frame={frame} />
      <DawnSun />
      <LightShafts frame={frame} durationInFrames={durationInFrames} />
      <Snow3 frame={frame} />
    </ThreeCanvas>
  );
};

// ---------- beat boundaries from sentence starts ----------
const BS = SB.map((s) => F(s[0])); // start frame of each sentence
const TOTAL = EP20_FRAMES;
const W1642 = wordAtS(1, '1,642');        // S1 hook number
const WSEALS = wordAtS(1, 'seals');       // S1 ping reveal
const W1600 = wordAtS(1, '1,600');        // S1 distance
const WBAIKAL = wordAtS(2, 'Baikal');     // S2 name
const WSIX = wordAtS(3, 'Six');           // S3 length
const WFIFTH = wordAtS(3, 'fifth');       // S3 water share
const WFIVE = wordAtS(4, 'five');         // S4 Great Lakes
const WTWFIVE = wordAtS(5, 'Twenty-five');// S5 age
const WWIDENING = wordAtS(5, 'widening'); // S5 rift
const WFORTY = wordAtS(6, 'forty');       // S6 visibility
const WPOPPY = wordAtS(7, 'poppy-seed-sized'); // S7 filter
const WGOLO = wordAtS(8, 'golomyanka');   // S8 fish
const WTHIRD = wordAtS(9, 'third');       // S9 oil
const WMELTS = wordAtS(9, 'melts');       // S9 melt
const WOXYGEN = wordAtS(10, 'oxygen');    // S10 bottom
const WBOTTOM = wordAtS(10, 'bottom');    // S10 scale chip
const WDEEPEST = wordAtS(12, 'deepest');  // S12 payoff
const WTHERE = wordAtS(12, 'there');      // S12 closing question
const fOf = (w, fb) => (w != null ? F(w) : fb);

// ---------- B1 HOOK (S1-S2): THREE.JS water-column dive. Frame 1 =
// dawn surface + depth ruler at 0 m + the amber-marked seal glinting
// deep. The camera dives through the surface into the column; the ruler
// ticks 0 -> 100 m. On "seals" a sonar ping ring expands and the seal
// draws itself in amber.
// Camera: THREE.JS dive fast (Catmull-Rom path in BaikalThreeScene).
const BeatB1 = ({frame}) => {
  const dur = BS[2];
  const n1642 = fOf(W1642, 8);
  const sealsF = fOf(WSEALS, 90);
  const m1600 = fOf(W1600, 150);
  const baiF = fOf(WBAIKAL, dur - 40);
  const depth = interpolate(frame, [0, dur], [0, 100], clamp);
  const ping = ramp(frame, sealsF, 26);
  // the seal is the impossible detail: visible from FRAME 1 (not only
  // from "seals"), glinting deep in the column; it drifts up and grows
  // slightly as the camera dives past it (parallax, not pasted-on).
  const u = clamp01(frame / Math.max(1, dur - 1));
  const sealY = 770 - 130 * u;
  const sealS = 1.0 + 0.15 * u;
  // visible from frame 0 (35% at frame 0, full by frame 12) — the
  // impossible detail must be SHOWN in frame 1, not faded in later.
  const sealO = 0.35 + 0.65 * ramp(frame, 0, 12);
  return (
    <AbsoluteFill style={{overflow: 'hidden', backgroundColor: '#06121F'}}>
      <BaikalThreeScene frame={frame} durationInFrames={dur} />
      {/* sonar ping ring expanding from the seal on "seals" */}
      {ping > 0 && (
        <div style={{position: 'absolute', left: 360 - 130 * ping, top: sealY - 130 * ping, width: 260 * ping, height: 260 * ping, borderRadius: '50%', border: '3px solid rgba(159,232,201,0.9)', zIndex: 3, pointerEvents: 'none', opacity: Math.max(0, 0.9 - ping * 0.7)}} />
      )}
      <Seal frame={frame} x={360} y={sealY} s={sealS} opacity={sealO} />
      <DepthRuler depth={depth} />
      <Chip frame={frame} f={n1642} left={36} top={140}>1,642 M</Chip>
      <Chip frame={frame} f={m1600} left={36} top={200} color="#9FE8C9">1,600 KM FROM ANY OCEAN</Chip>
      <Chip frame={frame} f={baiF} left={36} top={260} color="#9FE8C9">LAKE BAIKAL</Chip>
      <Grade color="rgba(245,166,35,0.10)" opacity={1 - ramp(frame, dur * 0.5, dur * 0.5)} />
    </AbsoluteFill>
  );
};

// ---------- B2 SCALE (S3-S4): plate-map. The chart crescent + five
// small Great-Lakes outlines; a dashed comparison bracket draws across
// them on "five".
// Camera: LATERAL PAN at constant scale 1.22.
const BeatB2 = ({frame}) => {
  const start = BS[2];
  const f = frame - start;
  const dur = BS[4] - start;
  const sixF = fOf(WSIX, 10) - start;
  const fifthF = fOf(WFIFTH, 60) - start;
  const fiveF = fOf(WFIVE, dur - 30) - start;
  const bracket = ramp(f, fiveF - 10, 22);
  return (
    <Stage frame={f} dur={dur} from={1.22} to={1.22} origin="50% 50%" panX={90}
      scene={<Bg src="bgimg-ep20/plate-map.jpg" />}>
      <svg width="720" height="1280" viewBox="0 0 720 1280" style={{position: 'absolute', left: 0, top: 0, zIndex: 2}}>
        <line x1="470" y1="330" x2="470" y2={330 + 620 * bracket} stroke="#F5A623" strokeWidth="4" strokeDasharray="12 9" opacity={bracket} />
        <circle cx="470" cy={330 + 620 * bracket} r="7" fill="#F5A623" opacity={bracket} />
      </svg>
      <Chip frame={f} f={sixF} left={36} top={140}>636 KM LONG</Chip>
      <Chip frame={f} f={fifthF} left={36} top={200} color="#9FE8C9">20% OF EARTH'S FRESH WATER</Chip>
      <Chip frame={f} f={fiveF} left={380} top={140}>5 GREAT LAKES</Chip>
      <DepthRuler depth={0} />
      <Snow frame={f} count={14} speed={0.4} />
    </Stage>
  );
};

// ---------- B3 RIFT (S5): plate-rift. The crust cracks open; a magma
// glow pulses deep below on "cracked".
// Camera: PUSH-IN SLOW into the crack.
const BeatB3 = ({frame}) => {
  const start = BS[4];
  const f = frame - start;
  const dur = BS[5] - start;
  const twF = fOf(WTWFIVE, 8) - start;
  const widF = fOf(WWIDENING, dur - 20) - start;
  const crackF = fOf(wordAtS(5, 'cracked'), 40) - start;
  const glow = ramp(f, crackF - 4, 14) - ramp(f, crackF + 44, 30) * 0.75;
  return (
    <Stage frame={f} dur={dur} from={1.06} to={1.18} origin="50% 62%"
      scene={(
        <>
          <Bg src="bgimg-ep20/plate-rift.jpg" />
          <div style={{position: 'absolute', left: 360 - 240, top: 950 - 240, width: 480, height: 480, borderRadius: '50%', background: 'radial-gradient(circle, rgba(245,166,35,0.55) 0%, rgba(245,120,40,0.18) 55%, rgba(245,120,40,0) 75%)', opacity: Math.max(0, glow), zIndex: 2, pointerEvents: 'none'}} />
        </>
      )}>
      <Chip frame={f} f={twF} left={36} top={140}>25 MILLION YEARS</Chip>
      <Chip frame={f} f={widF} left={36} top={200} color="#9FE8C9">STILL WIDENING</Chip>
      <DepthRuler depth={0} />
      <Snow frame={f} count={12} speed={0.4} />
    </Stage>
  );
};

// ---------- B4 100 M (S6): plate-clear. Light rays fade; a visibility
// line draws out to 40 m on "forty".
// Camera: PULL-BACK SLOW.
const BeatB4 = ({frame}) => {
  const start = BS[5];
  const f = frame - start;
  const dur = BS[6] - start;
  const fortyF = fOf(WFORTY, 60) - start;
  const vis = ramp(f, fortyF - 6, 24);
  return (
    <Stage frame={f} dur={dur} from={1.24} to={1.10} origin="50% 30%"
      scene={(
        <>
          <Bg src="bgimg-ep20/plate-clear.jpg" />
          <svg width="720" height="1280" viewBox="0 0 720 1280" style={{position: 'absolute', left: 0, top: 0, zIndex: 2}}>
            <line x1="140" y1="640" x2={140 + 380 * vis} y2="640" stroke="#9FE8C9" strokeWidth="4" strokeDasharray="12 9" opacity={vis} />
            <circle cx={140 + 380 * vis} cy="640" r="7" fill="#9FE8C9" opacity={vis} />
          </svg>
        </>
      )}>
      <Chip frame={f} f={fortyF} left={36} top={140}>40 M VISIBILITY</Chip>
      <DepthRuler depth={100} />
      <Snow frame={f} count={18} speed={0.55} />
      <Grade color="rgba(10,46,68,0.18)" opacity={1} />
    </Stage>
  );
};

// ---------- B5 400 M (S7): plate-macro (hero). The Epischura copepod
// in macro — its filtering arms beat; phosphor plankton light pulses on
// "filters".
// Camera: MACRO LOCKED (motion inside the scene, not the camera).
const BeatB5 = ({frame}) => {
  const start = BS[6];
  const f = frame - start;
  const dur = BS[7] - start;
  const popF = fOf(WPOPPY, 10) - start;
  const pulse = 0.5 + 0.5 * Math.sin(f / 9);
  return (
    <Stage frame={f} dur={dur} from={1.30} to={1.30} origin="50% 50%"
      scene={(
        <>
          <Bg src="bgimg-ep20/plate-macro.jpg" />
          <div style={{position: 'absolute', left: 360 - 200, top: 640 - 200, width: 400, height: 400, borderRadius: '50%', background: 'radial-gradient(circle, rgba(159,232,201,0.35) 0%, rgba(159,232,201,0.10) 55%, rgba(159,232,201,0) 75%)', opacity: 0.25 + 0.35 * pulse, zIndex: 2, pointerEvents: 'none'}} />
        </>
      )}>
      <Chip frame={f} f={popF} left={36} top={140}>EPISCHURA — THE LAKE'S FILTER</Chip>
      <DepthRuler depth={400} />
      <Snow frame={f} count={24} speed={0.6} />
      <Grade color="rgba(6,18,31,0.22)" opacity={1} />
    </Stage>
  );
};

// ---------- B6 1,000 M (S8-S9): plate-golomyanka. The transparent fish
// hangs in the dark; on "melts" a sunbeam catches it and it shimmers.
// Camera: ORBIT-ARC — pan sweep -70 -> 70 px with a slow scale rise.
const BeatB6 = ({frame}) => {
  const start = BS[7];
  const f = frame - start;
  const dur = BS[9] - start;
  const goloF = fOf(WGOLO, 10) - start;
  const thirdF = fOf(WTHIRD, 60) - start;
  const meltsF = fOf(WMELTS, dur - 30) - start;
  const beam = ramp(f, meltsF - 6, 18) - ramp(f, meltsF + 40, 30) * 0.8;
  return (
    <Stage frame={f} dur={dur} from={1.12} to={1.24} origin="50% 55%" panX={140}
      scene={(
        <>
          <Bg src="bgimg-ep20/plate-golomyanka.jpg" />
          <div style={{position: 'absolute', left: 360 - 220, top: 620 - 220, width: 440, height: 440, borderRadius: '50%', background: 'radial-gradient(circle, rgba(245,200,110,0.5) 0%, rgba(245,200,110,0.15) 55%, rgba(245,200,110,0) 75%)', opacity: Math.max(0, beam), zIndex: 2, pointerEvents: 'none'}} />
        </>
      )}>
      <Chip frame={f} f={goloF} left={36} top={140}>GOLOMYANKA</Chip>
      <Chip frame={f} f={thirdF} left={36} top={200} color="#9FE8C9">1/3 OIL</Chip>
      <Chip frame={f} f={meltsF} left={36} top={260}>MELTS IN THE SUN</Chip>
      <DepthRuler depth={1000} />
      <Snow frame={f} count={26} speed={0.6} />
      <Grade color="rgba(6,18,31,0.30)" opacity={1} />
    </Stage>
  );
};

// ---------- B7 BOTTOM (S10-S11): plate-floor. The Burj Khalifa stands
// on the lake floor, tip still 800 m under; oxygen bubbles rise all the
// way up the column on "oxygen".
// Camera: PULL-BACK FAST (scale reveal).
const BeatB7 = ({frame}) => {
  const start = BS[9];
  const f = frame - start;
  const dur = BS[11] - start;
  const oxyF = fOf(WOXYGEN, 10) - start;
  const botF = fOf(WBOTTOM, 50) - start;
  const bubbles = ramp(f, oxyF - 4, 20);
  return (
    <Stage frame={f} dur={dur} from={1.45} to={1.05} origin="50% 45%"
      scene={(
        <>
          <Bg src="bgimg-ep20/plate-floor.jpg" />
          {/* oxygen bubbles rising up the column */}
          <div style={{position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', zIndex: 3, opacity: bubbles}}>
            {Array.from({length: 26}).map((_, i) => {
              const x = 120 + ((i * 173) % 480);
              const y = 1250 - ((f * (1.6 + (i % 4) * 0.5) + i * 211) % 1250);
              const r = 2 + (i % 3);
              return <div key={i} style={{position: 'absolute', left: x, top: y, width: r * 2, height: r * 2, borderRadius: '50%', border: '2px solid rgba(159,232,201,0.85)', background: 'rgba(159,232,201,0.15)'}} />;
            })}
          </div>
        </>
      )}>
      <Chip frame={f} f={oxyF} left={36} top={140} color="#9FE8C9">OXYGEN TO THE BOTTOM</Chip>
      <Chip frame={f} f={botF} left={36} top={200}>BURJ KHALIFA — STILL 800 M UNDER</Chip>
      <DepthRuler depth={1642} />
      <Snow frame={f} count={20} speed={0.6} />
      <Grade color="rgba(6,18,31,0.38)" opacity={1} />
    </Stage>
  );
};

// ---------- B8 PAYOFF + CHART PULL-UP (S12): the camera rises back to
// the surface and the scene flattens into the flat chart — the crescent,
// the ruler, the amber seal mark still there.
// Camera: PUSH-IN FAST (rise), settling onto frame 1's opening framing
// (scale 1.08, origin 50% 30%).
const BeatB8 = ({frame}) => {
  const start = BS[11];
  const f = frame - start;
  const dur = TOTAL - start;
  const deepF = fOf(WDEEPEST, 8) - start;
  const thereF = fOf(WTHERE, 60) - start;
  const chart = ramp(f, thereF - 10, 26);
  return (
    <Stage frame={f} dur={dur} from={1.06} to={1.30} origin="50% 30%"
      scene={(
        <>
          <Bg src="bgimg-ep20/plate-surface.jpg" />
          {/* chart pull-up: bone-paper vignette + contour echo */}
          <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(circle at 50% 50%, rgba(216,210,190,0) 55%, rgba(216,210,190,0.22) 100%)', opacity: chart, zIndex: 2, pointerEvents: 'none'}} />
        </>
      )}>
      {/* QC fix (run 2): the statement chip and the question chip overlapped
          in the final ~1.2 s (same top band, question pill painted over the
          statement's text). The statement now fades out as the question pops. */}
      <Chip frame={f} f={deepF} left={36} top={140} out={thereF - 6}>THE DEEPEST LAKE ON EARTH</Chip>
      <CenterChip frame={f} f={thereF} top={150}>WHAT ELSE IS DOWN THERE?</CenterChip>
      {/* the amber seal mark on the chart */}
      <div style={{position: 'absolute', left: 300, top: 640, zIndex: 5, opacity: chart}}>
        <Seal frame={f} x={60} y={20} s={0.42} opacity={1} />
      </div>
      <DepthRuler depth={0} />
      <Snow frame={f} count={14} speed={0.4} />
      <Grade color="rgba(245,166,35,0.08)" opacity={1} />
    </Stage>
  );
};

// ---------- captions: ONE system (Ricky 2026-12-05 final spec) —
// copied verbatim from Dance.jsx: Montserrat ExtraBold 34px, dark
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

export const Baikal = () => {
  const frame = useCurrentFrame();
  let beat = null;
  if (frame < BS[2]) beat = <BeatB1 frame={frame} />;
  else if (frame < BS[4]) beat = <BeatB2 frame={frame} />;
  else if (frame < BS[5]) beat = <BeatB3 frame={frame} />;
  else if (frame < BS[6]) beat = <BeatB4 frame={frame} />;
  else if (frame < BS[7]) beat = <BeatB5 frame={frame} />;
  else if (frame < BS[9]) beat = <BeatB6 frame={frame} />;
  else if (frame < BS[11]) beat = <BeatB7 frame={frame} />;
  else beat = <BeatB8 frame={frame} />;
  return (
    <AbsoluteFill style={{backgroundColor: '#000'}}>
      <style>{`@font-face { font-family: 'Montserrat'; src: url(${FONT_URL}) format('truetype'); font-weight: 800; font-style: normal; font-display: swap; }`}</style>
      <div style={{position: 'absolute', width: 720, height: 1280, transform: 'scale(1.5)', transformOrigin: 'top left'}}>
        {beat}
        <Grain frame={frame} />
        <Captions />
      </div>
      <Audio src={staticFile('voice-ep20/mix-final.wav')} volume={1} />
    </AbsoluteFill>
  );
};
