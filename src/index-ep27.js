// Entry point Ep27 ONLY — used by the GitHub Actions chunked render for
// Ep27Voynich. The shared src/index.js (Root.jsx) also registers the
// parallel Ep26 workstream (popcorn), whose files are still in progress;
// this entry keeps Ep27's render independent of that workstream. It is
// the `entry` input of the "Render (chunked)" workflow (default src/index.js).
import {registerRoot} from 'remotion';
import React from 'react';
import {Composition} from 'remotion';
import {Voynich, EP27_FRAMES} from './Voynich';

const Root = () => (
  <>
    <Composition
      id="Ep27Voynich"
      component={Voynich}
      durationInFrames={EP27_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
  </>
);

registerRoot(Root);
