import React from 'react';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame, interpolate, spring} from 'remotion';
import TOKENS from './tokens-ep31.json';

// EP31 — LAKE NYOS, 1986 (Visual Investigation pilot).
// GRAMMAR (lemo-opuscar Visual Investigation, adopted CLEAN-ROOM — no
// prompt text, layout or style element copied; CC BY-NC boundary):
//  - one shared clock: date/time chips on every beat (AUG 22 DAWN ->
//    rewind to AUG 21 9 PM -> AUG 22 MORNING -> 1984 MONOUN -> T+
//    stopwatch at the overturn second); sources converge at one
//    moment/second (the limnic eruption = convergence, B6a);
//  - uncertainty DRAWN: "?" chips, dashed UNKNOWN board, "≈" avoided
//    (numbers here are verified); the trigger stays an open question
//    (B6b: LANDSLIDE? / TREMOR? / NOTHING AT ALL?);
//  - red accent ONLY for match/here-now: THE BREAKING SECOND + the
//    marker ring at the overturn (S9); evidence-map ending (B6b board
//    + B7 loop-back to frame-1 framing); hard cuts; one finding per
//    layout; few words per frame. NO lemo branding/watermark.
// BEYOND IDENTITY KEPT: storybook teal-navy + amber plates (gaya-3D),
// greyscale ONLY for the Monoun evidence insert (B3a); emotional music
// (Anabasis I) + cinematic camera (one planned move per beat, never
// static) + kinetic word-by-word captions (Ep30 v2 lesson).
// FIXES vs Ep30 v2: hero word scale 1.28 -> 1.18 (v2 closed the
// inter-word gap on some frames: "startedtwisting", "wasn'tmagic").
// SCRIPT: 13 sentences, 158 words. VO Kokoro am_adam (Gemini Charon
// still 429 on the 2026-12-12 probe — see report). Mix already
// atempo-1.00887-compensated (public/voice-ep31/mix-final.wav).
// FACTS (Britannica/Wikipedia/NASA Earth Observatory, 2026-12-12):
// 21 Aug 1986, limnic eruption, 1,746 dead, 3,500 livestock, 845
// injured, ~100,000-300,000 t CO2, cloud within 25 km, trigger
// UNKNOWN (landslide suspected), Monoun 1984 same phenomenon 37 dead,
// lake turned red, ~100 m foam column, 25 m wave, degassing pipes
// from 2001. NO graphic bodies anywhere (gore pass).
const SB = TOKENS.sentenceBounds; // [[start,end] x13] seconds
const F = (sec) => Math.round(sec * 30);
export const EP31_FRAMES = 2116; // from tokens: round((68.74+1.8)*30)
const TOTAL = EP31_FRAMES;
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
const wordAtS = (sent, w) => {
  const [s0, s1] = SB[sent - 1];
  const hit = WORDS.find((x) => normW(x.word) === normW(w) && x.start >= s0 - 0.05 && x.start <= s1 + 0.05);
  return hit ? hit.start : null;
};
const punch = (frame, at, len = 8, amp = 0.12) => 1 + amp * ramp(frame, at, len);
const Bg = ({src, grey = false}) => (
  <img src={staticFile(src)} alt="" style={{position: 'absolute', left: 0, top: 0, width: 720, height: 1280, objectFit: 'cover', filter: grey ? 'grayscale(0.85) contrast(0.92)' : 'none'}} />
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
const Bubbles = ({frame, count = 12, frozenFrame = null, left = 0, top = 0, size = 720, height = 1280}) => {
  const fr = frozenFrame !== null ? frozenFrame : frame;
  return (
    <div style={{position: 'absolute', left, top, width: size, height, overflow: 'hidden', pointerEvents: 'none', zIndex: 3}}>
      {Array.from({length: count}).map((_, i) => {
        const rise = ((i * 97 + fr * (0.9 + (i % 4) * 0.35)) % (height + 60)) - 30;
        const x = ((i * 151) % (size - 40)) + 20 + Math.sin(fr / 12 + i * 2.1) * 8;
        const r = 2.5 + (i % 3) * 1.8;
        const o = 0.18 + 0.3 * Math.abs(Math.sin(fr / 16 + i));
        return <div key={i} style={{position: 'absolute', left: 0, top: 0, width: r * 2, height: r * 2, borderRadius: '50%', border: '1.5px solid rgba(200,225,245,0.85)', background: 'rgba(180,215,240,0.12)', opacity: o, transform: `translate(${x}px, ${height - rise}px)`}} />;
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
const SourceGlow = ({frame, frozenFrame = null, left = 160, top = 560, size = 420}) => {
  const fr = frozenFrame !== null ? frozenFrame : frame;
  const pulse = 0.5 + 0.5 * Math.sin(fr / 11);
  return (
    <div style={{position: 'absolute', left, top, width: size, height: size * 1.3, zIndex: 3, pointerEvents: 'none',
      background: 'radial-gradient(ellipse at center, rgba(245,198,107,0.28) 0%, rgba(245,198,107,0.10) 45%, rgba(245,198,107,0) 70%)',
      opacity: 0.55 + 0.45 * pulse}} />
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
const Chip = ({frame, f, children, left, top, color = '#F5C66B', glow = null, out = null, strike = false, size = 25, dashed = false}) => {
  const sc = 0.6 + 0.4 * ramp(frame, f, 12);
  const op = ramp(frame, f, 6);
  if (op <= 0) return null;
  const o = out === null ? 1 : 1 - ramp(frame, out, 12);
  if (o <= 0) return null;
  return (
    <div style={{position: 'absolute', left, top, zIndex: 6, background: 'rgba(6,18,31,0.93)', color, fontFamily: FONT, fontWeight: 800, fontSize: size, padding: '9px 17px', borderRadius: 10, border: `2px ${dashed ? 'dashed' : 'solid'} rgba(245,198,107,0.75)`, opacity: op * o, transform: `scale(${sc})`, whiteSpace: 'nowrap', boxShadow: glow || 'none', textDecoration: strike ? 'line-through' : 'none'}}>{children}</div>
  );
};
const Counter = ({frame, atF, target, label}) => {
  const t = Math.max(0, frame - atF);
  const val = t === 0 ? 0 : Math.round(target * (1 - Math.exp(-t / 8)));
  const sc = 1 + 0.4 * (1 - ramp(frame, atF, 12));
  const op = ramp(frame, atF, 6);
  if (op <= 0) return null;
  return (
    <div style={{position: 'absolute', left: 36, top: 140, zIndex: 6, background: 'rgba(6,18,31,0.93)', color: '#F5C66B', fontFamily: FONT, fontWeight: 800, fontSize: 25, padding: '9px 17px', borderRadius: 10, border: '2px solid rgba(245,198,107,0.75)', opacity: op, transform: `scale(${sc})`, whiteSpace: 'nowrap'}}>
      {val.toLocaleString('en-US')} {label}
    </div>
  );
};
// T+ stopwatch (VI shared clock): frozen at T+0.0s during the 30f freeze
// at the breaking second, then counts up in 0.1 s steps. Red = here-now.
const Stopwatch = ({frame, atF, freezeEndF, left = 36, top = 260}) => {
  if (frame < atF) return null;
  const secs = Math.max(0, (frame - freezeEndF) / 30);
  const op = ramp(frame, atF, 6);
  return (
    <div style={{position: 'absolute', left, top, zIndex: 6, background: 'rgba(6,18,31,0.93)', color: '#FF6B5E', fontFamily: FONT, fontWeight: 800, fontSize: 25, padding: '9px 17px', borderRadius: 10, border: '2px solid rgba(255,107,94,0.75)', opacity: op, whiteSpace: 'nowrap'}}>
      T+{secs.toFixed(1)}s
    </div>
  );
};

// ---------- beat boundaries from sentence starts + J-CUT (+15f) ----------
const BS = SB.map((s) => F(s[0])); // start frame of each sentence
const C2 = BS[1] + 15;   // S2  — B1a -> B1b (aftermath -> rewind to dusk)
const C3 = BS[2] + 15;   // S3  — B1 -> B2a (dusk -> rumble)
const C4 = BS[3] + 15;   // S4  — B2a -> B2b (rumble -> silent morning)
const C5 = BS[4] + 15;   // S5  — B2 -> B3a (morning -> Monoun evidence)
const C6 = BS[5] + 15;   // S6  — B3a -> B3b (Monoun -> volcano theory)
const C7 = BS[6] + 15;   // S7  — B3 -> B4a (theories -> scientists)
const C8 = BS[7] + 15;   // S8  — B4a -> B4b (water sample -> cross-section)
const C9 = BS[8] + 15;   // S9  — B4 -> B5a (mechanism -> THE OVERTURN)
const C10 = BS[9] + 15;  // S10 — B5a -> B5b (overturn -> gas cloud)
const C11 = BS[10] + 15; // S11 — B5 -> B6a (cloud -> mechanism answer)
const C12 = BS[11] + 15; // S12 — B6a -> B6b (answer -> known/unknown board)
const C13 = BS[12] + 15; // S13 — B6 -> B7 (board -> loop-back)
const fOf = (w, fb) => (w != null ? F(w) : fb);
const WKILLED = wordAtS(1, 'killed');
const WPEACEFUL = wordAtS(2, 'peaceful');
const WRUMBLE = wordAtS(3, 'rumble');
const WTHUNDER = wordAtS(3, 'thunder');
const WSILENT = wordAtS(4, 'silent');
const WWOUNDS = wordAtS(4, 'wounds');
const WMONOUN37 = wordAtS(5, '37');
const WLAVA = wordAtS(6, 'lava');
const WASH = wordAtS(6, 'ash');
const WFOUND = wordAtS(7, 'found');
const WBOTTOM = wordAtS(7, 'bottom');
const WFIZZ = wordAtS(8, 'fizz');
const WTURNED = wordAtS(9, 'turned');
const WBURST = wordAtS(9, 'burst');
const W100K = wordAtS(9, '100,000');
const WSLID = wordAtS(10, 'slid');
const WSMOTHER = wordAtS(10, 'smothering');
const W25 = wordAtS(10, '25');
const WLIMNIC = wordAtS(11, 'limnic');
const WEXPLOD = wordAtS(11, 'exploding');
const WTIPPED = wordAtS(12, 'tipped');
const WLANDSLIDE = wordAtS(12, 'landslide');
const WTREMOR = wordAtS(12, 'tremor');
const WNOTHING = wordAtS(12, 'nothing');
const WCURSED = wordAtS(13, 'cursed');
const WPHYS = wordAtS(13, 'physics');
const WHAPPEN = wordAtS(13, 'happened');

// ---------- B1a COLD OPEN (S1): aftermath at dawn. Camera: PUSH-IN FAST.
// Punch on "killed". The impossible detail is frame 1.
const BeatB1a = ({frame}) => {
  const dur = C2;
  const killedF = fOf(WKILLED, 115);
  const pulse = 0.5 + 0.5 * Math.sin(frame / 9);
  return (
    <Stage frame={frame} dur={dur} from={1.30} to={1.55} origin="50% 45%"
      scaleFn={(fr) => punch(fr, killedF, 8)}
      scene={<Bg src="bgimg-ep31/aftermath.jpg" />}>
      <SourceGlow frame={frame} left={200} top={480} />
      <Dust frame={frame} count={20} speed={0.5} tint="pale" />
      <Chip frame={frame} f={-6} left={36} top={140} size={23} glow={`0 0 ${12 + 16 * pulse}px rgba(245,198,107,0.65)`}>A LAKE KILLED 1,746 PEOPLE</Chip>
      <Chip frame={frame} f={BS[0]} left={36} top={200} color="#8FD8C9">AUGUST 22, 1986 — DAWN</Chip>
      <Grade color="rgba(120,60,40,0.10)" opacity={1} />
    </Stage>
  );
};

// ---------- B1b REWIND (S2): the same valley 12 hours earlier, at dusk.
// Camera: LATERAL PAN SLOW + slight pull-back. The clock flips back.
const BeatB1b = ({frame}) => {
  const start = C2;
  const f = frame - start;
  const dur = C3 - start;
  const peacefulF = fOf(WPEACEFUL, 40) - start;
  const panX = mapRange(f, 0, dur, 0, -45);
  return (
    <Stage frame={f} dur={dur} from={1.35} to={1.25} origin="50% 50%" panX={0}
      panFn={() => panX}
      scene={<Bg src="bgimg-ep31/lake-dusk.jpg" />}>
      <Dust frame={f} count={22} speed={0.55} />
      <Chip frame={f} f={-15} left={36} top={140} color="#8FD8C9">◄◄ REWIND — 12 HOURS EARLIER</Chip>
      <Chip frame={f} f={-15} left={36} top={200} color="#8FD8C9">AUGUST 21, 1986 — 9 PM</Chip>
      <Chip frame={f} f={peacefulF} left={36} top={260}>IT LOOKED PEACEFUL</Chip>
      <Grade color="rgba(245,200,120,0.06)" opacity={1} />
    </Stage>
  );
};
const BeatB1 = ({frame}) => (frame < C2 ? <BeatB1a frame={frame} /> : <BeatB1b frame={frame} />);

// ---------- B2a RUMBLE (S3): same dusk lake, tighter crop, the ground
// shakes. Camera: PUSH-IN + tremor shake on "rumble"/"thunder".
const BeatB2a = ({frame}) => {
  const start = C3;
  const f = frame - start;
  const dur = C4 - start;
  const rumbleF = fOf(WRUMBLE, 30) - start;
  const thunderF = fOf(WTHUNDER, 70) - start;
  const shake = (fr) => {
    if (fr < rumbleF) return 1;
    return 1 + 0.04 * Math.sin(fr * 2.2) * ramp(fr, rumbleF, 10);
  };
  return (
    <Stage frame={f} dur={dur} from={1.45} to={1.60} origin="50% 60%"
      scaleFn={(fr) => punch(fr, rumbleF, 8, 0.10) * punch(fr, thunderF, 8, 0.08) * shake(fr)}
      scene={<Bg src="bgimg-ep31/lake-dusk.jpg" />}>
      <WindStreaks frame={f} count={16} speed={1.5} />
      <Dust frame={f} count={18} speed={0.6} tint="pale" />
      <Chip frame={f} f={rumbleF} left={36} top={140}>A RUMBLE LIKE THUNDER</Chip>
      <Chip frame={f} f={thunderF} left={36} top={200} color="#8FD8C9">THE GROUND ITSELF SHOOK</Chip>
      <Grade color="rgba(20,40,90,0.12)" opacity={1} />
    </Stage>
  );
};

// ---------- B2b SILENT MORNING (S4): empty street, cold fire. Camera:
// DOLLY-IN SLOW. The wind bed is OFF here — the silence is the story.
const BeatB2b = ({frame}) => {
  const start = C4;
  const f = frame - start;
  const dur = C5 - start;
  const silentF = fOf(WSILENT, 20) - start;
  const woundsF = fOf(WWOUNDS, 120) - start;
  const deadF = fOf(wordAtS(4, '1,746'), 60) - start;
  return (
    <Stage frame={f} dur={dur} from={1.25} to={1.50} origin="50% 50%"
      scaleFn={(fr) => punch(fr, silentF, 8)}
      scene={<Bg src="bgimg-ep31/silent-street.jpg" />}>
      <Dust frame={f} count={16} speed={0.35} tint="pale" />
      <Counter frame={f} atF={deadF} target={1746} label="DEAD" />
      <Chip frame={f} f={silentF} left={36} top={200} color="#8FD8C9">BY MORNING, THE VALLEY WAS SILENT</Chip>
      <Chip frame={f} f={woundsF} left={36} top={260}>NO WOUNDS. NO STRUGGLE.</Chip>
      <Grade color="rgba(20,40,90,0.15)" opacity={1} />
    </Stage>
  );
};
const BeatB2 = ({frame}) => (frame < C4 ? <BeatB2a frame={frame} /> : <BeatB2b frame={frame} />);

// ---------- B3a EVIDENCE (S5): Lake Monoun, 1984 — the same way.
// GREYSCALE insert (the only grey in the film = evidence). Camera:
// PULL-BACK SLOW (the past recedes).
const BeatB3a = ({frame}) => {
  const start = C5;
  const f = frame - start;
  const dur = C6 - start;
  const n37F = fOf(WMONOUN37, 40) - start;
  return (
    <Stage frame={f} dur={dur} from={1.35} to={1.10} origin="50% 50%"
      scene={<Bg src="bgimg-ep31/monoun.jpg" grey />}>
      <Dust frame={f} count={14} speed={0.35} tint="pale" />
      <Chip frame={f} f={-15} left={36} top={140} color="#B9C4CC">EVIDENCE — LAKE MONOUN, 1984</Chip>
      <Chip frame={f} f={n37F} left={36} top={200} color="#B9C4CC">37 DEAD — THE SAME WAY</Chip>
      <Grade color="rgba(120,120,120,0.10)" opacity={1} />
    </Stage>
  );
};

// ---------- B3b THEORY (S6): the volcano suspect, struck through the
// moment the VO says no lava came. Camera: TRACKING PAN along the slope.
const BeatB3b = ({frame}) => {
  const start = C6;
  const f = frame - start;
  const dur = C7 - start;
  const lavaF = fOf(WLAVA, 60) - start;
  const ashF = fOf(WASH, 100) - start;
  const panX = mapRange(f, 0, dur, -20, -55);
  return (
    <Stage frame={f} dur={dur} from={1.20} to={1.35} origin="50% 50%" panX={0}
      panFn={() => panX}
      scene={<Bg src="bgimg-ep31/volcano.jpg" />}>
      <Dust frame={f} count={18} speed={0.45} tint="pale" />
      <WindStreaks frame={f} count={8} speed={0.6} opacity={0.16} />
      <Chip frame={f} f={-15} left={36} top={140} out={lavaF}>SUSPECT — A VOLCANO?</Chip>
      <Chip frame={f} f={lavaF} left={36} top={140} color="#FF6B5E" strike>SUSPECT — A VOLCANO?</Chip>
      <Chip frame={f} f={ashF} left={36} top={200} color="#8FD8C9">NO ASH FELL</Chip>
      <Grade color="rgba(20,40,90,0.15)" opacity={1} />
    </Stage>
  );
};
const BeatB3 = ({frame}) => (frame < C6 ? <BeatB3a frame={frame} /> : <BeatB3b frame={frame} />);

// ---------- B4a SCIENTISTS (S7): the water sample, held to the light.
// Camera: DOLLY-IN on the bottle. Punch on "found" (re-hook).
const BeatB4a = ({frame}) => {
  const start = C7;
  const f = frame - start;
  const dur = C8 - start;
  const foundF = fOf(WFOUND, 60) - start;
  const bottomF = fOf(WBOTTOM, 110) - start;
  return (
    <Stage frame={f} dur={dur} from={1.20} to={1.45} origin="50% 50%"
      scaleFn={(fr) => punch(fr, foundF, 8)}
      scene={<Bg src="bgimg-ep31/water.jpg" />}>
      <Dust frame={f} count={18} speed={0.5} />
      <Chip frame={f} f={-15} left={36} top={140}>SCIENTISTS TESTED THE LAKE</Chip>
      <Chip frame={f} f={foundF} left={36} top={200}>FOUND THE KILLER</Chip>
      <Chip frame={f} f={bottomF} left={36} top={260} color="#8FD8C9">AT THE BOTTOM</Chip>
      <Grade color="rgba(245,200,120,0.06)" opacity={1} />
    </Stage>
  );
};

// ---------- B4b CROSS-SECTION (S8): the lake cut open — gas trapped in
// the deep water. Camera: CRANE-DOWN through the cut. Bubbles rise.
const BeatB4b = ({frame}) => {
  const start = C8;
  const f = frame - start;
  const dur = C9 - start;
  const fizzF = fOf(WFIZZ, 100) - start;
  return (
    <Stage frame={f} dur={dur} from={1.15} to={1.40} origin="50% 50%" panY={25} panYFrom={-25}
      scene={<Bg src="bgimg-ep31/cross-section.jpg" />}>
      <Bubbles frame={f} count={14} />
      <Dust frame={f} count={14} speed={0.4} tint="pale" />
      <Chip frame={f} f={-15} left={36} top={140} color="#8FD8C9">GAS TRAPPED BELOW</Chip>
      <Chip frame={f} f={fizzF} left={36} top={200}>FIZZ IN A SEALED BOTTLE</Chip>
      <Grade color="rgba(20,60,110,0.10)" opacity={1} />
    </Stage>
  );
};
const BeatB4 = ({frame}) => (frame < C8 ? <BeatB4a frame={frame} /> : <BeatB4b frame={frame} />);

// ---------- B5a THE OVERTURN (S9): TEMUKAN DETIK RUSAKNYA. Freeze 30f
// at "turned" + slow replay, pulsing red marker on the surface break,
// T+ stopwatch frozen at T+0.0s, 100,000-tonne counter. Camera: PUSH-IN
// FAST, then the freeze holds the frame (only the marker + stopwatch
// move — the one living thing during the freeze).
const BeatB5a = ({frame}) => {
  const start = C9;
  const f = frame - start;
  const dur = C10 - start;
  const turnedF = fOf(WTURNED, 30) - start;
  const freezeEnd = turnedF + 30;
  const frozen = f >= turnedF;
  const burstF = fOf(WBURST, 90) - start;
  const k100F = fOf(W100K, 100) - start;
  const scaleAt = (fr) => {
    if (fr < turnedF) return 1.15 + 0.15 * ramp(fr, 0, turnedF);
    if (fr < freezeEnd) return 1.30;
    return 1.30 + 0.15 * ramp(fr, freezeEnd, dur - freezeEnd);
  };
  return (
    <Stage frame={f} dur={dur} from={1.0} to={1.0} origin="50% 45%"
      scaleFn={scaleAt}
      scene={<Bg src="bgimg-ep31/overturn.jpg" />}>
      <WindStreaks frame={f} count={16} speed={1.3} frozenFrame={frozen ? turnedF : null} />
      <Dust frame={f} count={16} speed={0.4} frozenFrame={frozen ? turnedF : null} />
      <Marker frame={f} atF={turnedF} left={360} top={620} />
      <Counter frame={f} atF={k100F} target={100000} label="TONNES OF CO2" />
      <Chip frame={f} f={turnedF} left={36} top={200} color="#FF6B5E">THE BREAKING SECOND</Chip>
      <Stopwatch frame={f} atF={turnedF} freezeEndF={freezeEnd} />
      <Chip frame={f} f={burstF} left={36} top={320} color="#8FD8C9">THE LAKE TURNED OVER</Chip>
      <Grade color="rgba(20,40,90,0.12)" opacity={1} />
    </Stage>
  );
};

// ---------- B5b THE CLOUD (S10): the gas slides down the valleys.
// Camera: TRACKING PAN following the cloud. Dust + faint streaks drift.
const BeatB5b = ({frame}) => {
  const start = C10;
  const f = frame - start;
  const dur = C11 - start;
  const slidF = fOf(WSLID, 20) - start;
  const smotherF = fOf(WSMOTHER, 60) - start;
  const kmF = fOf(W25, 90) - start;
  const panX = mapRange(f, 0, dur, -10, -70);
  return (
    <Stage frame={f} dur={dur} from={1.20} to={1.35} origin="50% 50%" panX={0}
      panFn={() => panX}
      scene={<Bg src="bgimg-ep31/cloud.jpg" />}>
      <Dust frame={f} count={22} speed={0.7} tint="pale" />
      <WindStreaks frame={f} count={10} speed={0.5} opacity={0.14} />
      <Counter frame={f} atF={kmF} target={25} label="KM" />
      <Chip frame={f} f={slidF} left={36} top={200} color="#8FD8C9">THE CLOUD SLID DOWN</Chip>
      <Chip frame={f} f={smotherF} left={36} top={260}>SMOTHERING EVERYTHING</Chip>
      <Grade color="rgba(20,40,90,0.15)" opacity={1} />
    </Stage>
  );
};
const BeatB5 = ({frame}) => (frame < C10 ? <BeatB5a frame={frame} /> : <BeatB5b frame={frame} />);

// ---------- B6a MECHANISM ANSWER (S11): the cross-section again, tighter
// — the convergence. All the evidence meets here: one word, "limnic".
// Camera: PUSH-IN SLOW + gentle arc.
const BeatB6a = ({frame}) => {
  const start = C11;
  const f = frame - start;
  const dur = C12 - start;
  const limnicF = fOf(WLIMNIC, 30) - start;
  const explodF = fOf(WEXPLOD, 70) - start;
  const arc = mapRange(f, 0, dur, -20, 20);
  return (
    <Stage frame={f} dur={dur} from={1.30} to={1.50} origin="50% 40%" panX={0}
      panFn={() => arc}
      scaleFn={(fr) => punch(fr, limnicF, 8)}
      scene={<Bg src="bgimg-ep31/cross-section.jpg" />}>
      <Bubbles frame={f} count={10} />
      <Dust frame={f} count={16} speed={0.4} tint="pale" />
      <Chip frame={f} f={limnicF} left={36} top={140}>A LIMNIC ERUPTION</Chip>
      <Chip frame={f} f={explodF} left={36} top={200} color="#8FD8C9">A LAKE EXPLODING FROM THE INSIDE</Chip>
      <Grade color="rgba(245,166,35,0.08)" opacity={1} />
    </Stage>
  );
};

// ---------- B6b EVIDENCE MAP (S12): the pipes of today + the board.
// KNOWN (ticked) vs UNKNOWN (dashed, "?") — the one detail still
// unexplained. Camera: PULL-BACK (scale reveal of the solution).
const BeatB6b = ({frame}) => {
  const start = C12;
  const f = frame - start;
  const dur = C13 - start;
  const tippedF = fOf(WTIPPED, 20) - start;
  const landF = fOf(WLANDSLIDE, 60) - start;
  const tremorF = fOf(WTREMOR, 95) - start;
  const nothingF = fOf(WNOTHING, 130) - start;
  return (
    <Stage frame={f} dur={dur} from={1.35} to={1.10} origin="50% 50%"
      scene={<Bg src="bgimg-ep31/pipes.jpg" />}>
      <Dust frame={f} count={18} speed={0.5} />
      <Chip frame={f} f={-15} left={36} top={140} color="#8FD8C9">KNOWN ✓ — LIMNIC ERUPTION</Chip>
      <Chip frame={f} f={tippedF} left={36} top={200} color="#F5C66B" dashed>UNKNOWN ? — WHAT TIPPED IT OVER</Chip>
      <Chip frame={f} f={landF} left={36} top={260} size={21}>LANDSLIDE?</Chip>
      <Chip frame={f} f={tremorF} left={240} top={260} size={21}>TREMOR?</Chip>
      <Chip frame={f} f={nothingF} left={420} top={260} size={21}>NOTHING AT ALL?</Chip>
      <Grade color="rgba(245,200,120,0.06)" opacity={1} />
    </Stage>
  );
};
const BeatB6 = ({frame}) => (frame < C12 ? <BeatB6a frame={frame} /> : <BeatB6b frame={frame} />);

// ---------- B7 LOOP-BACK (S13): the aftermath again, settling to frame
// 1's EXACT framing (scale 1.30, origin 50% 45%). Freeze-orbit at the
// end. The question is the last thing heard.
const BeatB7 = ({frame}) => {
  const start = C13;
  const f = frame - start;
  const dur = TOTAL - start;
  const s13F = BS[12] - start;
  const frozen = f >= s13F;
  const cursedF = fOf(WCURSED, 60) - start;
  const physF = fOf(WPHYS, 110) - start;
  const happenF = fOf(WHAPPEN, 150) - start;
  const trailScale = (() => {
    if (f < 1) return 1.30;
    return 1.34 - 0.04 * ramp(f, 1, 12);
  })();
  const arc = mapRange(f, 0, dur, -40, 40);
  return (
    <AbsoluteFill style={{overflow: 'hidden', backgroundColor: '#0A1E2A'}}>
      <div style={{position: 'absolute', inset: 0, transform: `scale(${trailScale}) translate(${arc}px, 0px)`, transformOrigin: '50% 45%'}}>
        <Bg src="bgimg-ep31/aftermath.jpg" />
      </div>
      <SourceGlow frame={f} frozenFrame={frozen ? s13F : null} left={200} top={480} />
      <Dust frame={f} count={20} speed={0.5} frozenFrame={frozen ? s13F : null} tint="pale" />
      <Chip frame={f} f={cursedF} left={36} top={140}>IT WASN'T CURSED</Chip>
      <Chip frame={f} f={physF} left={36} top={200} color="#8FD8C9">IT WAS PHYSICS</Chip>
      <Chip frame={f} f={happenF} left={36} top={260} size={23}>WHAT DO YOU THINK HAPPENED?</Chip>
      <Grade color="rgba(245,166,35,0.08)" opacity={1} />
    </AbsoluteFill>
  );
};

// ---------- captions KINETIC (Ep30 v2 system; hero scale 1.18, not 1.28:
// v2 closed the inter-word gap on some frames). Base fontSize 38 in the
// 720-stage = 57px at 1080p (RS7 5.28% >= 5.2%).
const normWord = (s) => s.toLowerCase().replace(/[^a-z0-9']/g, '');
const HERO_STYLE = {
  killed: {color: '#F5C66B', textShadow: '0 0 12px rgba(245,198,107,0.8)'},
  peaceful: {color: '#F5C66B', textShadow: '0 0 12px rgba(245,198,107,0.8)'},
  thunder: {color: '#F5C66B', textShadow: '0 0 12px rgba(245,198,107,0.8)'},
  silent: {color: '#F5C66B', textShadow: '0 0 12px rgba(245,198,107,0.8)'},
  volcano: {color: '#F5C66B', textShadow: '0 0 12px rgba(245,198,107,0.8)'},
  found: {color: '#F5C66B', textShadow: '0 0 12px rgba(245,198,107,0.8)'},
  burst: {color: '#F5C66B', textShadow: '0 0 12px rgba(245,198,107,0.8)'},
  limnic: {color: '#F5C66B', textShadow: '0 0 12px rgba(245,198,107,0.8)'},
  landslide: {color: '#F5C66B', textShadow: '0 0 12px rgba(245,198,107,0.8)'},
  cursed: {color: '#F5C66B', textShadow: '0 0 12px rgba(245,198,107,0.8)'},
  physics: {color: '#F5C66B', textShadow: '0 0 12px rgba(245,198,107,0.8)'},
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
    const heroNow = words.some((w) => tSec >= w.start && tSec < w.end && HERO_STYLE[normWord(w.text)]);
    const p = spring({frame: frame - chunks[ci].a, fps: 30, config: {damping: 12, stiffness: 200, mass: 0.6}});
    return (
      <div style={{fontFamily: FONT, fontWeight: 800, fontSize: 38, color: '#ffffff', textAlign: 'center', padding: '7px 16px', backgroundColor: 'rgba(28,28,32,0.58)', borderRadius: 12, boxShadow: '0 2px 12px rgba(0,0,0,0.45)', maxWidth: 560, transform: `scale(${0.92 + 0.08 * Math.min(1, p)}) translateY(${heroNow ? -6 : 0}px)`, opacity}}>
        {words.map((w, i) => {
          const wf = F(w.start);
          const wp = spring({frame: frame - wf, fps: 30, config: {damping: 11, stiffness: 280, mass: 0.5}});
          const isCurrent = tSec >= w.start && tSec < w.end;
          const isUpcoming = tSec < w.start;
          const hero = HERO_STYLE[normWord(w.text)];
          const sc = (0.4 + 0.6 * wp) * (hero && isCurrent ? 1.18 : 1);
          return (
            <span key={i}>
              {i > 0 ? ' ' : ''}
              <span style={{display: 'inline-block', padding: '0 5px', borderRadius: 6, backgroundColor: isCurrent ? 'rgba(255,255,255,0.20)' : 'transparent', color: hero ? hero.color : (isUpcoming ? 'rgba(255,255,255,0.82)' : '#ffffff'), textShadow: hero ? hero.textShadow : 'none', transform: `scale(${sc}) translateY(${(1 - wp) * 8}px)`}}>{w.text}</span>
            </span>
          );
        })}
      </div>
    );
  };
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

export const LakeNyos = () => {
  const frame = useCurrentFrame();
  let beat = null;
  if (frame < C3) beat = <BeatB1 frame={frame} />;
  else if (frame < C5) beat = <BeatB2 frame={frame} />;
  else if (frame < C7) beat = <BeatB3 frame={frame} />;
  else if (frame < C9) beat = <BeatB4 frame={frame} />;
  else if (frame < C11) beat = <BeatB5 frame={frame} />;
  else if (frame < C13) beat = <BeatB6 frame={frame} />;
  else beat = <BeatB7 frame={frame} />;
  return (
    <AbsoluteFill style={{backgroundColor: '#000'}}>
      <style>{`@font-face { font-family: 'Montserrat'; src: url(${FONT_URL}) format('truetype'); font-weight: 800; font-style: normal; font-display: swap; }`}</style>
      <div style={{position: 'absolute', width: 720, height: 1280, transform: 'scale(1.5)', transformOrigin: 'top left'}}>
        {beat}
        <Grain frame={frame} />
        <Captions />
      </div>
      <Audio src={staticFile('voice-ep31/mix-final.wav')} volume={1} />
    </AbsoluteFill>
  );
};
