import React from 'react';
import {Composition} from 'remotion';
import {ClothingReview, FPS, reviewDuration, type ReviewProps} from './ClothingReview';

const empty: ReviewProps = {code: '', bpm: 120, beats: 29, name: '', nameBeats: [0, 2], music: null, camera: []};

export const Root: React.FC = () => (
  <Composition id="ClothingReview" component={ClothingReview} width={1080} height={1920} fps={FPS} durationInFrames={360}
    defaultProps={empty} calculateMetadata={({props}) => ({durationInFrames: reviewDuration(props, FPS) || 360})} />
);
