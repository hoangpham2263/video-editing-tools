import React from 'react';
import {Composition, registerRoot} from 'remotion';
import {Motion, totalFrames} from './Motion';
import type {MotionProps} from './types';
import sample from './sample.json';

const FPS = 30;

/** Entry riêng cho video dựng từ kịch bản (template mode "motion"), tách khỏi composition "Review" dựng source. */
const Root: React.FC = () =>
  React.createElement(Composition, {
    id: 'Motion',
    component: Motion as unknown as React.FC<Record<string, unknown>>,
    width: 1080,
    height: 1920,
    fps: FPS,
    durationInFrames: FPS * 10,
    defaultProps: sample as unknown as Record<string, unknown>,
    calculateMetadata: ({props}: {props: Record<string, unknown>}) => ({durationInFrames: totalFrames(props as unknown as MotionProps, FPS)}),
  });

registerRoot(Root);
