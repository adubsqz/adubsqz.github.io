import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  FRAME_FINISHES,
  FRAMED_WORKS,
  LIGHTING_PREFERENCES,
  LOFT_BACKDROP_SRC,
  LOFT_STAGE_HEIGHT,
  LOFT_STAGE_WIDTH,
  buildWorkInquiryNotes,
  formatDimensionsInches,
  frameFinishLabel,
  framePixelSize,
  framedFormatLabel,
  lightingMoodLabel,
  lightingPreferenceLabel,
  resolveActiveLighting,
  toInquiryPhoto,
  type FrameFinish,
  type FramedWork,
  type LightingPreference,
  type LoftWall,
} from '../framed-wall';
import {
  INITIAL_TRAINER_POS,
  clampToLoftFloor,
  directionFromDelta,
  findNearbyWork,
  hotspotForWall,
  spriteDepthScale,
  stagePointFromNormalized,
  stepTowardTarget,
  type LoftPoint,
  type WalkDirection,
} from '../loft-navigation';
import FramedArtwork from './FramedArtwork';
import LoftInspectModal from './LoftInspectModal';
import LoftTrainerSprite, { type WalkFrame } from './LoftTrainerSprite';

const ContactModal = lazy(() => import('./ContactModal'));
const InquiryModal = lazy(() => import('./InquiryModal'));

export interface LoftGalleryViewProps {
  /** Injectable clock for deterministic time-of-day tests and previews. */
  now?: Date;
}

const KEY_SPEED_PX_PER_SEC = 235;
const CLICK_SPEED_PX_PER_SEC = 290;

function assertNever(value: never): never {
  throw new Error(`Unexpected wall: ${String(value)}`);
}

interface WallPlacementStyle {
  leftPercent: number;
  topPercent: number;
  wrapperClass: string;
  innerClass: string;
}

function wallPlacement(wall: LoftWall): WallPlacementStyle {
  switch (wall) {
    case 'left':
      return {
        leftPercent: 14.8,
        topPercent: 45,
        wrapperClass: 'loft-wall-slot loft-wall-slot--left',
        innerClass: 'loft-wall-tilt loft-wall-tilt--left',
      };
    case 'center':
      return {
        leftPercent: 50,
        topPercent: 41.5,
        wrapperClass: 'loft-wall-slot loft-wall-slot--center',
        innerClass: 'loft-wall-tilt loft-wall-tilt--center',
      };
    case 'right':
      return {
        leftPercent: 85.2,
        topPercent: 45,
        wrapperClass: 'loft-wall-slot loft-wall-slot--right',
        innerClass: 'loft-wall-tilt loft-wall-tilt--right',
      };
    default:
      return assertNever(wall);
  }
}

export default function LoftGalleryView({ now }: LoftGalleryViewProps) {
  const [clock, setClock] = useState<Date>(() => now ?? new Date());
  const [lightingPref, setLightingPref] = useState<LightingPreference>('auto');
  const [finish, setFinish] = useState<FrameFinish>('oak');

  const [trainerPos, setTrainerPos] = useState<LoftPoint>(INITIAL_TRAINER_POS);
  const [direction, setDirection] = useState<WalkDirection>('up');
  const [walkFrame, setWalkFrame] = useState<WalkFrame>(0);

  const [inspectedWork, setInspectedWork] = useState<FramedWork | null>(null);
  const [inquiryWork, setInquiryWork] = useState<FramedWork | null>(null);
  const [contactWork, setContactWork] = useState<FramedWork | null>(null);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const keysRef = useRef<Set<string>>(new Set());
  const targetRef = useRef<LoftPoint | null>(null);
  const pendingInspectRef = useRef<FramedWork | null>(null);
  const posRef = useRef<LoftPoint>(INITIAL_TRAINER_POS);
  const dirRef = useRef<WalkDirection>('up');
  const stepAccumRef = useRef<number>(0);

  // Keep injectable test clock synchronized, otherwise refresh local time once per minute.
  useEffect(() => {
    if (now) {
      setClock(now);
      return undefined;
    }
    const id = window.setInterval(() => setClock(new Date()), 60_000);
    return () => window.clearInterval(id);
  }, [now]);

  const activeLighting = useMemo(
    () => resolveActiveLighting(lightingPref, clock),
    [lightingPref, clock],
  );

  const nearbyWork = useMemo(
    () => findNearbyWork(trainerPos, FRAMED_WORKS),
    [trainerPos],
  );

  const modalOpen = Boolean(inspectedWork || inquiryWork || contactWork);

  const openInspect = useCallback((work: FramedWork) => {
    targetRef.current = null;
    pendingInspectRef.current = null;
    setWalkFrame(0);
    setInspectedWork(work);
  }, []);

  const walkAndInspect = useCallback(
    (work: FramedWork) => {
      const spot = hotspotForWall(work.wall);
      const dist = Math.hypot(posRef.current.x - spot.x, posRef.current.y - spot.y);
      if (dist <= 95) {
        openInspect(work);
        return;
      }
      targetRef.current = spot;
      pendingInspectRef.current = work;
    },
    [openInspect],
  );

  // Keyboard navigation: WASD + Arrows to walk, Space/Enter to inspect nearby work.
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (modalOpen) return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      const key = event.key.toLowerCase();
      if (
        key === 'arrowup' ||
        key === 'arrowdown' ||
        key === 'arrowleft' ||
        key === 'arrowright' ||
        key === 'w' ||
        key === 'a' ||
        key === 's' ||
        key === 'd'
      ) {
        event.preventDefault();
        targetRef.current = null;
        pendingInspectRef.current = null;
        keysRef.current.add(key);
        return;
      }

      if ((key === ' ' || key === 'enter') && nearbyWork) {
        if (target?.tagName === 'BUTTON') return;
        event.preventDefault();
        openInspect(nearbyWork);
      }
    };

    const handleKeyUp = (event: KeyboardEvent) => {
      keysRef.current.delete(event.key.toLowerCase());
    };

    const handleBlur = () => {
      keysRef.current.clear();
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
    };
  }, [modalOpen, nearbyWork, openInspect]);

  // Smooth 60fps walk loop for both keyboard and click/tap-to-walk movement.
  useEffect(() => {
    if (modalOpen) {
      keysRef.current.clear();
      setWalkFrame(0);
      return undefined;
    }

    let rafId = 0;
    let lastTime = performance.now();

    const tick = (nowMs: number) => {
      const dt = Math.min(0.05, Math.max(0.004, (nowMs - lastTime) / 1000));
      lastTime = nowMs;

      const keys = keysRef.current;
      let kx = 0;
      let ky = 0;
      if (keys.has('arrowleft') || keys.has('a')) kx -= 1;
      if (keys.has('arrowright') || keys.has('d')) kx += 1;
      if (keys.has('arrowup') || keys.has('w')) ky -= 1;
      if (keys.has('arrowdown') || keys.has('s')) ky += 1;

      let moved = false;

      if (kx !== 0 || ky !== 0) {
        const len = Math.hypot(kx, ky);
        const step = KEY_SPEED_PX_PER_SEC * dt;
        const dx = (kx / len) * step;
        const dy = (ky / len) * step;
        const nextPos = clampToLoftFloor({
          x: posRef.current.x + dx,
          y: posRef.current.y + dy,
        });
        const nextDir = directionFromDelta(dx, dy, dirRef.current);
        if (nextDir !== dirRef.current) {
          dirRef.current = nextDir;
          setDirection(nextDir);
        }
        if (nextPos.x !== posRef.current.x || nextPos.y !== posRef.current.y) {
          posRef.current = nextPos;
          setTrainerPos(nextPos);
          moved = true;
        }
      } else if (targetRef.current) {
        const result = stepTowardTarget(
          posRef.current,
          targetRef.current,
          CLICK_SPEED_PX_PER_SEC * dt,
          dirRef.current,
        );
        if (result.direction !== dirRef.current) {
          dirRef.current = result.direction;
          setDirection(result.direction);
        }
        if (result.pos.x !== posRef.current.x || result.pos.y !== posRef.current.y) {
          posRef.current = result.pos;
          setTrainerPos(result.pos);
          moved = true;
        }
        if (result.arrived) {
          targetRef.current = null;
          if (pendingInspectRef.current) {
            const toOpen = pendingInspectRef.current;
            pendingInspectRef.current = null;
            setWalkFrame(0);
            setInspectedWork(toOpen);
          }
        }
      }

      if (moved) {
        stepAccumRef.current += dt;
        if (stepAccumRef.current >= 0.14) {
          stepAccumRef.current = 0;
          setWalkFrame((prev) => (prev === 1 ? 2 : 1));
        }
      } else {
        stepAccumRef.current = 0;
        setWalkFrame((prev) => (prev === 0 ? 0 : 0));
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [modalOpen]);

  const handleStageClick = (event: React.MouseEvent<HTMLDivElement>) => {
    const stageEl = stageRef.current;
    if (!stageEl) return;
    const rect = stageEl.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const normX = (event.clientX - rect.left) / rect.width;
    const normY = (event.clientY - rect.top) / rect.height;
    pendingInspectRef.current = null;
    targetRef.current = stagePointFromNormalized(normX, normY);
  };

  const trainerScale = spriteDepthScale(trainerPos.y);

  return (
    <section
      data-testid="loft-gallery"
      data-ground="grain-paper"
      data-lighting={activeLighting}
      data-finish={finish}
      className="loft-gallery mx-auto w-full max-w-6xl px-3 pb-6 pt-3 sm:px-6 sm:pt-4"
      aria-label="Walkable industrial loft gallery"
    >
      {/* 16:9 HD-2D Walkable Industrial Loft Horseshoe Stage */}
      <div
        ref={stageRef}
        data-testid="loft-stage"
        onClick={handleStageClick}
        className={`loft-stage loft-stage--${activeLighting} relative aspect-[16/9] w-full cursor-crosshair overflow-hidden border-[3px] border-[#1a1714] bg-[#1a1714] shadow-[4px_4px_0_rgba(26,23,20,0.45)]`}
      >
        <img
          src={LOFT_BACKDROP_SRC}
          alt="Dilapidated Old Town Colorado City brick-and-sandstone industrial loft gallery with three walls"
          draggable={false}
          className="loft-stage__backdrop pointer-events-none block h-full w-full select-none object-cover"
        />

        {/* Time-of-day dynamic window light shafts & evening Edison pendant halos */}
        <div
          aria-hidden="true"
          data-testid="loft-lighting-layer"
          className={`loft-light-layer loft-light-layer--${activeLighting} pointer-events-none absolute inset-0 z-10`}
        >
          <span className="loft-window-glow loft-window-glow--left" />
          <span className="loft-window-glow loft-window-glow--right" />
          <span className="loft-sunbeam loft-sunbeam--left" />
          <span className="loft-sunbeam loft-sunbeam--right" />
          <span className="loft-lamp-pool loft-lamp-pool--left" />
          <span className="loft-lamp-pool loft-lamp-pool--center" />
          <span className="loft-lamp-pool loft-lamp-pool--right" />
        </div>

        {/* Three true-to-scale framed works hung on the three horseshoe walls */}
        {FRAMED_WORKS.map((work) => {
          const placement = wallPlacement(work.wall);
          const px = framePixelSize(work);
          const widthPercent = Number(((px.widthPx / LOFT_STAGE_WIDTH) * 100).toFixed(2));
          const heightPercent = Number(((px.heightPx / LOFT_STAGE_HEIGHT) * 100).toFixed(2));
          const isNearby = nearbyWork?.id === work.id;

          return (
            <button
              key={work.id}
              type="button"
              data-testid="loft-framed-work"
              data-work-id={work.id}
              data-wall={work.wall}
              data-width-inches={work.widthInches}
              data-height-inches={work.heightInches}
              aria-label={`Inspect ${work.title} (${formatDimensionsInches(work)})`}
              onClick={(event) => {
                event.stopPropagation();
                openInspect(work);
              }}
              className={`${placement.wrapperClass} ${isNearby ? 'loft-wall-slot--active' : ''} absolute z-20 -translate-x-1/2 -translate-y-1/2 cursor-pointer border-0 bg-transparent p-0 focus-visible:outline-none`}
              style={{
                left: `${placement.leftPercent}%`,
                top: `${placement.topPercent}%`,
                width: `${widthPercent}%`,
                height: `${heightPercent}%`,
              }}
            >
              <div className={`${placement.innerClass} relative h-full w-full`}>
                {isNearby && (
                  <span className="loft-select-brackets" aria-hidden="true">
                    <span className="tl" />
                    <span className="tr" />
                    <span className="bl" />
                    <span className="br" />
                  </span>
                )}
                <FramedArtwork work={work} finish={finish} variant="wall" />
              </div>
            </button>
          );
        })}

        {/* Walkable Hipster Ash Ketchum-style 4-direction animated pixel sprite */}
        <div
          className="pointer-events-none absolute z-30"
          style={{
            left: `${(trainerPos.x / LOFT_STAGE_WIDTH) * 100}%`,
            top: `${(trainerPos.y / LOFT_STAGE_HEIGHT) * 100}%`,
            width: '5.8%',
            transform: `translate(-50%, -88%) scale(${trainerScale})`,
            transformOrigin: '50% 88%',
          }}
        >
          <LoftTrainerSprite
            direction={direction}
            walkFrame={walkFrame}
            nearbyTitle={nearbyWork?.title ?? null}
            onInteractClick={nearbyWork ? () => openInspect(nearbyWork) : undefined}
          />
        </div>

        {/* Minimal in-stage ambient badge (top-left) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-2 top-2 z-30 border-2 border-[#1a1714] bg-[#f7f2e8]/92 px-1.5 py-0.5 font-mono text-[0.52rem] font-bold uppercase tracking-[0.11em] text-[#1a1714] shadow-[2px_2px_0_rgba(26,23,20,0.45)] sm:left-3.5 sm:top-3 sm:px-2.5 sm:py-1 sm:text-[0.66rem]"
        >
          OLD TOWN LOFT · {lightingMoodLabel(activeLighting)}
          {lightingPref === 'auto' ? ' (LOCAL)' : ''}
        </div>
      </div>

      {/* Double-bordered Pokemon/GBA-inspired RPG HUD Control Deck */}
      <div className="mt-3.5 grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)_minmax(0,0.9fr)]">
        {/* Inspect / Walk status box */}
        <div className="rpg-panel flex flex-col justify-between gap-2.5 p-3.5 sm:p-4">
          {nearbyWork ? (
            <>
              <div>
                <p className="font-mono text-[0.66rem] font-bold uppercase tracking-[0.14em] text-[#a63c32]">
                  [!] Nearby · {framedFormatLabel(nearbyWork.format)}
                </p>
                <p className="mt-0.5 font-display text-lg font-semibold leading-snug text-[#1a1714]">
                  {nearbyWork.title}
                </p>
                <p className="font-mono text-xs font-semibold text-[#4a453e]">
                  {formatDimensionsInches(nearbyWork)}
                </p>
              </div>
              <button
                type="button"
                data-testid="hud-inspect-btn"
                onClick={() => openInspect(nearbyWork)}
                className="rpg-action rpg-action--primary flex min-h-10 items-center justify-between px-3.5 py-2 font-mono text-xs font-bold uppercase tracking-[0.12em]"
              >
                <span>▶ Inspect work</span>
                <span className="text-[0.65rem] opacity-80">SPACE / TAP</span>
              </button>
            </>
          ) : (
            <div className="flex h-full flex-col justify-between gap-2">
              <div>
                <p className="font-mono text-[0.66rem] font-bold uppercase tracking-[0.14em] text-[#a63c32]">
                  3-Wall Horseshoe Loft
                </p>
                <p className="mt-1 text-sm leading-snug text-[#1a1714]">
                  Walk up to any framed print or tap a frame directly to inspect it at true physical scale.
                </p>
              </div>
              <p className="font-mono text-[0.66rem] uppercase tracking-[0.09em] text-[#4a453e]">
                WASD / Arrows · Tap floor to walk · Space to inspect
              </p>
            </div>
          )}
        </div>

        {/* Time-of-day Window Light toggle */}
        <div className="rpg-panel flex flex-col justify-between gap-2 p-3.5 sm:p-4">
          <div className="flex items-center justify-between font-mono text-[0.66rem] font-bold uppercase tracking-[0.14em] text-[#4a453e]">
            <span>Window Light</span>
            <span className="text-[#a63c32]">{lightingMoodLabel(activeLighting)}</span>
          </div>
          <div
            role="group"
            aria-label="Window lighting mood"
            className="grid grid-cols-2 gap-1.5 sm:grid-cols-4 lg:grid-cols-2"
          >
            {LIGHTING_PREFERENCES.map((pref) => (
              <button
                key={pref}
                type="button"
                data-testid={`lighting-toggle-${pref}`}
                aria-pressed={lightingPref === pref}
                onClick={() => setLightingPref(pref)}
                className={`rpg-chip min-h-9 px-2 py-1.5 font-mono text-[0.66rem] font-bold uppercase tracking-[0.07em] ${
                  lightingPref === pref ? 'rpg-chip--active' : ''
                }`}
              >
                {lightingPref === pref ? `▶ ${lightingPreferenceLabel(pref)}` : lightingPreferenceLabel(pref)}
              </button>
            ))}
          </div>
        </div>

        {/* Frame Finish toggle */}
        <div className="rpg-panel flex flex-col justify-between gap-2 p-3.5 sm:p-4">
          <div className="flex items-center justify-between font-mono text-[0.66rem] font-bold uppercase tracking-[0.14em] text-[#4a453e]">
            <span>Frame Finish</span>
            <span className="text-[#a63c32]">{frameFinishLabel(finish)}</span>
          </div>
          <div role="group" aria-label="Frame finish" className="grid grid-cols-3 gap-1.5">
            {FRAME_FINISHES.map((option) => (
              <button
                key={option}
                type="button"
                data-testid={`finish-toggle-${option}`}
                aria-pressed={finish === option}
                onClick={() => setFinish(option)}
                className={`rpg-chip flex min-h-9 items-center justify-center gap-1.5 px-2 py-1.5 font-mono text-[0.64rem] font-bold uppercase tracking-[0.06em] ${
                  finish === option ? 'rpg-chip--active' : ''
                }`}
              >
                <span className={`loft-swatch loft-swatch--${option}`} aria-hidden="true" />
                <span>{frameFinishLabel(option)}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Quick-jump 3-work rail (great for mobile thumbs & direct keyboard access) */}
      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
        {FRAMED_WORKS.map((work) => {
          const isNearby = nearbyWork?.id === work.id;
          return (
            <button
              key={work.id}
              type="button"
              data-testid={`work-quick-jump-${work.format}`}
              onClick={() => walkAndInspect(work)}
              className={`rpg-chip flex min-h-11 items-center justify-between px-3.5 py-2 text-left font-mono text-[0.68rem] font-bold uppercase tracking-[0.08em] ${
                isNearby ? 'rpg-chip--active' : ''
              }`}
            >
              <span>
                0{work.slotIndex} · {framedFormatLabel(work.format)}
              </span>
              <span className="opacity-80">
                {work.heightInches}″×{work.widthInches}″
              </span>
            </button>
          );
        })}
      </div>

      {/* Inspect Modal */}
      {inspectedWork && (
        <LoftInspectModal
          work={inspectedWork}
          finish={finish}
          onFinishChange={setFinish}
          onClose={() => setInspectedWork(null)}
          onInquire={(work) => {
            setInspectedWork(null);
            setInquiryWork(work);
          }}
          onContact={(work) => {
            setInspectedWork(null);
            setContactWork(work);
          }}
        />
      )}

      {/* Print quote inquiry modal (Buy now fallback when buyUrl is unset) */}
      {inquiryWork && (
        <Suspense fallback={null}>
          <InquiryModal
            photo={toInquiryPhoto(inquiryWork)}
            initialNotes={buildWorkInquiryNotes(inquiryWork, finish)}
            onClose={() => setInquiryWork(null)}
          />
        </Suspense>
      )}

      {/* Contact modal */}
      {contactWork && (
        <Suspense fallback={null}>
          <ContactModal
            initialSubject={`Framed work inquiry: ${contactWork.title}`}
            initialMessage={`${buildWorkInquiryNotes(contactWork, finish)}\n\nHi Alexander — I'd love to ask about this framed piece.`}
            onClose={() => setContactWork(null)}
          />
        </Suspense>
      )}
    </section>
  );
}
