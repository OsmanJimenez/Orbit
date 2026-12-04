import type { AtralumeIconDefinition } from '@osmanjimenez/atralume/icon';

export const ORBIT_ICONS: readonly AtralumeIconDefinition[] = [
  {
    name: 'orbit-search',
    category: 'actions',
    paths: ['M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14z', 'm20 20-3.5-3.5'],
  },
  {
    name: 'orbit-home',
    category: 'navigation',
    paths: ['M3 10.5 12 3l9 7.5', 'M5 9.5V20h14V9.5'],
  },
  {
    name: 'orbit-star',
    category: 'actions',
    paths: ['M12 2.8 14.9 8.7 21.4 9.6 16.7 14.2 17.8 20.6 12 17.5 6.2 20.6 7.3 14.2 2.6 9.6 9.1 8.7 12 2.8z'],
  },
  {
    name: 'orbit-star-filled',
    category: 'actions',
    paths: ['M12 2.8 14.9 8.7 21.4 9.6 16.7 14.2 17.8 20.6 12 17.5 6.2 20.6 7.3 14.2 2.6 9.6 9.1 8.7 12 2.8z', 'M12 6.5 13.7 10 17.6 10.5 14.8 13.3 15.5 17.1 12 15.3 8.5 17.1 9.2 13.3 6.4 10.5 10.3 10 12 6.5z'],
  },
  {
    name: 'orbit-close',
    category: 'actions',
    paths: ['M18 6 6 18', 'M6 6l12 12'],
  },
  {
    name: 'orbit-plus',
    category: 'actions',
    paths: ['M12 5v14', 'M5 12h14'],
  },
  {
    name: 'orbit-external',
    category: 'navigation',
    paths: ['M14 4h6v6', 'M10 14 20 4', 'M18 13v6a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h6'],
  },
  {
    name: 'orbit-refresh',
    category: 'actions',
    paths: ['M21 12a9 9 0 1 1-2.64-6.36', 'M21 3v6h-6'],
  },
  {
    name: 'orbit-maximize',
    category: 'layout',
    paths: ['M8 3H5a2 2 0 0 0-2 2v3', 'M21 8V5a2 2 0 0 0-2-2h-3', 'M16 21h3a2 2 0 0 0 2-2v-3', 'M3 16v3a2 2 0 0 0 2 2h3'],
  },
  {
    name: 'orbit-minimize',
    category: 'layout',
    paths: ['M4 14h6v6', 'M20 10h-6V4', 'M14 10l7-7', 'M3 21l7-7'],
  },
  {
    name: 'orbit-settings',
    category: 'actions',
    paths: [
      'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
      'M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.08a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.08a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z',
    ],
  },
  {
    name: 'orbit-sun',
    category: 'actions',
    paths: [
      'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z',
      'M12 2v2',
      'M12 20v2',
      'M4.93 4.93l1.41 1.41',
      'M17.66 17.66l1.41 1.41',
      'M2 12h2',
      'M20 12h2',
      'M4.93 19.07l1.41-1.41',
      'M17.66 6.34l1.41-1.41',
    ],
  },
  {
    name: 'orbit-moon',
    category: 'actions',
    paths: ['M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z'],
  },
  {
    name: 'orbit-monitor',
    category: 'devices',
    paths: ['M4 3h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z', 'M8 21h8', 'M12 17v4'],
  },
  {
    name: 'orbit-layers',
    category: 'layout',
    paths: ['M12 2 2 7l10 5 10-5-10-5z', 'M2 12l10 5 10-5', 'M2 17l10 5 10-5'],
  },
  {
    name: 'orbit-info',
    category: 'status-feedback',
    paths: ['M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z', 'M12 16v-4', 'M12 8h.01'],
  },
  {
    name: 'orbit-download',
    category: 'actions',
    paths: ['M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4', 'M7 10l5 5 5-5', 'M12 15V3'],
  },
  {
    name: 'orbit-chevron-left',
    category: 'arrows',
    paths: ['M15 18l-6-6 6-6'],
  },
  {
    name: 'orbit-chevron-right',
    category: 'arrows',
    paths: ['M9 18l6-6-6-6'],
  },
  {
    name: 'orbit-wifi-off',
    category: 'status-feedback',
    paths: ['M2 2l20 20', 'M8.5 16.5a5 5 0 0 1 7 0', 'M2 8.82a15 15 0 0 1 4.17-2.65', 'M10.66 5c4.01-.36 8.14.9 11.34 3.76', 'M12 20h.01'],
  },
  {
    name: 'orbit-alert',
    category: 'status-feedback',
    paths: ['M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z', 'M12 9v4', 'M12 17h.01'],
  },
  {
    name: 'orbit-more',
    category: 'actions',
    paths: ['M12 5h.01', 'M12 12h.01', 'M12 19h.01'],
  },
  {
    name: 'orbit-undo',
    category: 'actions',
    paths: ['M3 7v6h6', 'M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13'],
  },
];
