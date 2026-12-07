// StyleX design tokens. Compile with the StyleX bundler (see README.md).
import * as stylex from '@stylexjs/stylex';

export const colors = stylex.defineVars({
  navy: '#0B2545',
  blue: '#103A74',
  teal: '#3DC9C0',
  orange: '#FF7A00',
  bg: '#F7F9FB',
  muted: '#5b6b82',
  border: '#e3e9f1',
  white: '#ffffff',
  danger: '#c0392b',
});

export const radius = stylex.defineVars({ sm: '8px', md: '12px', lg: '16px' });