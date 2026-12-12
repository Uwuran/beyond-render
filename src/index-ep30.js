// Entry point Ep30 ONLY — used by the GitHub Actions chunked render for
// Ep30Tacoma. The shared src/index.js (Root.jsx) also registers the
// parallel Ep28 workstream (Lake Toba), whose files are still in progress;
// this entry keeps Ep30's render independent of that workstream. It is
// the `entry` input of the "Render (chunked)" workflow (default src/index.js).
import {registerRoot} from 'remotion';
import React from 'react';
import {Composition} from 'remotion';
import {Tacoma, EP30_FRAMES} from './Tacoma';

const Root = () => (
  <>
    <Composition
      id="Ep30Tacoma"
      component={Tacoma}
      durationInFrames={EP30_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
  </>
);

registerRoot(Root);
