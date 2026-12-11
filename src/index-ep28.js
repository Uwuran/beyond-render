// Entry point Ep28 ONLY — used by the GitHub Actions chunked render for
// Ep28Toba. The shared src/index.js (Root.jsx) also registers the
// parallel Ep29 workstream (the-bloop), whose files are still in progress;
// this entry keeps Ep28's render independent of that workstream. It is
// the `entry` input of the "Render (chunked)" workflow (default src/index.js).
import {registerRoot} from 'remotion';
import React from 'react';
import {Composition} from 'remotion';
import {Toba, EP28_FRAMES} from './Toba';

const Root = () => (
  <>
    <Composition
      id="Ep28Toba"
      component={Toba}
      durationInFrames={EP28_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
  </>
);

registerRoot(Root);
