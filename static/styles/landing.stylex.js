// Public website styles (Home, About, Features, Services, Contact, Sign up, Log in).
import * as stylex from '@stylexjs/stylex';
import { colors, radius } from './tokens.stylex.js';

export const styles = stylex.create({
  header: { backgroundColor: colors.white, borderBottom: `1px solid ${colors.border}`, position: 'sticky', top: 0, zIndex: 10 },
  navWrap: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 0', gap: '16px' },
  brand: { fontWeight: 800, color: colors.navy, display: 'flex', alignItems: 'center', gap: '8px', textDecoration: 'none' },
  brandMark: { width: '34px', height: '34px', borderRadius: '10px', backgroundColor: colors.blue, color: colors.white, display: 'grid', placeItems: 'center' },
  navLinks: { display: 'flex', gap: '18px' },
  navLink: { color: colors.navy, fontWeight: 500, textDecoration: 'none' },
  navLinkActive: { color: colors.blue, fontWeight: 700 },
  navActions: { display: 'flex', gap: '10px', alignItems: 'center' },
  burger: { display: 'none', background: 'none', border: 0, fontSize: '1.2rem', cursor: 'pointer', color: colors.navy },
  mobileNav: { display: 'flex', flexDirection: 'column', gap: '10px', padding: '14px 4%', borderTop: `1px solid ${colors.border}` },
  hero: { padding: '64px 0' },
  heroWrap: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '40px', alignItems: 'center' },
  h1: { fontSize: '2.6rem', lineHeight: 1.15, margin: '0 0 16px' },
  lead: { fontSize: '1.1rem', color: colors.muted },
  ctaRow: { display: 'flex', gap: '12px', flexWrap: 'wrap', marginTop: '20px' },
  section: { padding: '56px 0' },
  narrow: { width: 'min(720px, 92%)', marginInline: 'auto' },
  secHead: { textAlign: 'center', marginBottom: '28px' },
  chatMock: { backgroundColor: colors.white, border: `1px solid ${colors.border}`, borderRadius: '18px', padding: '16px', boxShadow: '0 10px 30px rgba(11,37,69,.08)' },
  bubbleIn: { backgroundColor: '#eef2f7', alignSelf: 'flex-start', maxWidth: '75%', padding: '9px 12px', borderRadius: radius.md },
  bubbleOut: { backgroundColor: '#dcf8e8', alignSelf: 'flex-end', maxWidth: '75%', padding: '9px 12px', borderRadius: radius.md },
  formCard: { display: 'flex', flexDirection: 'column', gap: '14px', backgroundColor: colors.white, border: `1px solid ${colors.border}`, borderRadius: radius.lg, padding: '22px' },
  input: { border: `1px solid ${colors.border}`, borderRadius: radius.sm, padding: '10px', font: 'inherit', width: '100%' },
  footer: { borderTop: `1px solid ${colors.border}`, backgroundColor: colors.white, padding: '24px 0' },
  footBase: { display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px', color: colors.muted },
  // Responsive helpers (mobile first)
  hideOnMobile: { display: { default: 'flex', '@media (max-width: 820px)': 'none' } },
  showOnMobile: { display: { default: 'none', '@media (max-width: 820px)': 'block' } },
  stackOnMobile: { gridTemplateColumns: { default: '1fr 1fr', '@media (max-width: 820px)': '1fr' } },
});