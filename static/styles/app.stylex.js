// Component styles. Every class used by the templates is defined here with stylex.create.
import * as stylex from '@stylexjs/stylex';
import { colors, radius } from './tokens.stylex.js';

export const styles = stylex.create({
  body: { margin: 0, fontFamily: 'Inter, system-ui, sans-serif', backgroundColor: colors.bg, color: colors.navy, lineHeight: 1.55 },
  container: { width: 'min(1100px, 92%)', marginInline: 'auto' },
  muted: { color: colors.muted },
  card: { backgroundColor: colors.white, border: `1px solid ${colors.border}`, borderRadius: radius.lg, padding: '22px', color: colors.navy, textDecoration: 'none' },
  btn: { display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '10px 18px', borderRadius: radius.md, fontWeight: 600, border: '2px solid transparent', cursor: 'pointer', fontSize: '0.95rem', textDecoration: 'none' },
  btnPrimary: { backgroundColor: colors.blue, color: colors.white },
  btnGhost: { backgroundColor: 'transparent', color: colors.blue },
  btnOutline: { borderColor: colors.blue, color: colors.blue, backgroundColor: colors.white },
  btnDanger: { color: colors.danger },
  btnLg: { padding: '14px 24px', fontSize: '1.05rem' },
  focusRing: { outlineStyle: 'solid', outlineWidth: '3px', outlineColor: colors.teal, outlineOffset: '2px' },
  grid3: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '18px' },
  grid4: { display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '14px' },
  table: { width: '100%', borderCollapse: 'collapse', backgroundColor: colors.white, borderRadius: radius.md },
  flashError: { backgroundColor: '#fdecea', color: colors.danger, padding: '10px 14px', borderRadius: radius.sm },
  flashSuccess: { backgroundColor: '#e7f7ee', color: '#1e7e46', padding: '10px 14px', borderRadius: radius.sm },
});