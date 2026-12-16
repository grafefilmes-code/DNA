import React from 'react';
import {Composition} from 'remotion';
import {Teaser} from './Teaser';
import {Historia, HIST_TOTAL} from './Historia';

export const Root: React.FC = () => (
  <>
    <Composition id="Opcao1-Teaser" component={Teaser} durationInFrames={450} fps={30} width={1920} height={1080} />
    <Composition id="Opcao2-Historia" component={Historia} durationInFrames={HIST_TOTAL} fps={30} width={1920} height={1080} />
  </>
);
