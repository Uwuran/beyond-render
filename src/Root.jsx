import React from 'react';
import {Composition} from 'remotion';
import {Video, TOTAL_FRAMES} from './Video';
import {Rebuild, REBUILD_FRAMES} from './Rebuild';
import {Iceberg, ICEBERG_FRAMES} from './Iceberg';
import {Antikythera, EP16_FRAMES} from './Antikythera';
import {Nazca, EP17_FRAMES} from './Nazca';
import {Dance, EP18_FRAMES} from './Dance';
import {Baikal, EP20_FRAMES} from './Baikal';
import {LochNess, EP19_FRAMES} from './LochNess';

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
      id="Ep20Baikal"
      component={Baikal}
      durationInFrames={EP20_FRAMES}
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
