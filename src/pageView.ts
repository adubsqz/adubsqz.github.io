import type { PageView } from './types';

/** Accessible name for the main SPA region, when not labelled by a tab id. */
export function panelLabel(view: PageView): string | undefined {
  switch (view) {
    case 'gallery':
      return 'gallery';
    case 'portfolio':
      return 'portfolio';
    case 'lab':
      return 'lab';
    case 'about':
      return undefined;
    default: {
      const _exhaustive: never = view;
      return _exhaustive;
    }
  }
}

export function isProseShell(view: PageView): boolean {
  return view === 'about' || view === 'lab';
}

export function showsGalleryChrome(view: PageView): boolean {
  return view === 'gallery' || view === 'portfolio';
}
