// Entry point Ep32 Door to Hell ONLY — vertical 1080x1920, 1627 frames.
import {registerRoot} from 'remotion';
import React from 'react';
import {Composition} from 'remotion';
import {DoorToHell, EP32_FRAMES} from './DoorToHell';

const Root = () => (
  <>
    <Composition
      id="DoorToHell"
      component={DoorToHell}
      durationInFrames={EP32_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
  </>
);

registerRoot(Root);
