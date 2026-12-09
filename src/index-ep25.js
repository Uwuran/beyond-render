// Entry point Ep25 ONLY — used by the GitHub Actions chunked render for
// Ep25KawahIjen. The shared src/index.js (Root.jsx) also registers the
// parallel Ep24 workstream (Tunguska), whose files are still in progress;
// this entry keeps Ep25's render independent of that workstream. It is
// the `entry` input of the "Render (chunked)" workflow (default src/index.js).
import {registerRoot} from 'remotion';
import React from 'react';
import {Composition} from 'remotion';
import {KawahIjen, EP25_FRAMES} from './KawahIjen';

const Root = () => (
  <>
    <Composition
      id="Ep25KawahIjen"
      component={KawahIjen}
      durationInFrames={EP25_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
  </>
);

registerRoot(Root);
