import type { DetailedHTMLProps, HTMLAttributes } from 'react';

type ElevenLabsConvaiElement = DetailedHTMLProps<HTMLAttributes<HTMLElement>, HTMLElement> & {
  'agent-id': string;
};

declare global {
  namespace JSX {
    interface IntrinsicElements {
      'elevenlabs-convai': ElevenLabsConvaiElement;
    }
  }
}

declare module 'react' {
  namespace JSX {
    interface IntrinsicElements {
      'elevenlabs-convai': ElevenLabsConvaiElement;
    }
  }
}

export {};
