import React from 'react';
import {Composition} from 'remotion';
import {Video, TOTAL_FRAMES} from './Video';
import {Rebuild, REBUILD_FRAMES} from './Rebuild';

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
    </>
  );
};
