import { Routes } from '@angular/router';
import { MessageKey } from '../../core/i18n/i18n';

/** Placeholder routes for an area; replaced by the real area when it is rebuilt. */
export function placeholderArea(titleKey: MessageKey, home: string): Routes {
  return [
    {
      path: '',
      loadComponent: () => import('./area-shell').then((m) => m.AreaShell),
      data: { titleKey, home },
      children: [{ path: '', loadComponent: () => import('./coming-soon.page').then((m) => m.ComingSoonPage) }],
    },
  ];
}
