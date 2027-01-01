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
  DEFAULT_FRAME_FINISH,
  DEFAULT_ROOM_ID,
  FRAME_FINISHES,
  LIGHTING_PREFERENCES,
  LOFT_ROOMS,
  LOFT_ROOM_ORDER,
  LOFT_STAGE_HEIGHT,
  LOFT_STAGE_WIDTH,
  buildWorkInquiryNotes,
  defaultHighlightedWorkId,
  formatDimensionsInches,
  frameFinishLabel,
  framePixelSize,
  framedFormatLabel,
  lightingMoodLabel,
  lightingPreferenceLabel,
  resolveActiveLighting,
  toInquiryPhoto,
  worksForRoom,
  type FrameFinish,
  type FramedWork,
  type LightingPreference,
  type LoftRoomId,
} from '../framed-wall';
import {
  cycleHighlightedWorkId,
  neighborRoomId,
  roomIdAfterSwipe,
  workById,
  type SwipeDirection,
} from '../loft-navigation';
import FramedArtwork from './FramedArtwork';
import LoftInspectModal from './LoftInspectModal';

const ContactModal = lazy(() => import('./ContactModal'));
const InquiryModal = lazy(() => import('./InquiryModal'));

export interface LoftGalleryViewProps {
  /** Injectable clock for deterministic time-of-day tests and previews. */
  now?: Date;
}

export default function LoftGalleryView({ now }: LoftGalleryViewProps) {
  const [clock, setClock] = useState<Date>(() => now ?? new Date());
  const [activeRoomId, setActiveRoomId] = useState<LoftRoomId>(DEFAULT_ROOM_ID);
  const [highlightedWorkId, setHighlightedWorkId] = useState<string>(() =>
    defaultHighlightedWorkId(DEFAULT_ROOM_ID),
  );
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [lightingPref, setLightingPref] = useState<LightingPreference>('auto');
  const [finish, setFinish] = useState<FrameFinish>(DEFAULT_FRAME_FINISH);

  const [inspectedWork, setInspectedWork] = useState<FramedWork | null>(null);
  const [inquiryWork, setInquiryWork] = useState<FramedWork | null>(null);
  const [contactWork, setContactWork] = useState<FramedWork | null>(null);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const roomRef = useRef<LoftRoomId>(DEFAULT_ROOM_ID);
  const highlightRef = useRef<string>(defaultHighlightedWorkId(DEFAULT_ROOM_ID));
  const pointerStartRef = useRef<{ x: number; y: number } | null>(null);
  const swipeConsumedRef = useRef(false);
  const transitionTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (now) {
      setClock(now);
      return undefined;
    }
    const id = window.setInterval(() => setClock(new Date()), 60_000);
    return () => window.clearInterval(id);
  }, [now]);

  useEffect(() => {
    return () => {
      if (transitionTimerRef.current !== null) {
        window.clearTimeout(transitionTimerRef.current);
      }
    };
  }, []);

  const activeRoom = LOFT_ROOMS[activeRoomId];
  const roomWorks = useMemo(() => worksForRoom(activeRoomId), [activeRoomId]);
  const highlightedWork = useMemo(
    () => workById(roomWorks, highlightedWorkId) ?? roomWorks[0] ?? null,
    [roomWorks, highlightedWorkId],
  );

  const activeLighting = useMemo(
    () => resolveActiveLighting(lightingPref, clock),
    [lightingPref, clock],
  );

  const modalOpen = Boolean(inspectedWork || inquiryWork || contactWork);
  const canGoPrev = neighborRoomId(activeRoomId, 'left') !== null;
  const canGoNext = neighborRoomId(activeRoomId, 'right') !== null;

  const enterRoom = useCallback((nextRoomId: LoftRoomId) => {
    if (nextRoomId === roomRef.current) return;

    const nextHighlight = defaultHighlightedWorkId(nextRoomId);
    roomRef.current = nextRoomId;
    highlightRef.current = nextHighlight;
    setActiveRoomId(nextRoomId);
    setHighlightedWorkId(nextHighlight);
    setIsTransitioning(true);

    if (transitionTimerRef.current !== null) {
      window.clearTimeout(transitionTimerRef.current);
    }
    transitionTimerRef.current = window.setTimeout(() => {
      setIsTransitioning(false);
      transitionTimerRef.current = null;
    }, 190);
  }, []);

  const swipeRoom = useCallback(
    (direction: SwipeDirection) => {
      const nextRoomId = neighborRoomId(roomRef.current, direction);
      if (nextRoomId) enterRoom(nextRoomId);
    },
    [enterRoom],
  );

  const highlightWork = useCallback((work: FramedWork) => {
    highlightRef.current = work.id;
    setHighlightedWorkId(work.id);
  }, []);

  const openInspect = useCallback((work: FramedWork) => {
    highlightRef.current = work.id;
    setHighlightedWorkId(work.id);
    setInspectedWork(work);
  }, []);

  const selectOrInspect = useCallback(
    (work: FramedWork) => {
      if (swipeConsumedRef.current) {
        swipeConsumedRef.current = false;
        return;
      }
      if (highlightRef.current === work.id) {
        openInspect(work);
        return;
      }
      highlightWork(work);
    },
    [highlightWork, openInspect],
  );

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
      if (key === 'arrowleft') {
        event.preventDefault();
        swipeRoom('left');
        return;
      }
      if (key === 'arrowright') {
        event.preventDefault();
        swipeRoom('right');
        return;
      }
      if (key === 'arrowup' || key === 'arrowdown') {
        event.preventDefault();
        const nextId = cycleHighlightedWorkId(
          roomRef.current,
          highlightRef.current,
          key === 'arrowup' ? -1 : 1,
        );
        highlightRef.current = nextId;
        setHighlightedWorkId(nextId);
        return;
      }

      if ((key === ' ' || key === 'enter') && highlightedWork) {
        if (target?.tagName === 'BUTTON') return;
        event.preventDefault();
        openInspect(highlightedWork);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [highlightedWork, modalOpen, openInspect, swipeRoom]);

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 && event.pointerType === 'mouse') return;
    pointerStartRef.current = { x: event.clientX, y: event.clientY };
    swipeConsumedRef.current = false;
  };

  const handlePointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    const start = pointerStartRef.current;
    pointerStartRef.current = null;
    if (!start) return;
    const nextRoomId = roomIdAfterSwipe(roomRef.current, {
      dx: event.clientX - start.x,
      dy: event.clientY - start.y,
    });
    if (!nextRoomId) return;
    swipeConsumedRef.current = true;
    enterRoom(nextRoomId);
  };

  const handlePointerCancel = () => {
    pointerStartRef.current = null;
  };

  return (
    <section
      data-testid="loft-gallery"
      data-ground="grain-paper"
      data-room={activeRoomId}
      data-lighting={activeLighting}
      data-finish={finish}
      className="loft-gallery mx-auto w-full max-w-6xl px-3 pb-6 pt-3 sm:px-6 sm:pt-4"
      aria-label="Swipeable pixel-art Blue Living Room, Two-Story Loft, and Yellow Chair Room"
    >
      <nav aria-label="Rooms" className="mb-3 grid grid-cols-3 gap-2">
        {LOFT_ROOM_ORDER.map((roomId) => {
          const room = LOFT_ROOMS[roomId];
          const isCurrent = roomId === activeRoomId;
          const count = worksForRoom(roomId).length;
          return (
            <button
              key={roomId}
              type="button"
              data-testid={`room-tab-${roomId}`}
              aria-current={isCurrent ? 'page' : undefined}
              onClick={() => enterRoom(roomId)}
              className={`rpg-chip flex min-h-11 flex-col items-start justify-center px-2.5 py-1.5 text-left font-mono sm:flex-row sm:items-center sm:justify-between sm:px-3.5 ${
                isCurrent ? 'rpg-chip--active' : ''
              }`}
            >
              <span className="text-[0.65rem] font-bold uppercase tracking-[0.09em] sm:text-[0.72rem]">
                {isCurrent ? `▶ ${room.number} · ${room.name}` : `${room.number} · ${room.name}`}
              </span>
              <span className="hidden text-[0.6rem] uppercase tracking-[0.08em] opacity-80 md:inline">
                {count} works
              </span>
            </button>
          );
        })}
      </nav>

      <div
        ref={stageRef}
        data-testid="loft-stage"
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        className={`loft-stage loft-stage--${activeLighting} relative aspect-[16/9] w-full cursor-grab overflow-hidden border-[3px] border-[#1a1714] bg-[#1a1714] shadow-[4px_4px_0_rgba(26,23,20,0.45)] active:cursor-grabbing`}
      >
          <img
            src={activeRoom.backdropSrc}
            alt={activeRoom.backdropAlt}
            draggable={false}
            className="loft-stage__backdrop pointer-events-none block h-full w-full select-none object-cover"
          />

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

          {roomWorks.map((work) => {
            const px = framePixelSize(work);
            const widthPercent = Number(((px.widthPx / LOFT_STAGE_WIDTH) * 100).toFixed(2));
            const heightPercent = Number(((px.heightPx / LOFT_STAGE_HEIGHT) * 100).toFixed(2));
            const isHighlighted = highlightedWork?.id === work.id;

            return (
              <button
                key={work.id}
                type="button"
                data-testid="loft-framed-work"
                data-work-id={work.id}
                data-room-id={work.roomId}
                data-wall={work.wall}
                data-highlighted={isHighlighted ? 'true' : 'false'}
                data-width-inches={work.widthInches}
                data-height-inches={work.heightInches}
                aria-pressed={isHighlighted}
                aria-label={
                  isHighlighted
                    ? `Open ${work.title} larger (${formatDimensionsInches(work)})`
                    : `Highlight ${work.title} (${formatDimensionsInches(work)})`
                }
                onClick={(event) => {
                  event.stopPropagation();
                  selectOrInspect(work);
                }}
                className={`loft-wall-slot loft-wall-slot--center ${isHighlighted ? 'loft-wall-slot--active' : ''} absolute z-20 -translate-x-1/2 -translate-y-1/2 cursor-pointer border-0 bg-transparent p-0 focus-visible:outline-none`}
                style={{
                  left: `${work.hangLeftPercent}%`,
                  top: `${work.hangTopPercent}%`,
                  width: `${widthPercent}%`,
                  height: `${heightPercent}%`,
                }}
              >
                <div className="loft-wall-tilt loft-wall-tilt--center relative h-full w-full">
                  {isHighlighted && (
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

          <div
            aria-hidden="true"
            data-testid="room-location-badge"
            className="pointer-events-none absolute bottom-2 left-2 z-30 max-w-[46%] border-2 border-[#1a1714] bg-[#f7f2e8]/92 px-1.5 py-0.5 font-mono text-[0.52rem] font-bold uppercase tracking-[0.11em] text-[#1a1714] shadow-[2px_2px_0_rgba(26,23,20,0.45)] sm:bottom-3 sm:left-3.5 sm:max-w-none sm:px-2.5 sm:py-1 sm:text-[0.66rem]"
          >
            <span className="sm:hidden">
              {activeRoom.number} · {activeRoom.shortName}
            </span>
            <span className="hidden sm:inline">
              {activeRoom.number} · {activeRoom.name}
            </span>
          </div>

          <div
            aria-hidden="true"
            className={`loft-transition-curtain pointer-events-none absolute inset-0 z-40 ${
              isTransitioning ? 'loft-transition-curtain--active' : ''
            }`}
          />
      </div>

      <div className="mt-2 flex items-center justify-between gap-2">
        <button
          type="button"
          data-testid="room-prev-btn"
          aria-label="Previous room"
          disabled={!canGoPrev}
          onClick={() => swipeRoom('left')}
          className="loft-room-nav rpg-chip min-h-11 min-w-11 px-3 font-mono text-sm font-bold disabled:cursor-not-allowed disabled:opacity-35"
        >
          ◀ Previous
        </button>
        <p className="font-mono text-[0.62rem] font-bold uppercase tracking-[0.1em] text-[#4a453e]">
          {activeRoom.number} / 03 · swipe rooms
        </p>
        <button
          type="button"
          data-testid="room-next-btn"
          aria-label="Next room"
          disabled={!canGoNext}
          onClick={() => swipeRoom('right')}
          className="loft-room-nav rpg-chip min-h-11 min-w-11 px-3 font-mono text-sm font-bold disabled:cursor-not-allowed disabled:opacity-35"
        >
          Next ▶
        </button>
      </div>

      <div className="mt-3.5 grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)_minmax(0,0.9fr)]">
        <div className="rpg-panel flex flex-col justify-between gap-2.5 p-3.5 sm:p-4">
          {highlightedWork ? (
            <>
              <div>
                <p className="font-mono text-[0.66rem] font-bold uppercase tracking-[0.14em] text-[#a63c32]">
                  Selected · {framedFormatLabel(highlightedWork.format)}
                </p>
                <p className="mt-0.5 font-display text-lg font-semibold leading-snug text-[#1a1714]">
                  {highlightedWork.title}
                </p>
                <p className="font-mono text-xs font-semibold text-[#4a453e]">
                  {formatDimensionsInches(highlightedWork)}
                </p>
              </div>
              <button
                type="button"
                data-testid="hud-inspect-btn"
                onClick={() => openInspect(highlightedWork)}
                className="rpg-action rpg-action--primary flex min-h-10 items-center justify-between px-3.5 py-2 font-mono text-xs font-bold uppercase tracking-[0.12em]"
              >
                <span>▶ Open larger</span>
                <span className="text-[0.65rem] opacity-80">TAP AGAIN / ENTER</span>
              </button>
            </>
          ) : (
            <div className="flex h-full flex-col justify-between gap-2">
              <div>
                <p className="font-mono text-[0.66rem] font-bold uppercase tracking-[0.14em] text-[#a63c32]">
                  {activeRoom.number} · {activeRoom.name} — {activeRoom.districtTag}
                </p>
                <p className="mt-1 text-sm leading-snug text-[#1a1714]">{activeRoom.vibe}</p>
              </div>
            </div>
          )}
          <p className="font-mono text-[0.66rem] uppercase tracking-[0.09em] text-[#4a453e]">
            Swipe or ◀ ▶ · arrows change rooms · tap a picture to highlight, tap again to enlarge
          </p>
        </div>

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

      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {roomWorks.map((work) => {
          const isHighlighted = highlightedWork?.id === work.id;
          return (
            <button
              key={work.id}
              type="button"
              data-testid={`work-quick-jump-${work.slotIndex}`}
              onClick={() => selectOrInspect(work)}
              className={`rpg-chip flex min-h-11 items-center justify-between gap-2 px-3 py-2 text-left font-mono text-[0.65rem] font-bold uppercase tracking-[0.07em] ${
                isHighlighted ? 'rpg-chip--active' : ''
              }`}
            >
              <span className="truncate">
                {String(work.slotIndex).padStart(2, '0')} · {work.title}
              </span>
              <span className="shrink-0 opacity-80">
                {work.heightInches}″×{work.widthInches}″
              </span>
            </button>
          );
        })}
      </div>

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

      {inquiryWork && (
        <Suspense fallback={null}>
          <InquiryModal
            photo={toInquiryPhoto(inquiryWork)}
            initialNotes={buildWorkInquiryNotes(inquiryWork, finish)}
            onClose={() => setInquiryWork(null)}
          />
        </Suspense>
      )}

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
