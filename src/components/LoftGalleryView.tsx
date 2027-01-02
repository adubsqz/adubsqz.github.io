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
  LOFT_ROOMS,
  LOFT_STAGE_HEIGHT,
  LOFT_STAGE_WIDTH,
  buildWorkInquiryNotes,
  defaultHighlightedWorkId,
  formatDimensionsInches,
  framePixelSize,
  framedFormatLabel,
  wallPpiForRoom,
  worksForRoom,
  type FrameFinish,
  type FramedWork,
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

export default function LoftGalleryView() {
  const [activeRoomId, setActiveRoomId] = useState<LoftRoomId>(DEFAULT_ROOM_ID);
  const [highlightedWorkId, setHighlightedWorkId] = useState<string>(() =>
    defaultHighlightedWorkId(DEFAULT_ROOM_ID),
  );
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [finish, setFinish] = useState<FrameFinish>(DEFAULT_FRAME_FINISH);

  const [inspectedWork, setInspectedWork] = useState<FramedWork | null>(null);
  const [contactWork, setContactWork] = useState<FramedWork | null>(null);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const roomRef = useRef<LoftRoomId>(DEFAULT_ROOM_ID);
  const highlightRef = useRef<string>(defaultHighlightedWorkId(DEFAULT_ROOM_ID));
  const pointerStartRef = useRef<{ x: number; y: number } | null>(null);
  const swipeConsumedRef = useRef(false);
  const transitionTimerRef = useRef<number | null>(null);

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

  const modalOpen = Boolean(inspectedWork || contactWork);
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
      data-finish={finish}
      className="loft-gallery mx-auto w-full max-w-6xl px-3 pb-6 pt-3 sm:px-6 sm:pt-4"
      aria-label="Swipeable pixel-art Blue Living Room, Two-Story Loft, and Yellow Chair Room"
    >
      <div
        ref={stageRef}
        data-testid="loft-stage"
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        className="loft-stage relative aspect-[16/9] w-full cursor-grab overflow-hidden border-[3px] border-[#1a1714] bg-[#1a1714] shadow-[4px_4px_0_rgba(26,23,20,0.45)] active:cursor-grabbing"
      >
          <img
            src={activeRoom.backdropSrc}
            alt={activeRoom.backdropAlt}
            draggable={false}
            className="loft-stage__backdrop pointer-events-none block h-full w-full select-none object-cover"
          />

          {roomWorks.map((work) => {
            const px = framePixelSize(work, wallPpiForRoom(work.roomId));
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

      <div className="mt-3.5">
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
      </div>

      {inspectedWork && (
        <LoftInspectModal
          work={inspectedWork}
          finish={finish}
          onFinishChange={setFinish}
          onClose={() => setInspectedWork(null)}
          onContact={(work) => {
            setInspectedWork(null);
            setContactWork(work);
          }}
        />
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
