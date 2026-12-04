import {
  ApplicationConfig,
  isDevMode,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideServiceWorker } from '@angular/service-worker';
import { provideAtralume } from '@osmanjimenez/atralume';
import {
  ATRALUME_BUILTIN_ICONS,
  provideAtralumeIcons,
} from '@osmanjimenez/atralume/icon';
import { ORBIT_ICONS } from './core/icons/orbit-icons';

const builtinNames = new Set<string>(ATRALUME_BUILTIN_ICONS.map((icon) => icon.name));
const customIcons = ORBIT_ICONS.filter((icon) => !builtinNames.has(icon.name));

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideAtralume(),
    provideAtralumeIcons([...ATRALUME_BUILTIN_ICONS, ...customIcons]),
    provideServiceWorker('ngsw-worker.js', {
      enabled: !isDevMode(),
      registrationStrategy: 'registerWhenStable:15000',
    }),
  ],
};
