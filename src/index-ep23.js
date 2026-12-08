// Entry point Ep23 ONLY — used by the GitHub Actions chunked render for
// Ep23Kelimutu. The shared src/index.js (Root.jsx) currently also
// registers the parallel Ep22 workstream (EmuWar), whose tokens file was
// still being produced when Ep23 rendered; this entry keeps Ep23's render
// independent of that workstream. It is the `entry` input of the
// "Render (chunked)" workflow (default src/index.js).
import {registerRoot} from 'remotion';
import React from 'react';
import {Composition} from 'remotion';
import {Kelimutu, EP23_FRAMES} from './Kelimutu';

const Root = () => (
  <>
    <Composition
      id="Ep23Kelimutu"
      component={Kelimutu}
      durationInFrames={EP23_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
  </>
);

registerRoot(Root);
