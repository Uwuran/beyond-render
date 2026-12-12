// Entry point Ep30 v2 ONLY — used by the GitHub Actions chunked render for
// Ep30TacomaV2. v1 (Ep30Tacoma, src/index-ep30.js) stays intact on disk.
import {registerRoot} from 'remotion';
import React from 'react';
import {Composition} from 'remotion';
import {TacomaV2, EP30_FRAMES} from './TacomaV2';

const Root = () => (
  <>
    <Composition
      id="Ep30TacomaV2"
      component={TacomaV2}
      durationInFrames={EP30_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
  </>
);

registerRoot(Root);
