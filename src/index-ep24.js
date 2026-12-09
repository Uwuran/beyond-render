// Entry point Ep24 ONLY — used by the GitHub Actions chunked render for
// Ep24Tunguska. The shared src/index.js (Root.jsx) also registers other
// workstreams; this entry keeps Ep24's render independent. It is the
// `entry` input of the "Render (chunked)" workflow (default src/index.js).
import {registerRoot} from 'remotion';
import React from 'react';
import {Composition} from 'remotion';
import {Tunguska, EP24_FRAMES} from './Tunguska';

const Root = () => (
  <>
    <Composition
      id="Ep24Tunguska"
      component={Tunguska}
      durationInFrames={EP24_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
  </>
);

registerRoot(Root);
