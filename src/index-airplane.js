// Entry point AIRPLANE REBUILD ONLY — used by the GitHub Actions
// chunked render for Airplane. The shared src/index.js (Root.jsx)
// also registers other parallel workstreams; this entry keeps the
// rebuild's render independent. It is the `entry` input of the
// "Render (chunked)" workflow (default src/index.js).
import {registerRoot} from 'remotion';
import React from 'react';
import {Composition} from 'remotion';
import {Airplane, AIRPLANE_FRAMES} from './Airplane';

const Root = () => (
  <>
    <Composition
      id="Airplane"
      component={Airplane}
      durationInFrames={AIRPLANE_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
  </>
);

registerRoot(Root);
