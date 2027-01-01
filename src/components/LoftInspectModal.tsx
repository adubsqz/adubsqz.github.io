import { useState } from 'react';
import {
  FRAME_FINISHES,
  ROOM_SOFA_BACKDROP_SRC,
  ROOM_SOFA_WIDTH_INCHES,
  formatDimensionsInches,
  frameFinishLabel,
  framedFormatLabel,
  loftWallLabel,
  roomLabel,
  roomScaleBox,
  worksForRoom,
  type FrameFinish,
  type FramedWork,
} from '../framed-wall';
import FramedArtwork from './FramedArtwork';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from './ui/dialog';

export interface LoftInspectModalProps {
  work: FramedWork;
  finish: FrameFinish;
  onFinishChange: (finish: FrameFinish) => void;
  onClose: () => void;
  onContact: (work: FramedWork) => void;
  onInquire: (work: FramedWork) => void;
}

export default function LoftInspectModal({
  work,
  finish,
  onFinishChange,
  onClose,
  onContact,
  onInquire,
}: LoftInspectModalProps) {
  const [roomScale, setRoomScale] = useState(false);
  const scaleBox = roomScaleBox(work);
  const hasExternalBuyUrl = Boolean(work.buyUrl && work.buyUrl.trim().length > 0);

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        data-testid="loft-inspect-dialog"
        className="rpg-dialog fixed inset-x-3 left-3 right-3 top-1/2 z-[120] max-h-[92dvh] w-auto max-w-4xl translate-x-0 -translate-y-1/2 overflow-y-auto rounded-none p-0 sm:inset-x-auto sm:left-1/2 sm:right-auto sm:w-[calc(100%-2rem)] sm:-translate-x-1/2"
      >
        <div className="flex items-start justify-between gap-4 border-b-2 border-[#1a1714] bg-[#ebe3d4] px-4 py-3.5 sm:px-6">
          <DialogHeader className="min-w-0 space-y-1 text-left">
            <div className="flex flex-wrap items-center gap-2 font-mono text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-[#a63c32]">
              <span>{roomLabel(work.roomId)}</span>
              <span aria-hidden="true">·</span>
              <span>{loftWallLabel(work.wall)}</span>
              <span aria-hidden="true">·</span>
              <span>{framedFormatLabel(work.format)}</span>
              <span aria-hidden="true">·</span>
              <span>
                {String(work.slotIndex).padStart(2, '0')} / {String(worksForRoom(work.roomId).length).padStart(2, '0')}
              </span>
            </div>
            <DialogTitle className="font-display text-xl font-semibold text-[#1a1714] sm:text-2xl">
              {work.title}
            </DialogTitle>
            <DialogDescription className="text-xs text-[#4a453e] sm:text-sm">
              {work.subtitle}
            </DialogDescription>
          </DialogHeader>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close inspect dialog"
            className="rpg-chip min-h-10 min-w-10 shrink-0 px-3 py-1.5 font-mono text-sm font-bold"
          >
            ✕
          </button>
        </div>

        <div className="grid grid-cols-1 gap-5 bg-[#f7f2e8] p-4 sm:p-6 md:grid-cols-[minmax(0,1.35fr)_minmax(15rem,1fr)]">
          {/* Preview stage: Close-up framed original OR true-to-scale 84" sofa room preview */}
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[0.7rem] font-semibold uppercase tracking-[0.12em] text-[#4a453e]">
                {roomScale ? `Room scale (${ROOM_SOFA_WIDTH_INCHES}″ sofa)` : 'Zero-glare framed study'}
              </span>
              <button
                type="button"
                data-testid="room-scale-toggle"
                aria-pressed={roomScale}
                onClick={() => setRoomScale((prev) => !prev)}
                className={`rpg-chip min-h-9 px-3 py-1 font-mono text-[0.7rem] font-bold uppercase tracking-[0.1em] ${
                  roomScale ? 'rpg-chip--active' : ''
                }`}
              >
                {roomScale ? '▶ ROOM SCALE: ON' : 'ROOM SCALE'}
              </button>
            </div>

            {roomScale ? (
              <div
                data-testid="room-scale-stage"
                className="relative aspect-[16/9] w-full overflow-hidden border-2 border-[#1a1714] bg-[#ebe3d4]"
              >
                <img
                  src={ROOM_SOFA_BACKDROP_SRC}
                  alt="Stylized home living room with an 84-inch sofa for true-to-inch print scale"
                  draggable={false}
                  className="block h-full w-full select-none object-cover"
                />
                <div
                  data-testid="room-scale-frame"
                  className="absolute left-1/2 -translate-x-1/2"
                  style={{
                    width: `${scaleBox.widthPercent}%`,
                    height: `${scaleBox.heightPercent}%`,
                    top: `${scaleBox.topPercent}%`,
                  }}
                >
                  <FramedArtwork work={work} finish={finish} variant="room-scale" />
                </div>
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-[15.2%] bottom-[4.5%] flex items-center justify-between"
                >
                  <span className="h-2.5 w-[2px] bg-[#1a1714]/75" />
                  <span className="mx-1.5 flex-1 border-t-2 border-dashed border-[#1a1714]/65" />
                  <span className="border-2 border-[#1a1714] bg-[#f7f2e8]/95 px-2 py-0.5 font-mono text-[0.58rem] font-bold uppercase tracking-[0.1em] text-[#1a1714] shadow-[2px_2px_0_rgba(26,23,20,0.3)]">
                    {ROOM_SOFA_WIDTH_INCHES}″ SOFA · {work.heightInches}″×{work.widthInches}″ TRUE SCALE
                  </span>
                  <span className="mx-1.5 flex-1 border-t-2 border-dashed border-[#1a1714]/65" />
                  <span className="h-2.5 w-[2px] bg-[#1a1714]/75" />
                </div>
              </div>
            ) : (
              <div
                data-testid="close-inspect-stage"
                className="flex min-h-[16rem] items-center justify-center border-2 border-[#1a1714] bg-[#2a241f] p-5 sm:min-h-[21rem] sm:p-7"
              >
                <div
                  className="relative"
                  style={{
                    aspectRatio: `${work.widthInches} / ${work.heightInches}`,
                    width:
                      work.widthInches >= work.heightInches
                        ? 'min(100%, 26rem)'
                        : `min(100%, ${Math.round((work.widthInches / work.heightInches) * 21)}rem)`,
                    maxHeight: '21rem',
                  }}
                >
                  <FramedArtwork work={work} finish={finish} variant="inspect" />
                </div>
              </div>
            )}
          </div>

          {/* RPG spec sheet & actions */}
          <div className="flex flex-col justify-between gap-4">
            <div className="space-y-4">
              <dl className="grid grid-cols-2 gap-2.5 border-2 border-[#1a1714] bg-[#f4efe6] p-3 font-mono text-xs">
                <div>
                  <dt className="text-[0.65rem] uppercase tracking-[0.12em] text-[#4a453e]">
                    Length × Width
                  </dt>
                  <dd
                    data-testid="inspect-dimensions"
                    className="mt-0.5 font-bold text-[#1a1714]"
                  >
                    {formatDimensionsInches(work)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[0.65rem] uppercase tracking-[0.12em] text-[#4a453e]">
                    Format
                  </dt>
                  <dd data-testid="inspect-format" className="mt-0.5 font-bold text-[#1a1714]">
                    {framedFormatLabel(work.format)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[0.65rem] uppercase tracking-[0.12em] text-[#4a453e]">
                    Frame Finish
                  </dt>
                  <dd className="mt-0.5 font-bold text-[#1a1714]">
                    {frameFinishLabel(finish)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[0.65rem] uppercase tracking-[0.12em] text-[#4a453e]">
                    Glazing
                  </dt>
                  <dd className="mt-0.5 font-bold text-[#1a1714]">
                    {finish === 'acrylic' ? 'Acrylic · Float Mount' : 'Matte · Zero Glare'}
                  </dd>
                </div>
              </dl>

              <div>
                <p className="mb-2 font-mono text-[0.68rem] font-semibold uppercase tracking-[0.12em] text-[#4a453e]">
                  Frame finish
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {FRAME_FINISHES.map((option) => (
                    <button
                      key={option}
                      type="button"
                      aria-pressed={finish === option}
                      onClick={() => onFinishChange(option)}
                      className={`rpg-chip min-h-10 px-2 py-1.5 font-mono text-[0.68rem] font-bold uppercase tracking-[0.06em] ${
                        finish === option ? 'rpg-chip--active' : ''
                      }`}
                    >
                      {frameFinishLabel(option)}
                    </button>
                  ))}
                </div>
              </div>

              {work.isPlaceholderOriginal && work.placeholderNote && (
                <p className="border-l-2 border-[#a63c32] bg-[#ebe3d4]/80 px-3 py-2 font-mono text-[0.68rem] leading-relaxed text-[#4a453e]">
                  {work.placeholderNote}
                </p>
              )}
            </div>

            <div className="flex flex-col gap-2.5 border-t-2 border-[#1a1714] pt-4">
              {hasExternalBuyUrl ? (
                <a
                  href={work.buyUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid="inspect-buy-now"
                  className="rpg-action rpg-action--primary flex min-h-11 items-center justify-between px-4 py-2.5 font-mono text-xs font-bold uppercase tracking-[0.12em]"
                >
                  <span>▶ Buy now</span>
                  <span aria-hidden="true">↗</span>
                </a>
              ) : (
                <button
                  type="button"
                  data-testid="inspect-buy-now"
                  onClick={() => onInquire(work)}
                  className="rpg-action rpg-action--primary flex min-h-11 items-center justify-between px-4 py-2.5 font-mono text-xs font-bold uppercase tracking-[0.12em]"
                >
                  <span>▶ Buy now</span>
                  <span className="text-[0.68rem] opacity-80">Print quote</span>
                </button>
              )}

              <button
                type="button"
                data-testid="inspect-contact-me"
                onClick={() => onContact(work)}
                className="rpg-action rpg-action--secondary flex min-h-11 items-center justify-between px-4 py-2.5 font-mono text-xs font-bold uppercase tracking-[0.12em]"
              >
                <span>Contact me</span>
                <span className="text-[0.68rem] opacity-70">adubsqz@gmail.com</span>
              </button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
