import {
  stillLifeAssetUrl,
  type FrameFinish,
  type FramedFormat,
  type FramedWork,
} from '../framed-wall';

export interface FramedArtworkProps {
  work: FramedWork;
  finish: FrameFinish;
  /** Render variant tunes frame border thickness and subtle water-stamp sizing. */
  variant?: 'wall' | 'inspect' | 'room-scale';
  className?: string;
}

function assertNever(value: never): never {
  throw new Error(`Unexpected variant: ${String(value)}`);
}

function frameFinishClass(finish: FrameFinish): string {
  switch (finish) {
    case 'matte-black':
      return 'loft-frame--matte-black';
    case 'studio-white':
      return 'loft-frame--studio-white';
    case 'acrylic':
      return 'loft-frame--acrylic';
    default:
      return assertNever(finish);
  }
}

function matPaddingPercent(work: FramedWork): { x: number; y: number } {
  if (work.matInches <= 0) return { x: 0, y: 0 };
  const x = Math.min(20, (work.matInches / work.widthInches) * 100);
  const y = Math.min(20, (work.matInches / work.heightInches) * 100);
  return { x: Number(x.toFixed(2)), y: Number(y.toFixed(2)) };
}

function renderPlates(
  work: FramedWork,
  format: FramedFormat,
  variant: 'wall' | 'inspect' | 'room-scale',
) {
  const stampText = variant === 'room-scale' ? 'ADUB' : 'adubs.site · ADUB';
  const stampSize =
    variant === 'inspect'
      ? 'text-[0.8rem] tracking-[0.26em]'
      : variant === 'room-scale'
        ? 'text-[0.42rem] tracking-[0.18em]'
        : 'text-[0.55rem] tracking-[0.2em]';

  const waterStamp = (
    <span
      data-testid="framed-water-stamp"
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 z-20 flex items-center justify-center overflow-hidden select-none ${stampSize}`}
      style={{ userSelect: 'none', WebkitUserSelect: 'none' }}
    >
      <span
        className="whitespace-nowrap font-mono font-semibold uppercase"
        style={{
          transform: 'rotate(-22deg)',
          color: 'rgba(255, 252, 245, 0.24)',
          textShadow: '0 1px 2px rgba(20, 16, 12, 0.42)',
        }}
      >
        {stampText}
      </span>
    </span>
  );

  switch (format) {
    case 'singular': {
      const plate = work.plates[0];
      const pad = matPaddingPercent(work);
      return (
        <div
          className="loft-mat relative flex h-full w-full items-center justify-center"
          style={{ padding: `${pad.y}% ${pad.x}%` }}
        >
          <div className="loft-aperture relative h-full w-full overflow-hidden">
            <img
              src={stillLifeAssetUrl(plate.manifestPath)}
              alt={plate.alt}
              draggable={false}
              loading="eager"
              decoding="async"
              className="pointer-events-none block h-full w-full select-none object-cover"
            />
            {waterStamp}
          </div>
          {variant !== 'room-scale' && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute font-sans uppercase select-none"
              style={{
                right: `${pad.x}%`,
                bottom: `${Math.max(2, pad.y * 0.38)}%`,
                fontSize: variant === 'inspect' ? '9px' : '6px',
                letterSpacing: '0.24em',
                color: 'rgba(52, 46, 40, 0.5)',
              }}
            >
              ADUB
            </span>
          )}
        </div>
      );
    }

    case 'triptych': {
      const pad = matPaddingPercent(work);
      return (
        <div
          className="loft-mat relative flex h-full w-full flex-col justify-between"
          style={{
            padding: `${Math.max(5.5, pad.y)}% ${Math.max(10, pad.x)}%`,
            gap: '4.5%',
          }}
        >
          {work.plates.map((plate) => (
            <div
              key={plate.manifestPath}
              className="loft-aperture relative w-full flex-1 overflow-hidden"
            >
              <img
                src={stillLifeAssetUrl(plate.manifestPath)}
                alt={plate.alt}
                draggable={false}
                loading="eager"
                decoding="async"
                className="pointer-events-none block h-full w-full select-none object-cover"
              />
              {waterStamp}
            </div>
          ))}
        </div>
      );
    }

    case 'mosaic': {
      const plate = work.plates[0];
      return (
        <div className="loft-aperture relative h-full w-full overflow-hidden bg-[#1a1714]">
          <img
            src={stillLifeAssetUrl(plate.manifestPath)}
            alt={plate.alt}
            draggable={false}
            loading="eager"
            decoding="async"
            className="pointer-events-none block h-full w-full select-none object-cover"
          />
          {waterStamp}
        </div>
      );
    }

    default:
      return assertNever(format);
  }
}

/**
 * Clean zero-glare virtual framed photography component used across the loft walls,
 * zoomed inspect modal, and 84-inch sofa Room Scale preview.
 */
export default function FramedArtwork({
  work,
  finish,
  variant = 'wall',
  className = '',
}: FramedArtworkProps) {
  const framePaddingClass =
    finish === 'acrylic'
      ? variant === 'inspect'
        ? 'p-[7px] sm:p-[9px]'
        : variant === 'room-scale'
          ? 'p-[3px] sm:p-[4px]'
          : 'p-[4px] sm:p-[5px]'
      : variant === 'inspect'
        ? 'p-[9px] sm:p-[12px]'
        : variant === 'room-scale'
          ? 'p-[3px] sm:p-[4px]'
          : 'p-[5px] sm:p-[6px]';

  return (
    <div
      data-testid={`framed-artwork-${work.id}`}
      data-frame-finish={finish}
      data-format={work.format}
      className={`loft-frame relative h-full w-full select-none ${frameFinishClass(finish)} ${framePaddingClass} ${className}`}
      style={{ userSelect: 'none', WebkitUserSelect: 'none' }}
    >
      {renderPlates(work, work.format, variant)}
    </div>
  );
}
