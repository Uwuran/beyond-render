import React from 'react';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame, interpolate} from 'remotion';

// MIDAS REPLICA — shot-for-shot reconstruction of a 20 s King Midas
// storybook cartoon (reference: ~/workspace/midas-replica/ref/original.mp4).
// ORIGINAL production: every plate freshly generated with the image tool
// (character: red-haired bearded king, gold crown, white tunic, red cloak);
// the reference frames were used for composition/timing ONLY — no original
// pixels in this file. 1280x720 landscape, 30 fps, 600 frames = 20.0 s.
// Beat map from the reference 1fps frames (f001-f020):
//  0-1s  P1 wide garden sunset, Midas standing
//  1-2s  P2 golden branch + cartoon hand pointing
//  2-4s  P3 Midas close-up, surprised
//  4-5s  P2 cropped (branch only, hand out of frame) — "A branch."
//  5-6s  P4 golden stone + hand — "A stone."
//  6-8s  P5 Midas smiling indoors — "He thought it was a blessing."
//  8-9s  P6 throne room wide, Midas at table — "Then came dinner."
//  9-10s P7 hand touching bread — "The bread hardened."
// 10-11s P8 Midas worried close-up (no subtitle)
// 11-13s P9 Midas with goblet — "The wine turned to metal."
// 13-14s P10 table close-up, all gold
// 14-15s P11 golden table wide — "He had all the gold in the world..."
// 15-17s P12 Midas sad close-up — "and nothing he could eat."
// 17-20s P13 wide courtyard, Midas small walking away (no subtitle)
// Subtitles: white serif, bottom-center, one line per beat (as reference).
// VO: Gemini Charon (see public/voice-midas/charon-log.json); mix in
// public/sfx-midas/mix-final.wav. Music: "Memories Of Stone" — Scott Buckley
// (CC BY 4.0), low bed under VO.
const F = (sec) => Math.round(sec * 30);
export const MIDAS_FRAMES = 600; // 20.0 s @ 30 fps
const SERIF = "Georgia, 'Times New Roman', serif";
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'};

const P = (n) => staticFile(`midas/p${String(n).padStart(2, '0')}.jpg`);
const MIX = staticFile('sfx-midas/mix-final.wav');

// Subtitle cues: [startSec, endSec, text] — timed to the reference 1fps map.
const CUES = [
  [0.0, 4.0, 'King Midas turned everything he touched into gold.'],
  [4.0, 5.0, 'A branch.'],
  [5.0, 6.0, 'A stone.'],
  [6.0, 8.0, 'He thought it was a blessing.'],
  [8.0, 9.0, 'Then came dinner.'],
  [9.0, 10.0, 'The bread hardened.'],
  [11.0, 13.0, 'The wine turned to metal.'],
  [13.0, 15.0, 'He had all the gold in the world...'],
  [15.0, 17.0, 'and nothing he could eat.'],
];

// One shot: full-frame plate with an optional slow push (Ken Burns).
// x/y/w/h define the plate box; scale/origin drive the push.
const Shot = ({src, scale = 1, origin = '50% 50%', shiftY = 0}) => (
  <div style={{position: 'absolute', inset: 0, overflow: 'hidden'}}>
    <img src={src} alt="" style={{
      width: '100%', height: '100%', objectFit: 'cover',
      transform: `scale(${scale}) translateY(${shiftY}px)`,
      transformOrigin: origin,
    }} />
  </div>
);

const Subtitle = ({t}) => {
  const c = CUES.find(([s, e]) => t >= s && t < e);
  if (!c) return null;
  return (
    <div style={{position: 'absolute', left: 0, top: 636, width: 1280, textAlign: 'center', zIndex: 20, pointerEvents: 'none'}}>
      <span style={{
        fontFamily: SERIF, fontSize: 40, color: '#FFFFFF',
        textShadow: '0 2px 3px rgba(0,0,0,0.85), 0 0 14px rgba(0,0,0,0.7)',
      }}>{c[2]}</span>
    </div>
  );
};

export const MidasReplica = () => {
  const frame = useCurrentFrame();
  const t = frame / 30;
  const inRange = (a, b) => frame >= F(a) && frame < F(b);
  const push = (a, b, from = 1.0, to = 1.05) => interpolate(frame, [F(a), F(b)], [from, to], clamp);

  return (
    <AbsoluteFill style={{backgroundColor: '#1A120B', overflow: 'hidden'}}>
      <Audio src={MIX} />

      {/* 0-1s: wide garden */}
      {inRange(0, 1) && <Shot src={P(1)} scale={push(0, 1, 1.0, 1.03)} origin="60% 60%" />}
      {/* 1-2s: branch + hand */}
      {inRange(1, 2) && <Shot src={P(2)} scale={push(1, 2, 1.0, 1.04)} origin="45% 65%" />}
      {/* 2-4s: close-up surprised */}
      {inRange(2, 4) && <Shot src={P(3)} scale={push(2, 4, 1.0, 1.05)} origin="50% 40%" />}
      {/* 4-5s: branch only — crop P2 to exclude the hand (top-right) */}
      {inRange(4, 5) && <Shot src={P(2)} scale={2.3} origin="35% 70%" />} {/* run 4: measured glove min x = 69.0% (white-pixel bbox); 1.85x/38% 72% gave right edge 71.5% -> sliver remained. 2.3x/35% 70% -> right edge 63.3%, top 39.6%: hand fully out with ~5.7% margin */}
      {/* 5-6s: golden stone */}
      {inRange(5, 6) && <Shot src={P(4)} scale={push(5, 6, 1.0, 1.04)} origin="55% 55%" />}
      {/* 6-8s: smiling indoors */}
      {inRange(6, 8) && <Shot src={P(5)} scale={push(6, 8, 1.0, 1.04)} origin="45% 40%" />}
      {/* 8-9s: throne room wide */}
      {inRange(8, 9) && <Shot src={P(6)} scale={push(8, 9, 1.0, 1.02)} origin="50% 55%" />}
      {/* 9-10s: hand touching bread — hand descends 8px over the beat */}
      {inRange(9, 10) && <Shot src={P(7)} scale={1.02} shiftY={interpolate(frame, [F(9), F(10)], [0, 8], clamp)} />}
      {/* 10-11s: worried close-up, no subtitle */}
      {inRange(10, 11) && <Shot src={P(8)} scale={push(10, 11, 1.0, 1.03)} origin="50% 40%" />}
      {/* 11-13s: goblet */}
      {inRange(11, 13) && <Shot src={P(9)} scale={push(11, 13, 1.0, 1.04)} origin="50% 40%" />}
      {/* 13-14s: table close-up, all gold */}
      {inRange(13, 14) && <Shot src={P(10)} scale={push(13, 14, 1.0, 1.03)} origin="50% 55%" />}
      {/* 14-15s: golden table wide */}
      {inRange(14, 15) && <Shot src={P(11)} scale={push(14, 15, 1.0, 1.03)} origin="60% 55%" />}
      {/* 15-17s: sad close-up */}
      {inRange(15, 17) && <Shot src={P(12)} scale={push(15, 17, 1.0, 1.04)} origin="50% 40%" />}
      {/* 17-20s: wide courtyard, Midas walking away */}
      {inRange(17, 20) && <Shot src={P(13)} scale={push(17, 20, 1.0, 1.04)} origin="55% 60%" />}

      <Subtitle t={t} />
    </AbsoluteFill>
  );
};
