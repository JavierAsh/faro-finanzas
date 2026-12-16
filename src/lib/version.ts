/**
 * Versión de la app inyectada en tiempo de compilación desde package.json.
 * El formato sigue SemVer; durante la beta usamos sufijo -beta.N.
 */
export const APP_VERSION: string =
  typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '0.0.0-dev';

export const IS_BETA = APP_VERSION.includes('-beta.');

export const APP_VERSION_LABEL = `v${APP_VERSION}`;

export const APP_CHANNEL_LABEL = IS_BETA ? 'Beta' : 'Estable';
