import {AbsoluteFill, OffthreadVideo, staticFile} from 'remotion';
import {theme} from '../../theme';

export const LiveCapture: React.FC<{src: string}> = ({src}) => (
  <AbsoluteFill style={{background: theme.paper}}>
    <OffthreadVideo
      src={staticFile(src)}
      muted
      style={{width: '100%', height: '100%', objectFit: 'cover'}}
    />
  </AbsoluteFill>
);
