// Entry point Ep33 Green Children ONLY — vertical 1080x1920.
// FRAMES = 2156 from GreenChildren.jsx: (lastEnd 70.06 + 1.8) * 30.
import {registerRoot} from 'remotion';
import React from 'react';
import {Composition} from 'remotion';
import {GreenChildren, EP33_FRAMES} from './GreenChildren';

const Root = () => (
  <>
    <Composition
      id="GreenChildren"
      component={GreenChildren}
      durationInFrames={EP33_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
  </>
);

registerRoot(Root);
