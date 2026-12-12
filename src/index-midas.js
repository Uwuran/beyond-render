// Entry point Midas replica ONLY — 20 s King Midas storybook reconstruction.
// Used by the GitHub Actions chunked render for MidasReplica.
import {registerRoot} from 'remotion';
import React from 'react';
import {Composition} from 'remotion';
import {MidasReplica, MIDAS_FRAMES} from './Midas';

const Root = () => (
  <>
    <Composition
      id="MidasReplica"
      component={MidasReplica}
      durationInFrames={MIDAS_FRAMES}
      fps={30}
      width={1280}
      height={720}
    />
  </>
);

registerRoot(Root);
