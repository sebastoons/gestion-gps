// Tokens oficiales de IBM Carbon Design System (@carbon/themes y @carbon/motion).
// Se publican como variables CSS --cds-*: tema claro "g10" y oscuro "g100".
// theme.css usa estas variables; cambiar de tema sólo cambia la fuente.
import { g10, g100, buttonTokens, notificationTokens, formatTokenName } from '@carbon/themes';
import * as c from '@carbon/colors';
import { easings, fast01, fast02, moderate01, moderate02 } from '@carbon/motion';

const TOKENS = ['background', 'layer01', 'layer02', 'layerHover01', 'layerHover02', 'layerSelected01', 'layerAccent01',
  'field01', 'field02', 'borderSubtle01', 'borderStrong01', 'borderInteractive', 'textPrimary', 'textSecondary', 'textPlaceholder',
  'textOnColor', 'textInverse', 'interactive', 'focus', 'highlight', 'linkPrimary', 'iconPrimary', 'iconSecondary',
  'supportSuccess', 'supportWarning', 'supportError', 'supportInfo', 'buttonPrimary', 'buttonPrimaryHover', 'buttonSecondary',
  'buttonSecondaryHover', 'buttonDanger', 'buttonDangerHover', 'notificationBackgroundError', 'notificationBackgroundSuccess',
  'notificationBackgroundWarning', 'notificationBackgroundInfo', 'backgroundInverse', 'layerInverse'];
// Tokens de componentes (botones, notificaciones) vienen por tema: { g10: '#..', g100: '#..' }
const COMPONENTES = { ...buttonTokens, ...notificationTokens };
const vars = (tema, nombre) => [
  ...TOKENS.filter(t => tema[t]).map(t => `--cds-${formatTokenName(t)}: ${tema[t]};`),
  ...Object.entries(COMPONENTES).filter(([, v]) => v && v[nombre]).map(([k, v]) => `--cds-${formatTokenName(k)}: ${v[nombre]};`),
].join(' ');

// Paleta categórica oficial de Carbon para gráficos (claro / oscuro)
const SERIES = {
  g10: [c.purple70, c.cyan50, c.teal70, c.magenta70, c.red50, c.green60, c.blue80],
  g100: [c.purple60, c.cyan40, c.teal60, c.magenta40, c.red50, c.green30, c.blue50],
};
const series = (n) => SERIES[n].map((v, i) => `--series-${i + 1}: ${v};`).join(' ');

const css = `
:root, body { ${vars(g10, 'g10')} ${series('g10')}
  --cds-ease: ${easings.standard.productive}; --cds-ease-in: ${easings.entrance.productive}; --cds-ease-out: ${easings.exit.productive};
  --cds-fast-01: ${fast01}; --cds-fast-02: ${fast02}; --cds-moderate-01: ${moderate01}; --cds-moderate-02: ${moderate02}; }
body.dark { ${vars(g100, 'g100')} ${series('g100')} }
`;
const s = document.createElement('style');
s.id = 'carbon-tokens';
s.textContent = css;
document.head.prepend(s);
