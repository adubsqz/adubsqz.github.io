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
  DEFAULT_ROOM_ID,
  FRAME_FINISHES,
  LIGHTING_PREFERENCES,
  LOFT_ROOMS,
  LOFT_ROOM_ORDER,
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
  worksForRoom,
  type FrameFinish,
  type FramedWork,
  type LightingPreference,
  type LoftRoomId,
  type LoftRoomMeta,
  type LoftWall,
} from '../framed-wall';
import {
  INITIAL_TRAINER_POS,
  clampToLoftFloor,
  directionFromDelta,
  doorwaysForRoom,
  findNearbyWork,
  findPressedEdgeExit,
  findTriggeredDoorway,
  hotspotForWall,
  roomNavigationConfig,
  spriteDepthScale,
  stagePointFromNormalized,
  stepTowardTarget,
  type DoorwayTarget,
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

const KEY_SPEED_PX_PER_SEC = 240;
const CLICK_SPEED_PX_PER_SEC = 305;
const DOORWAY_COOLDOWN_MS = 450;

function assertNever(value: never): never {
  throw new Error(`Unexpected wall: ${String(value)}`);
}

interface WallPlacementStyle {
  leftPercent: number;
  topPercent: number;
  wrapperClass: string;
  innerClass: string;
}

function wallPlacement(wall: LoftWall, room: LoftRoomMeta): WallPlacementStyle {
  const slot = room.wallSlots[wall];
  switch (wall) {
    case 'left':
    case 'center-left':
    case 'center-right':
    case 'right':
      return {
        leftPercent: slot.leftPercent,
        topPercent: slot.topPercent,
        wrapperClass: 'loft-wall-slot loft-wall-slot--center',
        innerClass: 'loft-wall-tilt loft-wall-tilt--center',
      };
    default:
      return assertNever(wall);
  }
}

function doorwayArrow(side: DoorwayTarget['side']): string {
  switch (side) {
    case 'left':
      return '◀';
    case 'right':
      return '▶';
    case 'up':
      return '▲';
    case 'down':
      return '▼';
    default:
      return assertNever(side);
  }
}

export default function LoftGalleryView({ now }: LoftGalleryViewProps) {
  const [clock, setClock] = useState<Date>(() => now ?? new Date());
  const [activeRoomId, setActiveRoomId] = useState<LoftRoomId>(DEFAULT_ROOM_ID);
  const [isTransitioning, setIsTransitioning] = useState(false);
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
  const pendingDoorwayRef = useRef<DoorwayTarget | null>(null);
  const roomRef = useRef<LoftRoomId>(DEFAULT_ROOM_ID);
  const posRef = useRef<LoftPoint>(INITIAL_TRAINER_POS);
  const dirRef = useRef<WalkDirection>('up');
  const stepAccumRef = useRef<number>(0);
  const doorCooldownUntilRef = useRef<number>(0);
  const transitionTimerRef = useRef<number | null>(null);

  // Keep injectable test clock synchronized, otherwise refresh local time once per minute.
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
  const roomDoorways = useMemo(() => doorwaysForRoom(activeRoomId), [activeRoomId]);

  const activeLighting = useMemo(
    () => resolveActiveLighting(lightingPref, clock),
    [lightingPref, clock],
  );

  const nearbyWork = useMemo(
    () => findNearbyWork(trainerPos, roomWorks, undefined, activeRoomId),
    [trainerPos, roomWorks, activeRoomId],
  );

  const modalOpen = Boolean(inspectedWork || inquiryWork || contactWork);

  const enterRoom = useCallback(
    (
      nextRoomId: LoftRoomId,
      options?: { entryPos?: LoftPoint; entryDirection?: WalkDirection },
    ) => {
      if (nextRoomId === roomRef.current) return;

      const cfg = roomNavigationConfig(nextRoomId);
      const landingPos = clampToLoftFloor(options?.entryPos ?? cfg.initialPos, nextRoomId);
      const landingDir = options?.entryDirection ?? 'up';

      targetRef.current = null;
      pendingInspectRef.current = null;
      pendingDoorwayRef.current = null;
      keysRef.current.clear();
      doorCooldownUntilRef.current = performance.now() + DOORWAY_COOLDOWN_MS;

      roomRef.current = nextRoomId;
      posRef.current = landingPos;
      dirRef.current = landingDir;

      setActiveRoomId(nextRoomId);
      setTrainerPos(landingPos);
      setDirection(landingDir);
      setWalkFrame(0);
      setIsTransitioning(true);

      if (transitionTimerRef.current !== null) {
        window.clearTimeout(transitionTimerRef.current);
      }
      transitionTimerRef.current = window.setTimeout(() => {
        setIsTransitioning(false);
        transitionTimerRef.current = null;
      }, 190);
    },
    [],
  );

  const openInspect = useCallback((work: FramedWork) => {
    targetRef.current = null;
    pendingInspectRef.current = null;
    pendingDoorwayRef.current = null;
    setWalkFrame(0);
    setInspectedWork(work);
  }, []);

  const walkAndInspect = useCallback(
    (work: FramedWork) => {
      const spot = hotspotForWall(work.wall, roomRef.current);
      const dist = Math.hypot(posRef.current.x - spot.x, posRef.current.y - spot.y);
      if (dist <= 95) {
        openInspect(work);
        return;
      }
      pendingDoorwayRef.current = null;
      targetRef.current = spot;
      pendingInspectRef.current = work;
    },
    [openInspect],
  );

  const walkThroughDoorway = useCallback(
    (doorway: DoorwayTarget) => {
      const dist = Math.hypot(
        posRef.current.x - doorway.trigger.x,
        posRef.current.y - doorway.trigger.y,
      );
      if (dist <= 115) {
        enterRoom(doorway.targetRoomId, {
          entryPos: doorway.entryPos,
          entryDirection: doorway.entryDirection,
        });
        return;
      }
      pendingInspectRef.current = null;
      pendingDoorwayRef.current = doorway;
      targetRef.current = doorway.trigger;
    },
    [enterRoom],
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
        pendingDoorwayRef.current = null;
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

  // Smooth 60fps walk loop for keyboard movement, click-to-walk, and room-to-room doorways.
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

      const currentRoom = roomRef.current;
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
        const nextPos = clampToLoftFloor(
          {
            x: posRef.current.x + dx,
            y: posRef.current.y + dy,
          },
          currentRoom,
        );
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
          currentRoom,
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
          if (pendingDoorwayRef.current) {
            const doorway = pendingDoorwayRef.current;
            pendingDoorwayRef.current = null;
            enterRoom(doorway.targetRoomId, {
              entryPos: doorway.entryPos,
              entryDirection: doorway.entryDirection,
            });
            rafId = window.requestAnimationFrame(tick);
            return;
          }
          if (pendingInspectRef.current) {
            const toOpen = pendingInspectRef.current;
            pendingInspectRef.current = null;
            setWalkFrame(0);
            setInspectedWork(toOpen);
          }
        }
      }

      // Check floor doorway mats and arrow-key edge exits during active walking
      if (nowMs >= doorCooldownUntilRef.current) {
        const edgeExit =
          kx !== 0 || ky !== 0
            ? findPressedEdgeExit(posRef.current, roomRef.current, kx, ky)
            : null;
        const triggered = edgeExit ?? (moved ? findTriggeredDoorway(posRef.current, roomRef.current) : null);
        if (triggered) {
          enterRoom(triggered.targetRoomId, {
            entryPos: triggered.entryPos,
            entryDirection: triggered.entryDirection,
          });
          rafId = window.requestAnimationFrame(tick);
          return;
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
  }, [modalOpen, enterRoom]);

  const handleStageClick = (event: React.MouseEvent<HTMLDivElement>) => {
    const stageEl = stageRef.current;
    if (!stageEl) return;
    const rect = stageEl.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const normX = (event.clientX - rect.left) / rect.width;
    const normY = (event.clientY - rect.top) / rect.height;
    pendingInspectRef.current = null;
    pendingDoorwayRef.current = null;
    targetRef.current = stagePointFromNormalized(normX, normY, roomRef.current);
  };

  const trainerScale = spriteDepthScale(trainerPos.y, activeRoomId);

  return (
    <section
      data-testid="loft-gallery"
      data-ground="grain-paper"
      data-room={activeRoomId}
      data-lighting={activeLighting}
      data-finish={finish}
      className="loft-gallery mx-auto w-full max-w-6xl px-3 pb-6 pt-3 sm:px-6 sm:pt-4"
      aria-label="Walkable mid-century living room, gallery, bedroom, and reading room"
    >
      {/* 4-Room Floor-Plan Navigator (walk through doorways OR hop between rooms directly) */}
      <nav
        aria-label="Connected rooms"
        className="mb-3 grid grid-cols-2 gap-2 sm:grid-cols-4"
      >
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

      {/* 16:9 HD-2D Walkable Room Stage */}
      <div
        ref={stageRef}
        data-testid="loft-stage"
        onClick={handleStageClick}
        className={`loft-stage loft-stage--${activeLighting} relative aspect-[16/9] w-full cursor-crosshair overflow-hidden border-[3px] border-[#1a1714] bg-[#1a1714] shadow-[4px_4px_0_rgba(26,23,20,0.45)]`}
      >
        <img
          src={activeRoom.backdropSrc}
          alt={activeRoom.backdropAlt}
          draggable={false}
          className="loft-stage__backdrop pointer-events-none block h-full w-full select-none object-cover"
        />

        {/* Time-of-day dynamic window light shafts & evening lamp pools */}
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

        {/* Walkable Room-to-Room Doorway Threshold Mats */}
        {roomDoorways.map((doorway) => (
          <button
            key={doorway.side}
            type="button"
            data-testid={`room-doorway-${doorway.side}`}
            aria-label={`Walk to ${LOFT_ROOMS[doorway.targetRoomId].name}`}
            onClick={(event) => {
              event.stopPropagation();
              walkThroughDoorway(doorway);
            }}
            className={`loft-doorway loft-doorway--${doorway.side} absolute z-20 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1 border-0 bg-transparent p-1`}
            style={{
              left: `${(doorway.trigger.x / LOFT_STAGE_WIDTH) * 100}%`,
              top: `${(doorway.trigger.y / LOFT_STAGE_HEIGHT) * 100}%`,
            }}
          >
            <span className="loft-doorway__pill font-mono text-[0.55rem] font-bold uppercase tracking-[0.1em] sm:text-[0.65rem]">
              {doorway.side === 'left' || doorway.side === 'up'
                ? `${doorwayArrow(doorway.side)} ${doorway.label}`
                : `${doorway.label} ${doorwayArrow(doorway.side)}`}
            </span>
            <span className="loft-doorway__mat" aria-hidden="true" />
          </button>
        ))}

        {/* True-to-scale watermarked manifest works hung on the straight-on back wall */}
        {roomWorks.map((work) => {
          const placement = wallPlacement(work.wall, activeRoom);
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
              data-room-id={work.roomId}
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

        {/* Minimal in-stage Tokyo/GBA location plate (top-left) */}
        <div
          aria-hidden="true"
          data-testid="room-location-badge"
          className="pointer-events-none absolute left-2 top-2 z-30 border-2 border-[#1a1714] bg-[#f7f2e8]/92 px-1.5 py-0.5 font-mono text-[0.52rem] font-bold uppercase tracking-[0.11em] text-[#1a1714] shadow-[2px_2px_0_rgba(26,23,20,0.45)] sm:left-3.5 sm:top-3 sm:px-2.5 sm:py-1 sm:text-[0.66rem]"
        >
          {activeRoom.number} · {activeRoom.name} · {lightingMoodLabel(activeLighting)}
          {lightingPref === 'auto' ? ' (LOCAL)' : ''}
        </div>

        {/* Pokemon indoor room-transition blink curtain */}
        <div
          aria-hidden="true"
          className={`loft-transition-curtain pointer-events-none absolute inset-0 z-40 ${
            isTransitioning ? 'loft-transition-curtain--active' : ''
          }`}
        />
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
                  {activeRoom.number} · {activeRoom.name} — {activeRoom.districtTag}
                </p>
                <p className="mt-1 text-sm leading-snug text-[#1a1714]">
                  {activeRoom.vibe}
                </p>
              </div>
              <p className="font-mono text-[0.66rem] uppercase tracking-[0.09em] text-[#4a453e]">
                WASD / Arrows · Walk off a doorway edge to change rooms · Tap any frame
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

      {/* Quick-jump 4-work rail for the current room */}
      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {roomWorks.map((work) => {
          const isNearby = nearbyWork?.id === work.id;
          return (
            <button
              key={work.id}
              type="button"
              data-testid={`work-quick-jump-${work.slotIndex}`}
              onClick={() => walkAndInspect(work)}
              className={`rpg-chip flex min-h-11 items-center justify-between gap-2 px-3 py-2 text-left font-mono text-[0.65rem] font-bold uppercase tracking-[0.07em] ${
                isNearby ? 'rpg-chip--active' : ''
              }`}
            >
              <span className="truncate">
                0{work.slotIndex} · {work.title}
              </span>
              <span className="shrink-0 opacity-80">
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
