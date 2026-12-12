// Entry point Ep31 ONLY — used by the GitHub Actions chunked render for
// Ep31LakeNyos. Ep30 entries stay intact on disk.
import {registerRoot} from 'remotion';
import React from 'react';
import {Composition} from 'remotion';
import {LakeNyos, EP31_FRAMES} from './LakeNyos';

const Root = () => (
  <>
    <Composition
      id="Ep31LakeNyos"
      component={LakeNyos}
      durationInFrames={EP31_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
  </>
);

registerRoot(Root);
