import React from 'react';
import {Composition} from 'remotion';
import {AngleTurn, angleDuration, type AngleProps} from './AngleTurn';

const empty: AngleProps = {code: '', bpm: 120, music: null, shots: [], end: {beats: 6, name: '', price: '', cta: ''}};

export const Root: React.FC = () => (
  <Composition id="AngleTurn" component={AngleTurn} width={1080} height={1920} fps={30} durationInFrames={450}
    defaultProps={empty} calculateMetadata={({props}) => ({durationInFrames: angleDuration(props, 30)})} />
);
