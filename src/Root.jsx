import React from 'react';
import {Composition} from 'remotion';
import {Video, TOTAL_FRAMES} from './Video';
import {Rebuild, REBUILD_FRAMES} from './Rebuild';
import {Iceberg, ICEBERG_FRAMES} from './Iceberg';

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
    </>
  );
};
