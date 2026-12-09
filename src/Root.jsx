import React from 'react';
import {Composition} from 'remotion';
import {Video, TOTAL_FRAMES} from './Video';
import {Rebuild, REBUILD_FRAMES} from './Rebuild';
import {Iceberg, ICEBERG_FRAMES} from './Iceberg';
import {Antikythera, EP16_FRAMES} from './Antikythera';
import {Nazca, EP17_FRAMES} from './Nazca';
import {Dance, EP18_FRAMES} from './Dance';
import {Baikal, EP20_FRAMES} from './Baikal';
import {CrookedForest, EP21_FRAMES} from './CrookedForest';
import {EmuWar, EP22_FRAMES} from './EmuWar';
import {LochNess, EP19_FRAMES} from './LochNess';
import {Kelimutu, EP23_FRAMES} from './Kelimutu';
import {KawahIjen, EP25_FRAMES} from './KawahIjen';
// NOTE 2026-12-06 (Ep20): Ep20Baikal is RE-REGISTERED — the Ep19 workstream
// unregistered it because the @remotion/three deps were not committed yet.
// The Ep20 commit now includes Baikal.jsx + tokens-ep20.json + the three.js
// deps in package.json/lock, so the bundle works (verified locally:
// Ep20Baikal 1906 frames with real tokens).

export const Root = () => {
  return (
    <>
    <Composition
      id="CentennialLightBulb"
      component={Video}
      durationInFrames={TOTAL_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="CentennialRebuild"
      component={Rebuild}
      durationInFrames={REBUILD_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="IcebergCrossSection"
      component={Iceberg}
      durationInFrames={ICEBERG_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="Ep16Antikythera"
      component={Antikythera}
      durationInFrames={EP16_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="Ep17Nazca"
      component={Nazca}
      durationInFrames={EP17_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="Ep18Dance"
      component={Dance}
      durationInFrames={EP18_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="Ep19LochNess"
      component={LochNess}
      durationInFrames={EP19_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="Ep20Baikal"
      component={Baikal}
      durationInFrames={EP20_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="Ep21CrookedForest"
      component={CrookedForest}
      durationInFrames={EP21_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="Ep22EmuWar"
      component={EmuWar}
      durationInFrames={EP22_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="Ep23Kelimutu"
      component={Kelimutu}
      durationInFrames={EP23_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="Ep25KawahIjen"
      component={KawahIjen}
      durationInFrames={EP25_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
    </>
  );
};
