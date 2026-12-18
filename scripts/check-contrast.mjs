// WCAG contrast check for the design tokens (WCAG 2.2 AA: 4.5:1 for normal text,
// 3:1 for large text and UI boundaries). Numbers from this script are quoted in
// docs/accessibility.md.
const tokens = {
  'color-bg': '#f5f7fb',
  'color-surface': '#ffffff',
  'color-surface-alt': '#eef2f9',
  'color-text': '#111826',
  'color-muted': '#44506a',
  'color-border': '#c2ccdd',
  'color-border-strong': '#64708a',
  'color-primary': '#14459c',
  'color-primary-strong': '#0f3679',
  'color-primary-soft': '#e4ebfa',
  'color-on-primary': '#ffffff',
  'color-focus': '#0b4fbf',
  'color-danger': '#9b1c1c',
  'color-danger-strong': '#7d1515',
  'color-success': '#14532d',
  'color-warning-bg': '#fff4d6',
  'color-warning-text': '#5b3603',
  'rating-hard': '#5b3a12',
};

function channel(value) {
  const v = value / 255;
  return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
}

function luminance(hex) {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

function ratio(a, b) {
  const la = luminance(tokens[a]);
  const lb = luminance(tokens[b]);
  const light = Math.max(la, lb);
  const dark = Math.min(la, lb);
  return (light + 0.05) / (dark + 0.05);
}

const pairs = [
  ['color-text', 'color-surface', 4.5, 'body text on cards'],
  ['color-text', 'color-bg', 4.5, 'body text on page background'],
  ['color-muted', 'color-surface', 4.5, 'secondary text on cards'],
  ['color-muted', 'color-bg', 4.5, 'secondary text on page background'],
  ['color-primary', 'color-surface', 4.5, 'links and buttons text'],
  ['color-primary-strong', 'color-primary-soft', 4.5, 'active navigation item'],
  ['color-on-primary', 'color-primary', 4.5, 'button label on primary'],
  ['color-on-primary', 'color-danger', 4.5, 'button label on danger'],
  ['color-on-primary', 'color-success', 4.5, 'button label on Easy'],
  ['color-on-primary', 'rating-hard', 4.5, 'button label on Hard'],
  ['color-warning-text', 'color-warning-bg', 4.5, 'offline banner text'],
  ['color-danger-strong', 'color-surface', 4.5, 'error text'],
  ['color-border-strong', 'color-surface', 3, 'form control borders'],
  ['color-border-strong', 'color-bg', 3, 'form control borders on page background'],
  ['color-focus', 'color-surface', 3, 'focus indicator'],
];

let failures = 0;
for (const [foreground, background, minimum, label] of pairs) {
  const value = ratio(foreground, background);
  const pass = value >= minimum;
  if (!pass) failures += 1;
  console.log(
    `${pass ? 'PASS' : 'FAIL'}  ${value.toFixed(2)}:1  (min ${minimum})  ${foreground} on ${background}  — ${label}`,
  );
}

console.log(failures === 0 ? '\nAll token pairs meet WCAG 2.2 AA.' : `\n${failures} pair(s) below target.`);
process.exit(failures === 0 ? 0 : 1);
