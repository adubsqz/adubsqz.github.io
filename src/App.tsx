import { lazy, Suspense, useCallback, useRef, useState } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import type { PageView } from './types';
import BrandMark from './components/BrandMark';
import MakersSpaceView from './components/MakersSpaceView';
import { RightsReservedBlock } from './components/LicensingDetails';
import BackToTop from './components/BackToTop';
import { requestViewChange } from './labMelt';
import { isProseShell, panelLabel, showsGalleryChrome } from './pageView';

gsap.registerPlugin(useGSAP);

const AboutView = lazy(() => import('./components/AboutView'));
const GalleryView = lazy(() => import('./components/GalleryView'));
const LabView = lazy(() => import('./components/LabView'));
const ContactModal = lazy(() => import('./components/ContactModal'));

function navClass(active: boolean): string {
  return `min-h-11 text-sm tracking-wide ${
    active ? 'underline underline-offset-4' : 'text-photo-muted hover:text-photo-fg'
  }`;
}

export default function App() {
  const [view, setView] = useState<PageView>('gallery');
  const [showContact, setShowContact] = useState(false);
  const [melting, setMelting] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);
  const meltingRef = useRef(false);
  const showFooter = showsGalleryChrome(view);
  const showBackToTop = showsGalleryChrome(view);
  const proseShell = isProseShell(view);

  const { contextSafe } = useGSAP({ scope: stageRef });

  const goTo = useCallback(
    contextSafe((next: PageView) => {
      requestViewChange({
        stage: stageRef.current,
        next,
        from: view,
        busy: meltingRef.current,
        setView,
        setBusy: (busy) => {
          meltingRef.current = busy;
          setMelting(busy);
        },
      });
    }),
    [contextSafe, view],
  );

  return (
    <div className="makers-space-shell relative min-h-[100dvh] overflow-x-clip font-sans antialiased animate-table-lit">
      <div className="relative z-[1] min-h-[100dvh]">
        <header
          id="top"
          className="site-header lookbook-rail pt-[max(0.6rem,env(safe-area-inset-top))]"
        >
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:gap-6 sm:px-8">
            <BrandMark ground="light" onClick={() => goTo('gallery')} />
            <nav className="site-nav" aria-label="Site" aria-busy={melting || undefined}>
              <button
                type="button"
                aria-pressed={view === 'gallery'}
                onClick={() => goTo('gallery')}
                className={navClass(view === 'gallery')}
              >
                Work
              </button>
              <button
                type="button"
                aria-pressed={view === 'portfolio'}
                onClick={() => goTo('portfolio')}
                className={navClass(view === 'portfolio')}
              >
                Portfolio
              </button>
              <button
                type="button"
                id="tab-about"
                aria-pressed={view === 'about'}
                aria-controls="panel-about"
                onClick={() => goTo('about')}
                className={navClass(view === 'about')}
              >
                About
              </button>
              <button
                type="button"
                id="tab-lab"
                aria-pressed={view === 'lab'}
                aria-controls="panel-lab"
                onClick={() => goTo('lab')}
                className={navClass(view === 'lab')}
              >
                Lab
              </button>
            </nav>
          </div>
        </header>

        <main className="mx-auto max-w-none px-0 pb-10 sm:pb-16">
          <div
            ref={stageRef}
            className={
              proseShell
                ? 'mx-auto max-w-6xl animate-fade-up px-4 py-8 sm:px-8'
                : 'gallery-shell px-0 py-0'
            }
            role="region"
            id={`panel-${view}`}
            aria-label={panelLabel(view)}
            aria-labelledby={view === 'about' ? 'tab-about' : view === 'lab' ? 'tab-lab' : undefined}
          >
            {view === 'gallery' && <MakersSpaceView />}
            {view === 'portfolio' && (
              <Suspense fallback={<p className="px-4 py-8 text-base text-photo-muted">Loading…</p>}>
                <GalleryView />
              </Suspense>
            )}
            {view === 'about' && (
              <Suspense fallback={<p className="text-base text-photo-muted">Loading…</p>}>
                <AboutView onContactClick={() => setShowContact(true)} />
              </Suspense>
            )}
            {view === 'lab' && (
              <Suspense fallback={<p className="text-base text-photo-muted">Loading…</p>}>
                <LabView />
              </Suspense>
            )}
          </div>

          {showFooter && (
            <footer className="px-4 py-8 sm:px-8">
              <RightsReservedBlock plain className="text-photo-muted [&_a]:text-photo-fg/70" />
            </footer>
          )}
        </main>
        {showBackToTop && <BackToTop />}
        {showContact && (
          <Suspense fallback={null}>
            <ContactModal onClose={() => setShowContact(false)} />
          </Suspense>
        )}
      </div>
    </div>
  );
}
