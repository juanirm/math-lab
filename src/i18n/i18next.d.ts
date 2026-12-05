import 'i18next';
import type { es } from './resources';

// Typed keys: `t('parent:pin.wrong')` fails typecheck if the key is missing in es-ES.
declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'common';
    resources: typeof es;
  }
}
