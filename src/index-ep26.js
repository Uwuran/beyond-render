// Entry point Ep26 ONLY — used by the GitHub Actions chunked render for
// Ep26Popcorn. The shared src/index.js (Root.jsx) also registers other
// parallel workstreams; this entry keeps Ep26's render independent of
// them. It is the `entry` input of the "Render (chunked)" workflow
// (default src/index.js).
import {registerRoot} from 'remotion';
import React from 'react';
import {Composition} from 'remotion';
import {Popcorn, EP26_FRAMES} from './Popcorn';

const Root = () => (
  <>
    <Composition
      id="Ep26Popcorn"
      component={Popcorn}
      durationInFrames={EP26_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
  </>
);

registerRoot(Root);
