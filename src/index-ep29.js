// Entry point Ep29 ONLY — used by the GitHub Actions chunked render for
// Ep29Bloop. The shared src/index.js (Root.jsx) also registers the
// parallel Ep28 workstream (Lake Toba), whose files are still in progress;
// this entry keeps Ep29's render independent of that workstream. It is
// the `entry` input of the "Render (chunked)" workflow (default src/index.js).
import {registerRoot} from 'remotion';
import React from 'react';
import {Composition} from 'remotion';
import {Bloop, EP29_FRAMES} from './Bloop';

const Root = () => (
  <>
    <Composition
      id="Ep29Bloop"
      component={Bloop}
      durationInFrames={EP29_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
  </>
);

registerRoot(Root);
