// Entry point Ep31 v2 ONLY — Visual Investigation ASLI.
// Used by the GitHub Actions chunked render for Ep31LakeNyosV2.
// Ep31 v1 entry (index-ep31.js) stays intact on disk.
import {registerRoot} from 'remotion';
import React from 'react';
import {Composition} from 'remotion';
import {LakeNyosV2, EP31V2_FRAMES} from './LakeNyosV2';

const Root = () => (
  <>
    <Composition
      id="Ep31LakeNyosV2"
      component={LakeNyosV2}
      durationInFrames={EP31V2_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
  </>
);

registerRoot(Root);
