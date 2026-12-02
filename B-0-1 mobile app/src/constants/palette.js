// Colour tokens shared by Tailwind classes (tailwind.config.js) and by code that needs raw
// values, such as icon colours and shadows. Plain CommonJS so the Tailwind config can load it.
module.exports = {
  canvas: { light: '#F1F5F2', dark: '#030705' },
  surface: { light: '#FFFFFF', dark: '#09120D' },
  raised: { light: '#E8EEEA', dark: '#101E16' },
  stroke: { light: '#DAE3DD', dark: '#1B3324' },
  ink: { light: '#111A15', dark: '#F2F7F4' },
  muted: { light: '#617068', dark: '#8FA898' },
  accent: { light: '#047857', dark: '#34D399' },
  'accent-ink': { light: '#FFFFFF', dark: '#03130C' },
  danger: { light: '#DC2626', dark: '#EF4444' },
  'danger-ink': { light: '#FFFFFF', dark: '#FFFFFF' },
  idle: { light: '#D5DDD8', dark: '#17251D' },
  'idle-ink': { light: '#8A968F', dark: '#5F7468' },
};
