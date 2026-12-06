import React from 'react';
import {Composition} from 'remotion';
import {Video, TOTAL_FRAMES} from './Video';
import {Rebuild, REBUILD_FRAMES} from './Rebuild';
import {Iceberg, ICEBERG_FRAMES} from './Iceberg';
import {Antikythera, EP16_FRAMES} from './Antikythera';
import {Nazca, EP17_FRAMES} from './Nazca';
import {Dance, EP18_FRAMES} from './Dance';
import {LochNess, EP19_FRAMES} from './LochNess';
// NOTE 2026-12-06 (Ep19 fix): Ep20Baikal is NOT registered here yet —
// Baikal.jsx imports @remotion/three, whose deps are not committed, so
// registering it breaks the Actions bundle for every composition.
// Re-register Ep20Baikal when the Ep20 workstream commits Baikal.jsx +
// tokens-ep20.json + the three.js deps in package.json/lock.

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
    </>
  );
};
